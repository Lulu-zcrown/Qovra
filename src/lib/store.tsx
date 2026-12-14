import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { cancelAll, cancelAppointment, cancelMedication, scheduleAppointment, scheduleMedication } from './notifications';
import { checkPin, clearPin, hash, hasPin as hasStoredPin, savePin, uuid } from './secure';
import { isBackendEnabled, supabase } from './supabase';
import { mergePending, Pending, pendingKey, PROFILE_KEY, sendPending, splitKey } from './sync';
import type { Appointment, ChatMessage, DoseLog, Medication, MoodEntry, Order, Profile } from './types';

export type Collections = {
  medications: Medication[];
  doses: DoseLog[];
  orders: Order[];
  appointments: Appointment[];
  messages: ChatMessage[];
  moods: MoodEntry[];
};
export type CollectionName = keyof Collections;

const emptyCollections: Collections = { medications: [], doses: [], orders: [], appointments: [], messages: [], moods: [] };

// Supabase table for each collection. Every table has: id, user_id, data (jsonb).
const TABLES: Record<CollectionName, string> = {
  medications: 'medications',
  doses: 'dose_logs',
  orders: 'orders',
  appointments: 'appointments',
  messages: 'messages',
  moods: 'moods',
};

type Session = { userId: string; email?: string };

type AuthResult = { ok: true } | { ok: false; error: string };

type Store = Collections & {
  ready: boolean;
  backend: boolean;
  session: Session | null;
  profile: Profile | null;
  pinSet: boolean;
  locked: boolean;
  /** Length of the verification code the current backend sends. */
  codeLength: number;
  signUp(input: { name: string; email: string; password: string; phone?: string }): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signInAnonymously(): Promise<AuthResult>;
  requestCode(target: { email?: string; phone?: string }): Promise<AuthResult>;
  verifyCode(code: string): Promise<AuthResult>;
  setNewPassword(password: string): Promise<AuthResult>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Profile>): Promise<void>;
  setPin(pin: string): Promise<void>;
  unlock(pin: string): Promise<boolean>;
  upsert<K extends CollectionName>(name: K, item: Collections[K][number]): Promise<void>;
  remove(name: CollectionName, id: string): Promise<void>;
  loadSampleData(): Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}

const SESSION_KEY = 'qovra.session';
const ACCOUNTS_KEY = 'qovra.accounts';
const dataKey = (userId: string) => `qovra.data.${userId}`;
const LOCK_AFTER_MS = 60_000;

type LocalAccount = { userId: string; passwordHash: string };

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function newProfile(userId: string, init: Partial<Profile> = {}): Profile {
  const alias = `ID${String(Math.floor(100 + Math.random() * 900))}`;
  return {
    id: userId,
    name: init.name ?? alias,
    email: init.email,
    phone: init.phone,
    avatar: -1,
    anonymous: init.anonymous ?? false,
    alias,
    answers: {},
    onboarded: false,
    notificationPrefs: { medication: true, refill: true, appointment: true },
    createdAt: new Date().toISOString(),
    ...init,
  };
}

/** The name given at sign-up, for people whose profile is only created after they confirm their email. */
function nameFrom(user: { user_metadata?: { name?: unknown } }): Partial<Profile> {
  const name = user.user_metadata?.name;
  return typeof name === 'string' && name.trim() ? { name: name.trim() } : {};
}

