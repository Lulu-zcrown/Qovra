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

export async function checkPin(userId: string, pin: string) {
  const stored = await secureGet(pinKey(userId));
  return !!stored && stored === (await hash(pin, userId));
}

export async function clearPin(userId: string) {
  await secureDelete(pinKey(userId));
}
