import { boardReducer, initialState, ActionType as T, moveTask, selectActiveBoard, isValidName } from './boardReducer';
import { createBoardActions } from './actions';

/** Runs a list of action-creator calls through the reducer and returns the final state. */
const run = (...steps) => {
  let state = initialState;
  let n = 0;
  const actions = createBoardActions((a) => { state = boardReducer(state, a); }, () => `id${++n}`);
  steps.forEach((step) => step(actions));
  return state;
};
const board = (s, id = 'id1') => s.boards.find((b) => b.id === id);
const titles = (s, colId, boardId = 'id1') => board(s, boardId).columns.find((c) => c.id === colId).tasks.map((t) => t.title);

// id1 = board, id2 = col Todo, id3 = col Done, id4 = task A, id5 = task B
const seeded = (...more) =>
  run(
    (a) => a.addBoard('Sprint'),
    (a) => a.addColumn('id1', 'Todo'),
    (a) => a.addColumn('id1', 'Done'),
    (a) => a.addTask('id1', 'id2', 'A'),
    (a) => a.addTask('id1', 'id2', 'B'),
    ...more
  );

describe('isValidName', () => {
  test.each([['x', true], ['  y ', true], ['', false], ['   ', false], [undefined, false], [42, false]])(
    '%p -> %p', (input, expected) => expect(isValidName(input)).toBe(expected));
});

describe('boards', () => {
  test('add, rename, delete', () => {
    let s = run((a) => a.addBoard('One'), (a) => a.addBoard('Two'));
    expect(s.boards.map((b) => b.name)).toEqual(['One', 'Two']);
    expect(board(s)).toEqual({ id: 'id1', name: 'One', columns: [] });
    s = boardReducer(s, { type: T.BOARD_RENAMED, payload: { boardId: 'id2', name: 'Zwei' } });
    s = boardReducer(s, { type: T.BOARD_DELETED, payload: { boardId: 'id1' } });
    expect(s.boards).toEqual([{ id: 'id2', name: 'Zwei', columns: [] }]);
  });

  test('blank names are rejected', () => {
    expect(run((a) => a.addBoard('  '))).toBe(initialState);
  });

  test('open / close and active-board selector', () => {
    let s = seeded((a) => a.openBoard('id1'));
    expect(selectActiveBoard(s).name).toBe('Sprint');
    s = boardReducer(s, { type: T.BOARD_CLOSED });
    expect(selectActiveBoard(s)).toBeNull();
  });

  test('selector returns null when the active board no longer exists', () => {
    expect(selectActiveBoard({ boards: [], activeBoardId: 'gone' })).toBeNull();
  });
});

describe('columns', () => {
  test('add in order, rename, delete', () => {
    let s = seeded();
    expect(board(s).columns.map((c) => c.name)).toEqual(['Todo', 'Done']);
    s = boardReducer(s, { type: T.COLUMN_RENAMED, payload: { boardId: 'id1', columnId: 'id2', name: 'Backlog' } });
    expect(board(s).columns[0]).toMatchObject({ name: 'Backlog', tasks: [{ title: 'A' }, { title: 'B' }] });
    s = boardReducer(s, { type: T.COLUMN_DELETED, payload: { boardId: 'id1', columnId: 'id2' } });
    expect(board(s).columns.map((c) => c.id)).toEqual(['id3']);
  });

  test('blank column names are rejected', () => {
    const s = seeded();
    expect(boardReducer(s, { type: T.COLUMN_ADDED, payload: { boardId: 'id1', id: 'x', name: ' ' } })).toBe(s);
  });

  test('only the targeted board is changed', () => {
    const s = seeded((a) => a.addBoard('Other'), (a) => a.addColumn('id6', 'C'));
    expect(board(s, 'id6').columns).toHaveLength(1);
    expect(board(s).columns).toHaveLength(2);
  });
});

