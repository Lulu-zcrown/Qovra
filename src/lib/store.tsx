import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { cancelAll, cancelAppointment, cancelMedication, scheduleAppointment, scheduleMedication } from './notifications';
import { checkPin, clearPin, hash, hasPin as hasStoredPin, savePin, uuid } from './secure';
import { isBackendEnabled, supabase } from './supabase';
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
  /** Sends a sign-in code. Leave out the target to send it to the same place again. */
  requestCode(target?: { email?: string; phone?: string }): Promise<AuthResult>;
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

  const persistLocal = useCallback(async (userId: string, p: Profile | null, d: Collections) => {
    await AsyncStorage.setItem(dataKey(userId), JSON.stringify({ profile: p, data: d }));
  }, []);

  const loadUser = useCallback(async (s: Session, init?: Partial<Profile>) => {
    let p: Profile | null = null;
    let d: Collections = emptyCollections;
    const cached = await readJSON<{ profile: Profile | null; data: Collections } | null>(dataKey(s.userId), null);
    if (cached) {
      p = cached.profile;
      d = { ...emptyCollections, ...cached.data };
    }
    if (supabase) {
      try {
        const { data: prow } = await supabase.from('profiles').select('data').eq('id', s.userId).maybeSingle();
        if (prow?.data) p = prow.data as Profile;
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
        d = Object.fromEntries(entries) as unknown as Collections;
      } catch (e) {
        console.warn('Could not reach Supabase, using data saved on this device.', e);
      }
    }
    if (!p) {
      p = newProfile(s.userId, { email: s.email, ...init });
      if (supabase) await supabase.from('profiles').upsert({ id: s.userId, data: p });
    }
    setSession(s);
    setProfile(p);
    setData(d);
    const pin = await hasStoredPin(s.userId);
    setPinSet(pin);
    setLocked(pin);
    await persistLocal(s.userId, p, d);
  }, [persistLocal]);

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
      } finally {
        setReady(true);
      }
    })();
  }, [loadUser]);

  // Lock the app with the PIN after it has been in the background for a while.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        backgroundAt.current ??= Date.now();
      } else if (state === 'active') {
        const since = backgroundAt.current;
        backgroundAt.current = null;
        if (since && Date.now() - since > LOCK_AFTER_MS && pinSet && latest.current.session) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [pinSet]);

  const writeProfile = useCallback(
    async (p: Profile) => {
      const s = latest.current.session;
      if (!s) return;
      setProfile(p);
      await persistLocal(s.userId, p, latest.current.data);
      if (supabase) {
        const { error } = await supabase.from('profiles').upsert({ id: s.userId, data: p });
        if (error) console.warn('Profile not synced', error.message);
      }
    },
    [persistLocal],
  );

  const store = useMemo<Store>(() => {
    const fail = (error: string): AuthResult => ({ ok: false, error });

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
          await loadUser({ userId: res.user.id, email }, { name, phone, email });
          return { ok: true };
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
          await loadUser({ userId: res.user.id, email });
          setLocked(false);
          return { ok: true };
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
          await loadUser({ userId: res.user.id }, { anonymous: true });
          return { ok: true };
        }
        const userId = uuid();
        await AsyncStorage.setItem(SESSION_KEY, userId);
        await loadUser({ userId }, { anonymous: true });
        return { ok: true };
      },

      async requestCode(target = pending.current ?? undefined) {
        if (!target) return fail('Enter your email again to get a code.');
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
          await loadUser({ userId: res.user.id, email: res.user.email ?? undefined });
          setLocked(false);
          return { ok: true };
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
        await cancelAll();
        if (supabase) await supabase.auth.signOut();
        await AsyncStorage.removeItem(SESSION_KEY);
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
        const exists = list.some((x) => x.id === (item as { id: string }).id);
        const nextList = exists
          ? list.map((x) => (x.id === (item as { id: string }).id ? item : x))
          : [...list, item];
        const next = { ...latest.current.data, [name]: nextList } as Collections;
        latest.current.data = next;
        setData(next);
        await persistLocal(s.userId, latest.current.profile, next);
        const prefs = latest.current.profile?.notificationPrefs;
        if (name === 'medications' && prefs?.medication !== false) scheduleMedication(item as Medication).catch(() => {});
        if (name === 'appointments' && prefs?.appointment !== false) {
          const a = item as Appointment;
          (a.status === 'booked' ? scheduleAppointment(a) : cancelAppointment(a.id)).catch(() => {});
        }
        if (supabase) {
          const row: Record<string, unknown> = { id: (item as { id: string }).id, user_id: s.userId, data: item };
          if (name === 'orders') row.status = (item as Order).status;
          const { error } = await supabase.from(TABLES[name]).upsert(row);
          if (error) console.warn(`Not synced (${name})`, error.message);
        }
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
        await persistLocal(s.userId, latest.current.profile, next);
        if (name === 'medications') cancelMedication(id).catch(() => {});
        if (supabase) await supabase.from(TABLES[name]).delete().eq('id', id);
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
  }, [ready, session, profile, pinSet, locked, data, loadUser, persistLocal, writeProfile]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export async function resetPinFor(userId: string) {
  await clearPin(userId);
}
