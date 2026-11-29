/** Card IDs: 0–12 clubs, 13–25 hearts, 26–38 spades, 39–51 diamonds.
 * All actions address positions in the shuffled deck, never card IDs. */
export interface GameState {
  deck: number[];
  removed: number[];
  reserveCursor: number; // Top of the open pile, or -1 when empty.
  reserveStockCursor: number; // Next undrawn position; 52 means stock exhausted.
  selected: number | null;
  score: number;
  bonus: number;
}

export interface GameSession {
  version: 2;
  present: GameState;
  history: GameState[];
}

export type GameAction = { type: 'tap'; index: number } | { type: 'draw' } | { type: 'undo' } | { type: 'new' };

export const valueOf = (cardId: number) => cardId % 13 + 1;
export const isWon = (state: GameState) => state.removed.length === 52;

export function createGame(random: () => number = Math.random): GameState {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return { deck, removed: [], reserveCursor: -1, reserveStockCursor: 28, selected: null, score: 0, bonus: 0 };
}

export function createSession(present: GameState = createGame()): GameSession {
  return { version: 2, present, history: [] };
}

export function isAvailable(state: GameState, index: number): boolean {
  if (!Number.isInteger(index) || index < 0 || index > 51 || state.removed.includes(index)) return false;
  if (index >= 28) return index === state.reserveCursor;
  if (index >= 21) return true;
  const row = Math.floor((Math.sqrt(8 * index + 1) - 1) / 2);
  return state.removed.includes(index + row + 1) && state.removed.includes(index + row + 2);
}

function nextReserve(state: GameState, from: number): number {
  for (let i = Math.max(28, from); i < 52; i++) {
    if (!state.removed.includes(i)) return i;
  }
  return 52;
}

export function reserveTop(removed: number[], stockCursor: number): number {
  for (let index = stockCursor - 1; index >= 28; index--) {
    if (!removed.includes(index)) return index;
  }
  return -1;
}

function removeCards(state: GameState, positions: number[]): GameState {
  const next: GameState = {
    ...state,
    removed: [...state.removed, ...positions],
    selected: null,
    score: state.score + 1 + state.bonus,
    bonus: state.bonus + 1,
  };
  if (positions.includes(state.reserveCursor)) next.reserveCursor = reserveTop(next.removed, state.reserveStockCursor);
  return next;
}

export function transition(session: GameSession, action: GameAction): GameSession {
  if (action.type === 'new') return createSession();
  if (action.type === 'undo') {
    if (session.history.length === 0) return session;
    return { ...session, present: session.history[session.history.length - 1], history: session.history.slice(0, -1) };
  }
  const state = session.present;
  if (isWon(state)) return session;
  let next: GameState;
  if (action.type === 'draw') {
    if (nextReserve(state, 28) === 52) return session;
    const card = nextReserve(state, state.reserveStockCursor === 52 ? 28 : state.reserveStockCursor);
    next = {
      ...state,
      reserveCursor: card,
      reserveStockCursor: nextReserve(state, card + 1),
      selected: null,
      bonus: Math.max(0, state.bonus - 1),
    };
  } else {
    const { index } = action;
    if (!isAvailable(state, index)) return session;
    if (valueOf(state.deck[index]) === 13) {
      next = removeCards(state, [index]);
    } else if (state.selected === index) {
      next = { ...state, selected: null };
    } else if (state.selected !== null && isAvailable(state, state.selected)
      && valueOf(state.deck[state.selected]) + valueOf(state.deck[index]) === 13) {
      next = removeCards(state, [state.selected, index]);
    } else {
      next = { ...state, selected: index };
    }
  }
  return { ...session, present: next, history: [...session.history, state] };
}
