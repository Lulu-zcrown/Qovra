import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mergePending, sendPending } from '../src/lib/sync.ts';

const empty = { medications: [], doses: [], orders: [], appointments: [], messages: [], moods: [] };
const data = (patch) => ({ ...empty, ...patch });
const up = (token = 'a', extra = {}) => ({ op: 'upsert', token, ...extra });

test('a dose saved offline is still there after the server copy loads', () => {
  const merged = mergePending(data({ doses: [{ id: 'old' }] }), data({ doses: [{ id: 'old' }, { id: 'offline' }] }), { 'doses:offline': up() });
  assert.deepEqual(merged.doses.map((d) => d.id), ['old', 'offline']);
});

test('a row deleted offline does not come back', () => {
  const merged = mergePending(data({ doses: [{ id: 'x' }] }), data({}), { 'doses:x': { op: 'delete', token: 'a' } });
  assert.deepEqual(merged.doses, []);
});

test('a row changed on another device wins when nothing is pending here', () => {
  const merged = mergePending(data({ moods: [{ id: 'm', note: 'new' }] }), data({ moods: [{ id: 'm', note: 'old' }] }), {});
  assert.equal(merged.moods[0].note, 'new');
});

test('the pharmacy keeps its status when only the feedback changed here', () => {
  const server = data({ orders: [{ id: 'o', status: 'approved' }] });
  const local = data({ orders: [{ id: 'o', status: 'pending', feedback: { rating: 5, text: '' } }] });
  assert.equal(mergePending(server, local, { 'orders:o': up() }).orders[0].status, 'approved');
  assert.equal(mergePending(server, local, { 'orders:o': up() }).orders[0].feedback?.rating, 5);
  assert.equal(mergePending(server, local, { 'orders:o': up('a', { status: true }) }).orders[0].status, 'pending');
});

test('a failed change stays pending and does not block the others', async () => {
  let pending = { 'doses:bad': up(), 'doses:good': up() };
  await sendPending(() => pending, async (key) => key !== 'doses:bad', (key) => {
    const { [key]: _gone, ...rest } = pending;
    pending = rest;
  });
  assert.deepEqual(Object.keys(pending), ['doses:bad']);
});

test('an edit made while the first version is being sent is sent too', async () => {
  let pending = { 'moods:m': up('first') };
  const sent = [];
  await sendPending(
    () => pending,
    async (_key, change) => {
      sent.push(change.token);
      if (change.token === 'first') pending = { 'moods:m': up('second') };
      return true;
    },
    (key, token) => {
      if (pending[key]?.token === token) pending = {};
    },
  );
  assert.deepEqual(sent, ['first', 'second']);
  assert.deepEqual(pending, {});
});
