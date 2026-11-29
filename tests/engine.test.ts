import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, createSession, isAvailable, isWon, transition, valueOf, type GameState } from '../src/game/engine.ts';

const ordered = (): GameState => ({ deck: Array.from({ length: 52 }, (_, i) => i), removed: [], reserveCursor: -1, reserveStockCursor: 28, selected: null, score: 0, bonus: 0 });
// Place known ranks at positions while preserving the full, unique deck.
function fixture(cards: Record<number, number>): GameState {
  const state = ordered();
  for (const [position, id] of Object.entries(cards)) {
    const other = state.deck.indexOf(id);
    [state.deck[Number(position)], state.deck[other]] = [id, state.deck[Number(position)]];
  }
  return state;
}
const tap = (state: GameState, index: number) => transition(createSession(state), { type: 'tap', index }).present;

test('deal contains 52 unique cards, 28 pyramid positions and 24 reserve positions', () => {
  const state = createGame(() => 0.4);
  assert.equal(state.deck.length, 52);
  assert.equal(new Set(state.deck).size, 52);
  assert.deepEqual(state.removed, []);
  assert.equal(state.score, 0);
  assert.equal(state.bonus, 0);
  assert.equal(state.reserveCursor, -1);
  assert.deepEqual(state.deck.map((_, i) => i).filter(i => isAvailable(state, i)), [21, 22, 23, 24, 25, 26, 27]);
});

test('only removing both children uncovers a pyramid card', () => {
  const state = ordered();
  state.removed = [21];
  assert.equal(isAvailable(state, 15), false);
  state.removed.push(22);
  assert.equal(isAvailable(state, 15), true);
  assert.equal(isAvailable(state, 14), false);
});

test('blocked cards and invalid positions do nothing and add no undo entry', () => {
  const session = createSession(ordered());
  for (const index of [-1, 0, 28, 52, 1.5]) {
    assert.equal(transition(session, { type: 'tap', index }), session);
  }
  assert.equal(transition(session, { type: 'undo' }), session);
});

test('tap selects, tap again deselects, incompatible card replaces selection', () => {
  const state = fixture({ 21: 0, 22: 1 });
  const first = tap(state, 21);
  assert.equal(first.selected, 21);
  assert.equal(tap(first, 21).selected, null);
  assert.equal(tap(first, 22).selected, 22);
  assert.equal(state.selected, null);
});

test('king is removed in one tap; a pair scores once per removal action', () => {
  let state = fixture({ 21: 12, 22: 0, 23: 11 });
  state = tap(state, 21);
  assert.deepEqual(state.removed, [21]);
  assert.equal(state.score, 1);
  assert.equal(state.bonus, 1);
  state = tap(tap(state, 22), 23);
  assert.deepEqual(state.removed, [21, 22, 23]);
  assert.equal(state.score, 3);
  assert.equal(state.bonus, 2);
  assert.equal(state.selected, null);
});

test('manual reserve draw penalizes bonus, clears selection and exposes only the current card', () => {
  const state = { ...ordered(), bonus: 2, score: 3, selected: 21 };
  const session = transition(createSession(state), { type: 'draw' });
  assert.equal(session.present.reserveCursor, 28);
  assert.equal(session.present.bonus, 1);
  assert.equal(session.present.selected, null);
  const next = transition(session, { type: 'draw' }).present;
  assert.equal(next.reserveCursor, 29);
  assert.equal(next.bonus, 0);
  assert.equal(isAvailable(next, 28), false);
  assert.equal(isAvailable(next, 29), true);
});

test('removing the top reserve card reveals the covered card, not a new stock card', () => {
  const state = fixture({ 30: 12 });
  state.reserveCursor = 30;
  state.reserveStockCursor = 31;
  state.removed = [29];
  state.bonus = 4;
  state.score = 10;
  const next = tap(state, 30);
  assert.equal(next.reserveCursor, 28);
  assert.equal(next.reserveStockCursor, 31);
  assert.equal(next.score, 15);
  assert.equal(next.bonus, 5);
  assert.equal(isAvailable(next, 28), true);
  assert.equal(isAvailable(next, 31), false);
  const drawn = transition(createSession(next), { type: 'draw' }).present;
  assert.equal(drawn.reserveCursor, 31);
});

test('reserve pairs with pyramid, skipping does not permit pairing two reserve cards', () => {
  const state = fixture({ 21: 0, 28: 11 });
  state.reserveCursor = 28;
  state.reserveStockCursor = 29;
  const next = tap(tap(state, 28), 21);
  assert.deepEqual([...next.removed].sort((a, b) => a - b), [21, 28]);
  assert.equal(next.reserveCursor, -1);
  assert.equal(next.reserveStockCursor, 29);
});

