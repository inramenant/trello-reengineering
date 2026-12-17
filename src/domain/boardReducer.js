/**
 * Board domain model: a single pure reducer that owns every state transition.
 *
 * Before this module existed, ten call sites in Board, Column and TaskCard each
 * rebuilt the nested boards → columns → tasks arrays by hand (shotgun surgery).
 * All of that knowledge now lives here and can be tested without React.
 *
 * State shape:
 *   { boards: Board[], activeBoardId: string | null }
 *   Board  = { id, name, columns: Column[] }
 *   Column = { id, name, tasks: Task[] }
 *   Task   = { id, title, completed, description? }
 */

export const initialState = Object.freeze({ boards: [], activeBoardId: null });

export const ActionType = Object.freeze({
  BOARD_ADDED: 'board/added',
  BOARD_RENAMED: 'board/renamed',
  BOARD_DELETED: 'board/deleted',
  BOARD_OPENED: 'board/opened',
  BOARD_CLOSED: 'board/closed',
  COLUMN_ADDED: 'column/added',
  COLUMN_RENAMED: 'column/renamed',
  COLUMN_DELETED: 'column/deleted',
  TASK_ADDED: 'task/added',
  TASK_UPDATED: 'task/updated',
  TASK_TOGGLED: 'task/toggled',
  TASK_DELETED: 'task/deleted',
  TASK_MOVED: 'task/moved',
});

/** A name is accepted when it contains at least one non-blank character. */
export const isValidName = (name) => typeof name === 'string' && name.trim().length > 0;

// ---------- immutable update helpers (the only place that knows the nesting) ----------
const updateBoard = (state, boardId, fn) => ({
  ...state,
  boards: state.boards.map((b) => (b.id === boardId ? fn(b) : b)),
});

const updateColumn = (state, boardId, columnId, fn) =>
  updateBoard(state, boardId, (board) => ({
    ...board,
    columns: board.columns.map((c) => (c.id === columnId ? fn(c) : c)),
  }));

const updateTasks = (state, boardId, columnId, fn) =>
  updateColumn(state, boardId, columnId, (column) => ({ ...column, tasks: fn(column.tasks) }));

const mapTask = (taskId, fn) => (tasks) => tasks.map((t) => (t.id === taskId ? fn(t) : t));

/** Pure list move used by drag-and-drop; returns new columns array or null if nothing moved. */
export const moveTask = (columns, source, destination) => {
  if (!destination) return null;
  const from = columns.find((c) => c.id === source.columnId);
  const to = columns.find((c) => c.id === destination.columnId);
  if (!from || !to) return null;

  const fromTasks = [...from.tasks];
  const [moved] = fromTasks.splice(source.index, 1);
  if (!moved) return null;
  const toTasks = from === to ? fromTasks : [...to.tasks];
  toTasks.splice(destination.index, 0, moved);

  return columns.map((c) => {
    if (c.id === from.id) return { ...c, tasks: fromTasks };
    if (c.id === to.id) return { ...c, tasks: toTasks };
    return c;
  });
};

// ---------- reducer ----------
const addBoard = (state, p) =>
  isValidName(p.name) ? { ...state, boards: [...state.boards, { id: p.id, name: p.name, columns: [] }] } : state;

const addColumn = (state, p) =>
  isValidName(p.name)
    ? updateBoard(state, p.boardId, (b) => ({ ...b, columns: [...b.columns, { id: p.id, name: p.name, tasks: [] }] }))
    : state;

const addTask = (state, p) =>
  isValidName(p.title)
    ? updateTasks(state, p.boardId, p.columnId, (tasks) => [...tasks, { id: p.id, title: p.title, completed: false }])
    : state;

const moveTaskInBoard = (state, p) => {
  const board = state.boards.find((b) => b.id === p.boardId);
  const columns = board && moveTask(board.columns, p.source, p.destination);
  return columns ? updateBoard(state, p.boardId, (b) => ({ ...b, columns })) : state;
};

/** One small handler per action type keeps every transition independently simple. */
const handlers = {
  [ActionType.BOARD_ADDED]: addBoard,
  [ActionType.BOARD_RENAMED]: (s, p) => updateBoard(s, p.boardId, (b) => ({ ...b, name: p.name })),
  [ActionType.BOARD_DELETED]: (s, p) => ({ ...s, boards: s.boards.filter((b) => b.id !== p.boardId) }),
  [ActionType.BOARD_OPENED]: (s, p) => ({ ...s, activeBoardId: p.boardId }),
  [ActionType.BOARD_CLOSED]: (s) => ({ ...s, activeBoardId: null }),
  [ActionType.COLUMN_ADDED]: addColumn,
  [ActionType.COLUMN_RENAMED]: (s, p) => updateColumn(s, p.boardId, p.columnId, (c) => ({ ...c, name: p.name })),
  [ActionType.COLUMN_DELETED]: (s, p) =>
    updateBoard(s, p.boardId, (b) => ({ ...b, columns: b.columns.filter((c) => c.id !== p.columnId) })),
  [ActionType.TASK_ADDED]: addTask,
  [ActionType.TASK_UPDATED]: (s, p) =>
    updateTasks(s, p.boardId, p.columnId, mapTask(p.taskId, (t) => ({ ...t, ...p.changes }))),
  [ActionType.TASK_TOGGLED]: (s, p) =>
    updateTasks(s, p.boardId, p.columnId, mapTask(p.taskId, (t) => ({ ...t, completed: !t.completed }))),
  [ActionType.TASK_DELETED]: (s, p) =>
    updateTasks(s, p.boardId, p.columnId, (tasks) => tasks.filter((t) => t.id !== p.taskId)),
  [ActionType.TASK_MOVED]: moveTaskInBoard,
};

export function boardReducer(state = initialState, action) {
  const handler = handlers[action.type];
  return handler ? handler(state, action.payload ?? {}) : state;
}

// ---------- selectors ----------
export const selectActiveBoard = (state) => state.boards.find((b) => b.id === state.activeBoardId) ?? null;
