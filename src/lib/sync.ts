import type { Collections, CollectionName } from './store';

/**
 * Changes that are saved on this device but not yet confirmed by the server.
 * They are stored next to the data, so they survive a restart, and they win over
 * the server copy until they are sent.
 */
export type PendingChange = {
  op: 'upsert' | 'delete';
  /** Changes on every edit, so a slow reply can't clear a newer edit. */
  token: string;
  /** Orders only: true when this device changed the status. The pharmacy changes it too. */
  status?: boolean;
};
export type Pending = Record<string, PendingChange>;

export const PROFILE_KEY = 'profile';
export const pendingKey = (name: CollectionName, id: string) => `${name}:${id}`;

export function splitKey(key: string): { name: CollectionName; id: string } {
  const at = key.indexOf(':');
  return { name: key.slice(0, at) as CollectionName, id: key.slice(at + 1) };
}

/** The server copy, with this device's unsent changes put back on top. */
export function mergePending(server: Collections, local: Collections, pending: Pending): Collections {
  const merged = { ...server } as Record<CollectionName, { id: string }[]>;
  for (const [key, change] of Object.entries(pending)) {
    if (key === PROFILE_KEY) continue;
    const { name, id } = splitKey(key);
    const remote = merged[name].find((x) => x.id === id);
    const rest = merged[name].filter((x) => x.id !== id);
    const mine = (local[name] as { id: string }[]).find((x) => x.id === id);
    if (change.op === 'delete') {
      merged[name] = rest;
      continue;
    }
    if (!mine) continue;
    // The pharmacy's status stays unless this device was the one to change it.
    const keepStatus = name === 'orders' && !change.status && remote && 'status' in remote;
    merged[name] = [...rest, keepStatus ? Object.assign({}, mine, { status: remote.status }) : mine];
  }
  return merged as Collections;
}

/**
 * Sends every pending change once and reports the ones the server accepted.
 * `send` returns false when a change could not be sent; it stays pending.
 */
export async function sendPending(
  read: () => Pending,
  send: (key: string, change: PendingChange) => Promise<boolean>,
  done: (key: string, token: string) => void,
) {
  const tried = new Set<string>();
  for (;;) {
    const next = Object.entries(read()).find(([key, change]) => !tried.has(`${key} ${change.token}`));
    if (!next) return;
    const [key, change] = next;
    tried.add(`${key} ${change.token}`);
    if (await send(key, change).catch(() => false)) done(key, change.token);
  }
}
