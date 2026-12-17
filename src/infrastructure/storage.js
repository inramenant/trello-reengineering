/**
 * Versioned persistence of board state in Web Storage (localStorage).
 *
 * Envelope written to storage:  { schemaVersion: number, savedAt: ISO string, data: { boards, activeBoardId } }
 *
 * Safety rules (see docs/rollback-plan.md):
 *  - Older schema versions are migrated forward step by step on load.
 *  - Unreadable or invalid data is copied to a backup key and never silently overwritten.
 *  - Data written by a NEWER app version (e.g. after a rollback) is left untouched:
 *    the app starts empty and saving is disabled for the session (read-only mode).
 */
import { initialState } from '../domain/boardReducer';

export const STORAGE_KEY = 'trello.boards';
export const SCHEMA_VERSION = 1;

/**
 * Migrations from version N to N+1.
 * v0 = the legacy in-memory shape ({ boards, activeBoardId } without an envelope),
 *      where board ids were numbers and edited tasks could carry a stray `name` field.
 */
export const migrations = {
  0: (data) => ({
    boards: (data.boards ?? []).map((b) => ({
      ...b,
      id: String(b.id),
      columns: (b.columns ?? []).map((c) => ({
        ...c,
        id: String(c.id),
        tasks: (c.tasks ?? []).map(({ name: _legacyName, ...t }) => ({ ...t, id: String(t.id), completed: !!t.completed })),
      })),
    })),
    activeBoardId: data.activeBoardId == null ? null : String(data.activeBoardId),
  }),
};

const isArr = Array.isArray;
/** Structural validation of the current schema. */
export const isValidState = (s) =>
  !!s &&
  isArr(s.boards) &&
  s.boards.every(
    (b) =>
      typeof b.id === 'string' &&
      typeof b.name === 'string' &&
      isArr(b.columns) &&
      b.columns.every((c) => typeof c.id === 'string' && isArr(c.tasks) && c.tasks.every((t) => typeof t.id === 'string'))
  );

export const migrate = (envelope) => {
  let version = envelope.schemaVersion;
  let data = envelope.data;
  while (version < SCHEMA_VERSION) {
    const step = migrations[version];
    if (!step) throw new Error(`No migration from schema v${version}`);
    data = step(data);
    version += 1;
  }
  return data;
};

/** Legacy payloads have no envelope; treat them as schema v0. */
const toEnvelope = (parsed) =>
  parsed && typeof parsed.schemaVersion === 'number' ? parsed : { schemaVersion: 0, data: parsed };

const backup = (storage, raw, reason) => {
  try {
    storage.setItem(`${STORAGE_KEY}.backup.${Date.now()}`, raw);
  } catch {
    /* storage full: nothing more we can do safely */
  }
  console.warn(`[storage] ${reason}; previous data backed up, starting empty`);
};

/**
 * @returns {{ state: object, writable: boolean, status: 'empty'|'loaded'|'migrated'|'recovered'|'newer-version'|'unavailable' }}
 */
export function loadState(storage) {
  const empty = (status, writable = true) => ({ state: initialState, writable, status });
  if (!storage) return empty('unavailable', false);

  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return empty('unavailable', false);
  }
  if (raw == null) return empty('empty');

  try {
    return parseStored(raw) ?? empty('newer-version', false);
  } catch (err) {
    backup(storage, raw, `unreadable data (${err.message})`);
    return empty('recovered');
  }
}

/** Parses, migrates and validates a stored payload; null when written by a newer schema. Throws on bad data. */
function parseStored(raw) {
  const envelope = toEnvelope(JSON.parse(raw));
  if (envelope.schemaVersion > SCHEMA_VERSION) return null;
  const data = migrate(envelope);
  if (!isValidState(data)) throw new Error('schema validation failed');
  const known = data.boards.some((b) => b.id === data.activeBoardId);
  return {
    state: { boards: data.boards, activeBoardId: known ? data.activeBoardId : null },
    writable: true,
    status: envelope.schemaVersion < SCHEMA_VERSION ? 'migrated' : 'loaded',
  };
}

/** @returns {boolean} true when the state was written. */
export function saveState(storage, state) {
  if (!storage) return false;
  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    data: { boards: state.boards, activeBoardId: state.activeBoardId },
  };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch (err) {
    console.warn(`[storage] save failed: ${err.message}`);
    return false;
  }
}

/** Returns window.localStorage unless persistence is switched off (VITE_PERSISTENCE=off). */
export function defaultStorage() {
  if (import.meta.env?.VITE_PERSISTENCE === 'off') return null;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}
