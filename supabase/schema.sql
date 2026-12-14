-- Qovra database schema for Supabase.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
--
-- Privacy model: every row of personal health data belongs to one user, and
-- row level security makes sure people can only ever read or change their own
-- rows. The only shared table is peer_messages, where people appear by alias.

create extension if not exists "pgcrypto";

-- Profile: one row per user, keyed by the auth user id.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Helper to create the per-user data tables, which all share one shape.
do $$
declare t text;
begin
  foreach t in array array['medications', 'dose_logs', 'orders', 'appointments', 'messages', 'moods'] loop
    execute format($f$
      create table if not exists public.%1$I (
        id uuid primary key,
        user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
        data jsonb not null,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      );
      create index if not exists %1$s_user_idx on public.%1$I (user_id);
      alter table public.%1$I enable row level security;
      drop policy if exists "own rows: select" on public.%1$I;
      drop policy if exists "own rows: insert" on public.%1$I;
      drop policy if exists "own rows: update" on public.%1$I;
      drop policy if exists "own rows: delete" on public.%1$I;
      create policy "own rows: select" on public.%1$I for select to authenticated using (user_id = auth.uid());
      create policy "own rows: insert" on public.%1$I for insert to authenticated with check (user_id = auth.uid());
      create policy "own rows: update" on public.%1$I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
      create policy "own rows: delete" on public.%1$I for delete to authenticated using (user_id = auth.uid());
    $f$, t);
  end loop;
end $$;

-- Orders get a top-level status column so the pharmacy team can move an order
-- along from the Supabase table editor (pending > approved > in_transit >
-- arrived > delivered, or ready > picked_up for pick ups).
alter table public.orders add column if not exists status text not null default 'pending';
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'approved', 'in_transit', 'arrived', 'delivered', 'ready', 'picked_up', 'cancelled'));

-- People can only make the status changes their own screens offer: cancel a
-- request that is still pending, and confirm that an order has reached them.
-- Every other status comes from the pharmacy. Anything else keeps the old status.
create or replace function public.guard_order_status() returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return new; -- the pharmacy team, through the Table Editor or a server
  end if;
  if tg_op = 'INSERT' then
    -- The app saves with "insert or update", so this also runs for orders that exist.
    if not exists (select 1 from public.orders o where o.id = new.id) then
      new.status := 'pending';
    end if;
  elsif new.status is distinct from old.status and (old.status, new.status) not in (
    ('pending', 'cancelled'), ('arrived', 'delivered'), ('ready', 'picked_up')
  ) then
    new.status := old.status;
  end if;
  return new;
end $$;
drop trigger if exists guard_order_status on public.orders;
create trigger guard_order_status before insert or update on public.orders
  for each row execute function public.guard_order_status();

alter table public.profiles enable row level security;
drop policy if exists "own profile: select" on public.profiles;
drop policy if exists "own profile: insert" on public.profiles;
drop policy if exists "own profile: update" on public.profiles;
drop policy if exists "own profile: delete" on public.profiles;
create policy "own profile: select" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile: insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile: update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own profile: delete" on public.profiles for delete to authenticated using (id = auth.uid());

-- No single record needs more than 32 KB. This stops one account from filling the database.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'medications', 'dose_logs', 'orders', 'appointments', 'messages', 'moods'] loop
    execute format('alter table public.%1$I drop constraint if exists %1$s_data_size;', t);
    execute format('alter table public.%1$I add constraint %1$s_data_size check (pg_column_size(data) <= 32768);', t);
  end loop;
end $$;

-- Peer support group chat. Shared with every signed-in member, by alias only.
create table if not exists public.peer_messages (
  id uuid primary key default gen_random_uuid(),
  group_id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  alias text not null check (char_length(alias) between 1 and 40),
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists peer_messages_group_idx on public.peer_messages (group_id, created_at);
alter table public.peer_messages enable row level security;
drop policy if exists "members read group chat" on public.peer_messages;
drop policy if exists "members post as themselves" on public.peer_messages;
drop policy if exists "members delete own messages" on public.peer_messages;
create policy "members read group chat" on public.peer_messages for select to authenticated using (true);
create policy "members post as themselves" on public.peer_messages for insert to authenticated with check (user_id = auth.uid());
create policy "members delete own messages" on public.peer_messages for delete to authenticated using (user_id = auth.uid());

-- Live updates for the group chat and for order status changes.
do $$
begin
  begin
    alter publication supabase_realtime add table public.peer_messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.orders;
  exception when duplicate_object then null;
  end;
end $$;

-- Keep updated_at fresh.
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['profiles', 'medications', 'dose_logs', 'orders', 'appointments', 'messages', 'moods'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$I; create trigger touch_%1$s before update on public.%1$I for each row execute function public.touch_updated_at();', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Website sign-up requests (landing page "Get a secure sign up link" form).
-- Anyone may add their email; nobody can read the list through the API.
-- View it in the Supabase Table Editor.
-- The same email can appear more than once. A "this email is already here" reply
-- would tell a stranger who is interested in an HIV service.
-- ---------------------------------------------------------------------------
create table if not exists public.signup_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 5 and 254 and email like '%_@_%._%'),
  role text check (char_length(role) <= 60),
  source text check (char_length(source) <= 30),
  created_at timestamptz not null default now()
);
alter table public.signup_requests drop constraint if exists signup_requests_email_key;
alter table public.signup_requests enable row level security;
drop policy if exists "Anyone can request a sign-up link" on public.signup_requests;
create policy "Anyone can request a sign-up link" on public.signup_requests
  for insert to anon, authenticated with check (true);