/** Puts back every reminder for this account. Logging out, or using a new phone, leaves none. */
async function restoreReminders(p: Profile, d: Collections) {
  await cancelAll();
  if (p.notificationPrefs.medication !== false) for (const m of d.medications) await scheduleMedication(m);
  if (p.notificationPrefs.appointment !== false)
    for (const a of d.appointments) if (a.status === 'booked') await scheduleAppointment(a);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [data, setData] = useState<Collections>(emptyCollections);
  const [pinSet, setPinSet] = useState(false);
  const [locked, setLocked] = useState(false);
  const pending = useRef<{ email?: string; phone?: string } | null>(null);
  const backgroundAt = useRef<number | null>(null);

  // Keep a ref of the latest state so async writers don't use stale values.
  const latest = useRef({ profile, data, session });
  latest.current = { profile, data, session };

  // Changes the server hasn't confirmed yet. See sync.ts.
  const unsent = useRef<Pending>({});
  const sending = useRef<Promise<void> | null>(null);

  const persistLocal = useCallback(async (userId: string, p: Profile | null, d: Collections) => {
    await AsyncStorage.setItem(dataKey(userId), JSON.stringify({ profile: p, data: d, pending: unsent.current }));
  }, []);

  /** Sends unsent changes one at a time. Anything that fails is tried again later. */
  const flush = useCallback(async () => {
    const s = latest.current.session;
    if (!supabase || !s) return;
    if (sending.current) return sending.current;
    const client = supabase;
    const stillSignedIn = () => latest.current.session?.userId === s.userId;
    const run = sendPending(
      () => (stillSignedIn() ? unsent.current : {}),
      async (key, change) => {
        if (key === PROFILE_KEY) {
          const { error } = await client.from('profiles').upsert({ id: s.userId, data: latest.current.profile });
          if (error) console.warn('Profile not synced', error.message);
          return !error;
        }
        const { name, id } = splitKey(key);
        const item = (latest.current.data[name] as { id: string }[]).find((x) => x.id === id);
        if (change.op === 'delete' || !item) {
          const { error } = await client.from(TABLES[name]).delete().eq('id', id);
          if (error) console.warn(`Not synced (${name})`, error.message);
          return !error;
        }
        const row: Record<string, unknown> = { id, user_id: s.userId, data: item };
        if (change.status) row.status = (item as Order).status;
        const { error } = await client.from(TABLES[name]).upsert(row);
        if (error) console.warn(`Not synced (${name})`, error.message);
        return !error;
      },
      (key, token) => {
        if (stillSignedIn() && unsent.current[key]?.token === token) {
          const { [key]: _sent, ...rest } = unsent.current;
          unsent.current = rest;
        }
      },
    )
      .then(() => (stillSignedIn() ? persistLocal(s.userId, latest.current.profile, latest.current.data) : undefined))
      .finally(() => {
        sending.current = null;
      });
    sending.current = run;
    return run;
  }, [persistLocal]);

  const loadUser = useCallback(async (s: Session, init?: Partial<Profile>) => {
    let p: Profile | null = null;
    let d: Collections = emptyCollections;
    let pending: Pending = {};
    const cached = await readJSON<{ profile: Profile | null; data: Collections; pending?: Pending } | null>(dataKey(s.userId), null);
    if (cached) {
      p = cached.profile;
      d = { ...emptyCollections, ...cached.data };
      pending = cached.pending ?? {};
    }
    if (supabase) {
      try {
        const { data: prow, error: profileError } = await supabase.from('profiles').select('data').eq('id', s.userId).maybeSingle();
        if (profileError) throw profileError;
        if (prow?.data && !(p && pending[PROFILE_KEY])) p = prow.data as Profile;
        const entries = await Promise.all(
          (Object.keys(TABLES) as CollectionName[]).map(async (name) => {
            const { data: rows, error } = await supabase!.from(TABLES[name]).select('*').eq('user_id', s.userId);
            if (error) throw error;
            const items = (rows ?? []).map((r: { data: object; status?: string }) =>
              r.status ? { ...r.data, status: r.status } : r.data,
            );
            return [name, items] as const;
          }),
        );
        d = mergePending(Object.fromEntries(entries) as unknown as Collections, d, pending);
      } catch (e) {
        // Without a saved copy we can't tell a new account from one we failed to
        // read. Stop here: creating a profile now would replace the real one.
        if (!p) throw e;
        console.warn('Could not reach Supabase, using data saved on this device.', e);
      }
    }
    if (!p) {
      p = newProfile(s.userId, { email: s.email, ...init });
      pending = { ...pending, [PROFILE_KEY]: { op: 'upsert', token: uuid() } };
    }
    unsent.current = supabase ? pending : {};
    latest.current = { session: s, profile: p, data: d };
    setSession(s);
    setProfile(p);
    setData(d);
    const pin = await hasStoredPin(s.userId);
    setPinSet(pin);
    setLocked(pin);
    await persistLocal(s.userId, p, d);
    flush().catch(() => {});
    restoreReminders(p, d).catch(() => {});
  }, [flush, persistLocal]);

  // Restore an existing session on launch.
  useEffect(() => {
    (async () => {
      try {
        if (supabase) {
          const { data: res } = await supabase.auth.getSession();
          const u = res.session?.user;
          if (u) await loadUser({ userId: u.id, email: u.email ?? undefined });
        } else {
          const userId = await AsyncStorage.getItem(SESSION_KEY);
          if (userId) await loadUser({ userId });
        }
      } catch (e) {
        console.warn('Could not open the saved session.', e);
      } finally {
        setReady(true);
      }
    })();
  }, [loadUser]);

  // Show the pharmacy's status changes as they happen.
  const userId = session?.userId;
  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    const channel = client
      .channel(`orders-${userId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${userId}` }, ({ new: row }) => {
        const { session: s, data: d, profile: p } = latest.current;
        if (s?.userId !== userId || unsent.current[pendingKey('orders', row.id)]?.status) return;
        const next = { ...d, orders: d.orders.map((o) => (o.id === row.id ? { ...o, status: row.status as Order['status'] } : o)) };
        latest.current.data = next;
        setData(next);
        persistLocal(userId, p, next).catch(() => {});
      })
      .subscribe();
    return () => {
      client.removeChannel(channel);
    };
  }, [userId, persistLocal]);

  // Lock the app with the PIN after it has been in the background for a while.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        backgroundAt.current ??= Date.now();
      } else if (state === 'active') {
        const since = backgroundAt.current;
        backgroundAt.current = null;
        flush().catch(() => {});
        if (since && Date.now() - since > LOCK_AFTER_MS && pinSet && latest.current.session) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [pinSet, flush]);

  const writeProfile = useCallback(
    async (p: Profile) => {
      const s = latest.current.session;
      if (!s) return;
      latest.current.profile = p;
      setProfile(p);
      if (supabase) unsent.current = { ...unsent.current, [PROFILE_KEY]: { op: 'upsert', token: uuid() } };
      await persistLocal(s.userId, p, latest.current.data);
      flush().catch(() => {});
    },
    [flush, persistLocal],
  );

  const store = useMemo<Store>(() => {
    const fail = (error: string): AuthResult => ({ ok: false, error });
    const open = async (s: Session, init?: Partial<Profile>): Promise<AuthResult> => {
      try {
        await loadUser(s, init);
        return { ok: true };
      } catch {
        return fail('We couldn’t load your records. Check your connection and try again.');
      }
    };

    return {
      ready,
      backend: isBackendEnabled,
      session,
      profile,
      pinSet,
      locked,
      codeLength: isBackendEnabled ? 6 : 4,
      ...data,

      async signUp({ name, email, password, phone }) {
        email = email.trim().toLowerCase();
        if (supabase) {
          const { data: res, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
          if (error) return fail(error.message);
          if (!res.session || !res.user) {
            return fail('Check your email to confirm your account, then sign in.');
          }
          return open({ userId: res.user.id, email }, { name, phone, email });
        }
        const accounts = await readJSON<Record<string, LocalAccount>>(ACCOUNTS_KEY, {});
        if (accounts[email]) return fail('An account with this email already exists. Try signing in.');
        const userId = uuid();
        accounts[email] = { userId, passwordHash: await hash(password, email) };
        await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        await AsyncStorage.setItem(SESSION_KEY, userId);
        await loadUser({ userId, email }, { name, phone, email });
        return { ok: true };
      },

      async signIn(email, password) {
        email = email.trim().toLowerCase();
        if (supabase) {
          const { data: res, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error || !res.user) return fail(error?.message ?? 'Could not sign in.');
          const opened = await open({ userId: res.user.id, email }, nameFrom(res.user));
          if (opened.ok) setLocked(false);
          return opened;
        }
        const accounts = await readJSON<Record<string, LocalAccount>>(ACCOUNTS_KEY, {});
        const acct = accounts[email];
        if (!acct || acct.passwordHash !== (await hash(password, email))) return fail('Email or password is incorrect.');
        await AsyncStorage.setItem(SESSION_KEY, acct.userId);
        await loadUser({ userId: acct.userId, email });
        setLocked(false);
        return { ok: true };
      },

      async signInAnonymously() {
        if (supabase) {
          const { data: res, error } = await supabase.auth.signInAnonymously();
          if (error || !res.user) return fail(error?.message ?? 'Could not create an anonymous account.');
          return open({ userId: res.user.id }, { anonymous: true });
        }
        const userId = uuid();
        await AsyncStorage.setItem(SESSION_KEY, userId);
        await loadUser({ userId }, { anonymous: true });
        return { ok: true };
      },

      async requestCode(target) {
        pending.current = target;
        if (supabase) {
          const { error } = target.email
            ? await supabase.auth.signInWithOtp({ email: target.email.trim().toLowerCase(), options: { shouldCreateUser: false } })
            : await supabase.auth.signInWithOtp({ phone: target.phone!, options: { shouldCreateUser: false } });
          return error ? fail(error.message) : { ok: true };
        }
        if (target.email) {
          const accounts = await readJSON<Record<string, LocalAccount>>(ACCOUNTS_KEY, {});
          if (!accounts[target.email.trim().toLowerCase()]) return fail('We couldn’t find an account with that email.');
        }
        return { ok: true };
      },

      async verifyCode(code) {
        const target = pending.current;
        if (!target) return fail('Request a new code first.');
        if (supabase) {
          const { data: res, error } = target.email
            ? await supabase.auth.verifyOtp({ email: target.email.trim().toLowerCase(), token: code, type: 'email' })
            : await supabase.auth.verifyOtp({ phone: target.phone!, token: code, type: 'sms' });
          if (error || !res.user) return fail(error?.message ?? 'That code didn’t work.');
          const opened = await open({ userId: res.user.id, email: res.user.email ?? undefined }, nameFrom(res.user));
          if (opened.ok) setLocked(false);
          return opened;
        }
        // Local mode has no SMS or email service, so the code is always 1234.
        return code === '1234' ? { ok: true } : fail('That code didn’t work. In this preview the code is 1234.');
      },

      async setNewPassword(password) {
        if (supabase) {
          const { error } = await supabase.auth.updateUser({ password });
          return error ? fail(error.message) : { ok: true };
        }
        const email = pending.current?.email?.trim().toLowerCase();
        if (!email) return { ok: true };
        const accounts = await readJSON<Record<string, LocalAccount>>(ACCOUNTS_KEY, {});
        if (accounts[email]) {
          accounts[email].passwordHash = await hash(password, email);
          await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        }
        return { ok: true };
      },

      async signOut() {
        const s = latest.current.session;
        await cancelAll();
        if (supabase) {
          // One last try to send unsent changes, but never block logging out on it.
          await Promise.race([flush(), new Promise((done) => setTimeout(done, 5000))]);
          await supabase.auth.signOut({ scope: 'local' });
        }
        await AsyncStorage.removeItem(SESSION_KEY);
        if (s) {
          const hasLogin = !!(s.email ?? latest.current.profile?.email);
          // Take the records off this phone, except where that would destroy the only copy:
          // local mode with an email login, or changes the server still hasn't received.
          if (!hasLogin || (supabase && Object.keys(unsent.current).length === 0)) await AsyncStorage.removeItem(dataKey(s.userId));
          if (!hasLogin) await clearPin(s.userId);
        }
        latest.current = { session: null, profile: null, data: emptyCollections };
        unsent.current = {};
        setSession(null);
        setProfile(null);
        setData(emptyCollections);
        setPinSet(false);
        setLocked(false);
      },

      async updateProfile(patch) {
        const p = latest.current.profile;
        if (!p) return;
        await writeProfile({ ...p, ...patch });
      },

      async setPin(pin) {
        const s = latest.current.session;
        if (!s) return;
        await savePin(s.userId, pin);
        setPinSet(true);
        setLocked(false);
      },

      async unlock(pin) {
        const s = latest.current.session;
        if (!s) return false;
        const ok = await checkPin(s.userId, pin);
        if (ok) setLocked(false);
        return ok;
      },

      async upsert(name, item) {
        const s = latest.current.session;
        if (!s) return;
        const list = latest.current.data[name] as { id: string }[];
        const before = list.find((x) => x.id === (item as { id: string }).id);
        const exists = !!before;
        const nextList = exists
          ? list.map((x) => (x.id === (item as { id: string }).id ? item : x))
          : [...list, item];
        const next = { ...latest.current.data, [name]: nextList } as Collections;
        latest.current.data = next;
        setData(next);
        if (supabase) {
          const key = pendingKey(name, item.id);
          const status =
            name === 'orders' && (unsent.current[key]?.status || (before as Order | undefined)?.status !== (item as Order).status);
          unsent.current = { ...unsent.current, [key]: { op: 'upsert', token: uuid(), ...(status ? { status } : null) } };
        }
        await persistLocal(s.userId, latest.current.profile, next);
        const prefs = latest.current.profile?.notificationPrefs;
        if (name === 'medications' && prefs?.medication !== false) scheduleMedication(item as Medication).catch(() => {});
        if (name === 'appointments' && prefs?.appointment !== false) {
          const a = item as Appointment;
          (a.status === 'booked' ? scheduleAppointment(a) : cancelAppointment(a.id)).catch(() => {});
        }
        flush().catch(() => {});
      },

      async remove(name, id) {
        const s = latest.current.session;
        if (!s) return;
        const next = {
          ...latest.current.data,
          [name]: (latest.current.data[name] as { id: string }[]).filter((x) => x.id !== id),
        } as Collections;
        latest.current.data = next;
        setData(next);
        if (supabase) unsent.current = { ...unsent.current, [pendingKey(name, id)]: { op: 'delete', token: uuid() } };
        await persistLocal(s.userId, latest.current.profile, next);
        if (name === 'medications') cancelMedication(id).catch(() => {});
        flush().catch(() => {});
      },

      async loadSampleData() {
        const { sampleData } = await import('@/data/sample');
        const sample = sampleData();
        for (const name of Object.keys(sample) as CollectionName[]) {
          for (const item of sample[name]) {
            await store.upsert(name, item as never);
          }
        }
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, session, profile, pinSet, locked, data, loadUser, flush, persistLocal, writeProfile]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export async function resetPinFor(userId: string) {
  await clearPin(userId);
}
