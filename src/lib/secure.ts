import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Secure key/value storage. Uses the device keychain on iOS/Android and falls
// back to AsyncStorage on web, where no keychain exists.
const web = Platform.OS === 'web';

export async function secureGet(key: string) {
  return web ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key);
}

export async function secureSet(key: string, value: string) {
  return web ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value);
}

export async function secureDelete(key: string) {
  return web ? AsyncStorage.removeItem(key) : SecureStore.deleteItemAsync(key);
}

export async function hash(value: string, salt: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${value}`);
}

export function uuid() {
  return Crypto.randomUUID();
}

const pinKey = (userId: string) => `qovra.pin.${userId.replace(/[^a-zA-Z0-9._-]/g, '')}`;

export async function savePin(userId: string, pin: string) {
  await secureSet(pinKey(userId), await hash(pin, userId));
}

export async function hasPin(userId: string) {
  return !!(await secureGet(pinKey(userId)));
}

// A 4 digit PIN has only 10,000 values, so wrong tries cost time: after 5 in a row
// the person waits 1 minute, then 2, 4, 8… up to an hour.
const FREE_TRIES = 5;
const triesKey = (userId: string) => `${pinKey(userId)}.tries`;

async function readTries(userId: string): Promise<{ count: number; until: number }> {
  try {
    return { count: 0, until: 0, ...JSON.parse((await secureGet(triesKey(userId))) ?? '{}') };
  } catch {
    return { count: 0, until: 0 };
  }
}

/** Minutes left before the next PIN try is allowed. 0 means now. */
export async function pinWaitMinutes(userId: string) {
  const { until } = await readTries(userId);
  return Math.max(0, Math.ceil((until - Date.now()) / 60_000));
}

export async function checkPin(userId: string, pin: string) {
  const { count, until } = await readTries(userId);
  if (until > Date.now()) return false;
  const stored = await secureGet(pinKey(userId));
  const ok = !!stored && stored === (await hash(pin, userId));
  if (ok) {
    await secureDelete(triesKey(userId));
  } else {
    const wrong = count + 1;
    const minutes = wrong < FREE_TRIES ? 0 : Math.min(60, 2 ** (wrong - FREE_TRIES));
    await secureSet(triesKey(userId), JSON.stringify({ count: wrong, until: minutes ? Date.now() + minutes * 60_000 : 0 }));
  }
  return ok;
}

/** What to tell someone after a PIN didn't work. */
export async function pinError(userId: string) {
  const minutes = await pinWaitMinutes(userId);
  return minutes
    ? `Too many wrong tries. Try again in ${minutes} minute${minutes > 1 ? 's' : ''}.`
    : 'That PIN isn’t right. Try again.';
}

export async function clearPin(userId: string) {
  await secureDelete(pinKey(userId));
  await secureDelete(triesKey(userId));
}
