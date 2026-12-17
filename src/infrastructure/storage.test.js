import { loadState, saveState, migrate, isValidState, STORAGE_KEY, SCHEMA_VERSION } from './storage';
import { initialState } from '../domain/boardReducer';

/** Minimal in-memory Web Storage double with optional failure injection. */
const fakeStorage = (entries = {}, { failWrite = false, failRead = false } = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    map,
    getItem: (k) => { if (failRead) throw new Error('SecurityError'); return map.has(k) ? map.get(k) : null; },
    setItem: (k, v) => { if (failWrite) throw new Error('QuotaExceededError'); map.set(k, String(v)); },
  };
};

const sample = {
  boards: [{ id: 'b1', name: 'Sprint', columns: [{ id: 'c1', name: 'Todo', tasks: [{ id: 't1', title: 'A', completed: false }] }] }],
  activeBoardId: 'b1',
};
const envelope = (data, schemaVersion = SCHEMA_VERSION) => JSON.stringify({ schemaVersion, savedAt: 'x', data });

beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe('saveState / loadState round trip', () => {
  test('writes a versioned envelope and reads it back', () => {
    const storage = fakeStorage();
    expect(saveState(storage, sample)).toBe(true);
    const stored = JSON.parse(storage.map.get(STORAGE_KEY));
    expect(stored).toMatchObject({ schemaVersion: SCHEMA_VERSION, data: sample });
    expect(loadState(storage)).toEqual({ state: sample, writable: true, status: 'loaded' });
  });

  test('empty storage yields the initial state', () => {
    expect(loadState(fakeStorage())).toEqual({ state: initialState, writable: true, status: 'empty' });
  });

  test('an active board id that no longer exists is dropped', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: envelope({ ...sample, activeBoardId: 'gone' }) });
    expect(loadState(storage).state.activeBoardId).toBeNull();
  });
});

describe('migration', () => {
  const legacyV0 = {
    boards: [{ id: 1700000000000, name: 'Old', columns: [{ id: '17', name: 'Todo', tasks: [{ id: '18', title: 'A', name: undefined, completed: false, description: 'd' }] }] }],
    activeBoardId: 1700000000000,
  };

  test('v0 (legacy, no envelope, numeric ids) is migrated to the current schema', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify(legacyV0) });
    const { state, status, writable } = loadState(storage);
    expect(status).toBe('migrated');
    expect(writable).toBe(true);
    expect(state.boards[0].id).toBe('1700000000000');
    expect(state.activeBoardId).toBe('1700000000000');
    expect(state.boards[0].columns[0].tasks[0]).toEqual({ id: '18', title: 'A', completed: false, description: 'd' });
    expect(isValidState(state)).toBe(true);
  });

  test('a missing migration step is reported', () => {
    expect(() => migrate({ schemaVersion: -1, data: {} })).toThrow('No migration from schema v-1');
  });
});

describe('failure handling', () => {
  test('corrupt JSON is backed up and the app starts empty', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: '{not json' });
    const result = loadState(storage);
    expect(result).toEqual({ state: initialState, writable: true, status: 'recovered' });
    const backups = [...storage.map.keys()].filter((k) => k.startsWith(`${STORAGE_KEY}.backup.`));
    expect(backups).toHaveLength(1);
    expect(storage.map.get(backups[0])).toBe('{not json');
  });

  test('structurally invalid data is backed up too', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: envelope({ boards: [{ id: 1 }] }) });
    expect(loadState(storage).status).toBe('recovered');
  });

  test('data from a newer app version is left untouched (rollback safety)', () => {
    const newer = envelope({ boards: [], future: true }, SCHEMA_VERSION + 1);
    const storage = fakeStorage({ [STORAGE_KEY]: newer });
    const result = loadState(storage);
    expect(result).toEqual({ state: initialState, writable: false, status: 'newer-version' });
    expect(storage.map.get(STORAGE_KEY)).toBe(newer);
  });

  test('unreadable storage (privacy mode) disables persistence', () => {
    expect(loadState(fakeStorage({}, { failRead: true }))).toMatchObject({ writable: false, status: 'unavailable' });
    expect(loadState(null)).toMatchObject({ writable: false, status: 'unavailable' });
  });

  test('a failing write (quota exceeded) is reported, not thrown', () => {
    expect(saveState(fakeStorage({}, { failWrite: true }), sample)).toBe(false);
    expect(saveState(null, sample)).toBe(false);
  });
});