test('reserve exhaustion and recycling never resurrect removed cards', () => {
  const state = ordered();
  state.reserveCursor = 51;
  state.reserveStockCursor = 52;
  state.removed = [28, 30];
  let session = transition(createSession(state), { type: 'draw' });
  assert.equal(session.present.reserveCursor, 29);
  assert.equal(session.present.reserveStockCursor, 31);
  assert.deepEqual(session.present.removed, [28, 30]);
  session.present.removed = Array.from({ length: 24 }, (_, i) => 28 + i);
  session.present.reserveCursor = -1;
  session.present.reserveStockCursor = 52;
  assert.equal(transition(session, { type: 'draw' }), session);
});

test('undo restores selection, removed cards, exposure, reserve, score and bonus exactly', () => {
  const state = fixture({ 21: 0, 22: 11 });
  let session = createSession(state);
  session = transition(session, { type: 'tap', index: 21 });
  const selected = session;
  session = transition(session, { type: 'tap', index: 22 });
  assert.equal(isAvailable(session.present, 15), true);
  session = transition(session, { type: 'undo' });
  assert.deepEqual(session, selected);
  session = transition(session, { type: 'undo' });
  assert.deepEqual(session, createSession(state));
  const drawn = transition(session, { type: 'draw' });
  assert.deepEqual(transition(drawn, { type: 'undo' }), session);
});

test('empty pyramid is not a win; last reserve king completes all 52 cards', () => {
  const state = fixture({ 51: 12 });
  state.removed = Array.from({ length: 51 }, (_, i) => i);
  state.reserveCursor = 51;
  state.reserveStockCursor = 52;
  assert.equal(isWon(state), false);
  const next = tap(state, 51);
  assert.equal(isWon(next), true);
  assert.equal(next.reserveCursor, -1);
});

test('new game clears all progress and undo; card values include ace and faces', () => {
  const state = { ...ordered(), removed: [21], score: 8, bonus: 3 };
  const session = transition(createSession(state), { type: 'new' });
  assert.equal(session.present.score, 0);
  assert.equal(session.present.bonus, 0);
  assert.deepEqual(session.history, []);
  assert.deepEqual(session.present.removed, []);
  assert.equal(valueOf(0), 1);
  assert.equal(valueOf(10), 11);
  assert.equal(valueOf(11), 12);
  assert.equal(valueOf(51), 13);
});

test('a complete legal deal removes all 52 cards, including all 24 reserve cards', () => {
  // Four kings above 24 non-kings. Reverse position order exposes each parent.
  const pyramid = [12, 25, 38, 51, ...Array.from({ length: 12 }, (_, i) => i), ...Array.from({ length: 12 }, (_, i) => i + 13)];
  const remaining = Array.from({ length: 26 }, (_, i) => i + 26).filter(id => id !== 38 && id !== 51);
  const reserve: number[] = [];
  for (let position = 27; position >= 4; position--) {
    const complement = 13 - (pyramid[position] % 13 + 1);
    const match = remaining.findIndex(id => id % 13 + 1 === complement);
    assert.notEqual(match, -1);
    reserve.push(remaining.splice(match, 1)[0]);
  }
  let session = createSession({ ...ordered(), deck: [...pyramid, ...reserve] });
  for (let position = 27; position >= 4; position--) {
    session = transition(session, { type: 'draw' });
    assert.equal(isAvailable(session.present, position), true);
    session = transition(session, { type: 'tap', index: position });
    session = transition(session, { type: 'tap', index: session.present.reserveCursor });
  }
  assert.equal(session.present.removed.length, 48);
  assert.equal(isWon(session.present), false);
  for (let position = 3; position >= 0; position--) {
    session = transition(session, { type: 'tap', index: position });
  }
  assert.equal(isWon(session.present), true);
  assert.equal(session.present.score, 38);
  assert.equal(session.present.bonus, 5);
});

test('A covered by B reappears after B is removed; undo restores B and the stock position', () => {
  let session = createSession(fixture({ 28: 0, 29: 12 }));
  session = transition(session, { type: 'draw' });
  session = transition(session, { type: 'draw' });
  const covered = session;
  session = transition(session, { type: 'tap', index: 29 });
  assert.equal(session.present.reserveCursor, 28);
  assert.equal(isAvailable(session.present, 28), true);
  assert.equal(session.present.reserveStockCursor, 30);
  assert.deepEqual(transition(session, { type: 'undo' }), covered);
});

test('removing the first drawn card leaves the open pile empty until a manual draw', () => {
  let session = createSession(fixture({ 28: 12 }));
  session = transition(session, { type: 'draw' });
  session = transition(session, { type: 'tap', index: 28 });
  assert.equal(session.present.reserveCursor, -1);
  assert.equal(session.present.reserveStockCursor, 29);
  assert.equal(isAvailable(session.present, 29), false);
  session = transition(session, { type: 'draw' });
  assert.equal(session.present.reserveCursor, 29);
});