describe('tasks', () => {
  test('add appends a new incomplete task', () => {
    const s = seeded();
    expect(board(s).columns[0].tasks).toEqual([
      { id: 'id4', title: 'A', completed: false },
      { id: 'id5', title: 'B', completed: false },
    ]);
  });

  test('blank titles are rejected', () => {
    const s = seeded();
    expect(boardReducer(s, { type: T.TASK_ADDED, payload: { boardId: 'id1', columnId: 'id2', id: 'x', title: '' } })).toBe(s);
  });

  test('update merges changes, toggle flips completion, delete removes', () => {
    let s = seeded((a) => a.updateTask('id1', 'id2', 'id4', { title: 'A2', description: 'd' }));
    expect(board(s).columns[0].tasks[0]).toEqual({ id: 'id4', title: 'A2', completed: false, description: 'd' });
    s = boardReducer(s, { type: T.TASK_TOGGLED, payload: { boardId: 'id1', columnId: 'id2', taskId: 'id4' } });
    expect(board(s).columns[0].tasks[0].completed).toBe(true);
    s = boardReducer(s, { type: T.TASK_DELETED, payload: { boardId: 'id1', columnId: 'id2', taskId: 'id4' } });
    expect(titles(s, 'id2')).toEqual(['B']);
  });

  test('state is never mutated', () => {
    const before = seeded();
    const snapshot = JSON.stringify(before);
    boardReducer(before, { type: T.TASK_TOGGLED, payload: { boardId: 'id1', columnId: 'id2', taskId: 'id4' } });
    boardReducer(before, { type: T.TASK_MOVED, payload: { boardId: 'id1', source: { columnId: 'id2', index: 0 }, destination: { columnId: 'id3', index: 0 } } });
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe('moving tasks', () => {
  const move = (s, from, to) => boardReducer(s, { type: T.TASK_MOVED, payload: { boardId: 'id1', source: from, destination: to } });

  test('reorder within a column', () => {
    const s = move(seeded(), { columnId: 'id2', index: 0 }, { columnId: 'id2', index: 1 });
    expect(titles(s, 'id2')).toEqual(['B', 'A']);
  });

  test('move across columns at the drop index', () => {
    const s = move(seeded(), { columnId: 'id2', index: 1 }, { columnId: 'id3', index: 0 });
    expect(titles(s, 'id2')).toEqual(['A']);
    expect(titles(s, 'id3')).toEqual(['B']);
  });

  test.each([
    ['no destination', null],
    ['unknown column', { columnId: 'nope', index: 0 }],
  ])('%s leaves state unchanged', (_, destination) => {
    const s = seeded();
    expect(move(s, { columnId: 'id2', index: 0 }, destination)).toBe(s);
  });

  test('out-of-range source index is ignored', () => {
    expect(moveTask([{ id: 'c', tasks: [] }], { columnId: 'c', index: 3 }, { columnId: 'c', index: 0 })).toBeNull();
  });
});

test('unknown actions return the same state', () => {
  expect(boardReducer(initialState, { type: 'nope' })).toBe(initialState);
});

describe('name normalisation (fix for LEGACY-BUG 4)', () => {
  test('added names and titles are trimmed', () => {
    const s = run((a) => a.addBoard('  B '), (a) => a.addColumn('id1', ' C '), (a) => a.addTask('id1', 'id2', ' T '));
    expect(board(s).name).toBe('B');
    expect(board(s).columns[0].name).toBe('C');
    expect(board(s).columns[0].tasks[0].title).toBe('T');
  });

  test.each([
    ['board', { type: T.BOARD_RENAMED, payload: { boardId: 'id1', name: ' ' } }],
    ['column', { type: T.COLUMN_RENAMED, payload: { boardId: 'id1', columnId: 'id2', name: '' } }],
    ['task title', { type: T.TASK_UPDATED, payload: { boardId: 'id1', columnId: 'id2', taskId: 'id4', changes: { title: ' ' } } }],
  ])('blank %s rename is rejected', (_, action) => {
    const s = seeded();
    expect(boardReducer(s, action)).toBe(s);
  });

  test('renames are trimmed', () => {
    let s = seeded();
    s = boardReducer(s, { type: T.BOARD_RENAMED, payload: { boardId: 'id1', name: ' X ' } });
    s = boardReducer(s, { type: T.TASK_UPDATED, payload: { boardId: 'id1', columnId: 'id2', taskId: 'id4', changes: { title: ' Y ' } } });
    expect(board(s).name).toBe('X');
    expect(board(s).columns[0].tasks[0].title).toBe('Y');
  });

  test('description-only updates do not touch the title', () => {
    const s = boardReducer(seeded(), { type: T.TASK_UPDATED, payload: { boardId: 'id1', columnId: 'id2', taskId: 'id4', changes: { description: 'd' } } });
    expect(board(s).columns[0].tasks[0]).toMatchObject({ title: 'A', description: 'd' });
  });
});
