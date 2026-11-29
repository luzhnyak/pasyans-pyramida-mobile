import { isAvailable, isWon, reserveTop, type GameSession, type GameState } from './engine.ts';

// Keep the original key so existing installs can migrate their version-1 session.
export const SAVE_KEY = 'pyramid.session.v1';

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
  removeItem(key: string): Promise<unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const nonNegativeInteger = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const position = (value: unknown): value is number => nonNegativeInteger(value) && value < 52;

function isBaseState(value: unknown): value is Omit<GameState, 'reserveStockCursor'> {
  if (!isObject(value)) return false;
  if (!Array.isArray(value.deck) || value.deck.length !== 52 || !value.deck.every(position) || new Set(value.deck).size !== 52) return false;
  if (!Array.isArray(value.removed) || !value.removed.every(position) || new Set(value.removed).size !== value.removed.length) return false;
  if (!nonNegativeInteger(value.score) || !nonNegativeInteger(value.bonus)) return false;
  if (value.reserveCursor !== -1 && value.reserveCursor !== 52 && !(position(value.reserveCursor) && value.reserveCursor >= 28)) return false;
  if (value.removed.includes(value.reserveCursor)) return false;
  if (value.selected !== null && !position(value.selected)) return false;
  return value.selected === null || isAvailable(value as unknown as GameState, value.selected as number);
}

function isGameState(value: unknown): value is GameState {
  if (!isBaseState(value) || !('reserveStockCursor' in value)) return false;
  const cursor = value.reserveStockCursor;
  return nonNegativeInteger(cursor) && cursor >= 28 && cursor <= 52
    && value.reserveCursor === reserveTop(value.removed, cursor);
}

function migrateState(value: unknown): GameState | null {
  if (!isBaseState(value)) return null;
  let reserveStockCursor = value.reserveCursor === -1 ? 28 : Math.min(52, value.reserveCursor + 1);
  while (reserveStockCursor < 52 && value.removed.includes(reserveStockCursor)) reserveStockCursor++;
  return { ...value, reserveStockCursor, reserveCursor: reserveTop(value.removed, reserveStockCursor) };
}

export function decodeSession(raw: string | null): GameSession | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isObject(value)) return null;
    if (value.version === 1 && Array.isArray(value.history)) {
      const present = migrateState(value.present);
      const history = value.history.map(migrateState);
      if (!present || history.some(state => state === null) || isWon(present)) return null;
      return { version: 2, present, history: history as GameState[] };
    }
    if (value.version !== 2 || !isGameState(value.present)
      || !Array.isArray(value.history) || !value.history.every(isGameState) || isWon(value.present)) return null;
    return value as unknown as GameSession;
  } catch {
    return null;
  }
}

export function createPersistence(storage: KeyValueStorage) {
  // Serialize writes, including a win's deletion: older slow saves cannot overwrite newer ones.
  let queue: Promise<unknown> = Promise.resolve();
  return {
    async load(): Promise<GameSession | null> {
      return decodeSession(await storage.getItem(SAVE_KEY));
    },
    save(session: GameSession): Promise<unknown> {
      const raw = JSON.stringify(session);
      const completed = isWon(session.present);
      queue = queue.catch(() => undefined).then(() => completed
        ? storage.removeItem(SAVE_KEY)
        : storage.setItem(SAVE_KEY, raw));
      return queue;
    },
  };
}
