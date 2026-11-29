import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, transition } from '../src/game/engine.ts';
import { createPersistence, decodeSession, type KeyValueStorage } from '../src/game/storage.ts';

test('saved selection, reserve, score and undo history survive JSON round trip', () => {
  let session = createSession();
  session = transition(session, { type: 'draw' });
  session = transition(session, { type: 'tap', index: 21 });
  assert.deepEqual(decodeSession(JSON.stringify(session)), session);
});

test('corrupt, incompatible and structurally invalid saves are rejected', () => {
  const valid = createSession();
  const invalid: unknown[] = [null, {}, { ...valid, version: 3 },
    { ...valid, present: { ...valid.present, deck: Array(52).fill(0) } },
    { ...valid, present: { ...valid.present, removed: [21, 21] } },
    { ...valid, present: { ...valid.present, selected: 0 } },
    { ...valid, present: { ...valid.present, reserveCursor: 12 } },
    { ...valid, present: { ...valid.present, reserveStockCursor: 53 } },
    { ...valid, present: { ...valid.present, reserveCursor: 28, reserveStockCursor: 31 } },
    { ...valid, present: { ...valid.present, score: -1 } },
    { ...valid, history: [null] },
  ];
  for (const value of invalid) assert.equal(decodeSession(JSON.stringify(value)), null);
  assert.equal(decodeSession('{broken'), null);
  assert.equal(decodeSession(null), null);
});

test('legacy saves migrate the open pile and stock position, including undo history', () => {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  const initial = { deck, removed: [], reserveCursor: -1, selected: null, score: 0, bonus: 0 };
  const present = { ...initial, reserveCursor: 30, selected: 30 };
  const restored = decodeSession(JSON.stringify({ version: 1, present, history: [initial] }));
  assert.ok(restored);
  assert.equal(restored.version, 2);
  assert.equal(restored.present.reserveStockCursor, 31);
  assert.equal(restored.history[0].reserveStockCursor, 28);
  const removed = transition(restored, { type: 'tap', index: 30 });
  // ID 30 is not a king, so a second tap only deselects it.
  assert.equal(removed.present.selected, null);
  assert.equal(transition(restored, { type: 'undo' }).present.reserveCursor, -1);
});

test('legacy exhausted reserve migrates without losing the game or its score', () => {
  const { reserveStockCursor: _unused, ...present } = createSession().present;
  const restored = decodeSession(JSON.stringify({ version: 1, present: { ...present, reserveCursor: 52, score: 7 }, history: [] }));
  assert.ok(restored);
  assert.equal(restored.present.reserveStockCursor, 52);
  assert.equal(restored.present.reserveCursor, 51);
  assert.equal(restored.present.score, 7);
});

test('finished games are not resumed as unfinished', () => {
  const session = createSession();
  session.present.removed = Array.from({ length: 52 }, (_, i) => i);
  session.present.reserveCursor = -1;
  session.present.reserveStockCursor = 52;
  assert.equal(decodeSession(JSON.stringify(session)), null);
});

test('slow writes are serialized so latest transition wins', async () => {
  let stored: string | null = null;
  let release!: () => void;
  let writes = 0;
  const storage: KeyValueStorage = {
    async getItem() { return stored; },
    async setItem(_key, value) {
      if (++writes === 1) await new Promise<void>(resolve => { release = resolve; });
      stored = value;
    },
    async removeItem() { stored = null; },
  };
  const persistence = createPersistence(storage);
  const first = createSession();
  const latest = transition(first, { type: 'draw' });
  const one = persistence.save(first);
  const two = persistence.save(latest);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(writes, 1);
  release();
  await Promise.all([one, two]);
  assert.deepEqual(await persistence.load(), latest);
});

test('write failure is reported and does not prevent subsequent save or victory removal', async () => {
  let stored: string | null = null;
  let fail = true;
  const storage: KeyValueStorage = {
    async getItem() { return stored; },
    async setItem(_key, value) { if (fail) { fail = false; throw new Error('disk full'); } stored = value; },
    async removeItem() { stored = null; },
  };
  const persistence = createPersistence(storage);
  const session = createSession();
  await assert.rejects(persistence.save(session), /disk full/);
  await persistence.save(session);
  assert.deepEqual(await persistence.load(), session);
  const completed = createSession({ ...session.present, removed: Array.from({ length: 52 }, (_, i) => i), reserveCursor: -1, reserveStockCursor: 52 });
  await persistence.save(completed);
  assert.equal(await persistence.load(), null);
});
