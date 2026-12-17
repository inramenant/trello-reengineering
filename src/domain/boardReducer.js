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
export function boardReducer(state = initialState, action) {
  const p = action.payload ?? {};
  switch (action.type) {
    case ActionType.BOARD_ADDED:
      if (!isValidName(p.name)) return state;
      return { ...state, boards: [...state.boards, { id: p.id, name: p.name, columns: [] }] };

    case ActionType.BOARD_RENAMED:
      return updateBoard(state, p.boardId, (b) => ({ ...b, name: p.name }));

    case ActionType.BOARD_DELETED:
      return { ...state, boards: state.boards.filter((b) => b.id !== p.boardId) };

    case ActionType.BOARD_OPENED:
      return { ...state, activeBoardId: p.boardId };

    case ActionType.BOARD_CLOSED:
      return { ...state, activeBoardId: null };

    case ActionType.COLUMN_ADDED:
      if (!isValidName(p.name)) return state;
      return updateBoard(state, p.boardId, (b) => ({
        ...b,
        columns: [...b.columns, { id: p.id, name: p.name, tasks: [] }],
      }));

    case ActionType.COLUMN_RENAMED:
      return updateColumn(state, p.boardId, p.columnId, (c) => ({ ...c, name: p.name }));

    case ActionType.COLUMN_DELETED:
      return updateBoard(state, p.boardId, (b) => ({
        ...b,
        columns: b.columns.filter((c) => c.id !== p.columnId),
      }));

    case ActionType.TASK_ADDED:
      if (!isValidName(p.title)) return state;
      return updateTasks(state, p.boardId, p.columnId, (tasks) => [
        ...tasks,
        { id: p.id, title: p.title, completed: false },
      ]);

    case ActionType.TASK_UPDATED:
      return updateTasks(state, p.boardId, p.columnId, mapTask(p.taskId, (t) => ({ ...t, ...p.changes })));

    case ActionType.TASK_TOGGLED:
      return updateTasks(state, p.boardId, p.columnId, mapTask(p.taskId, (t) => ({ ...t, completed: !t.completed })));

    case ActionType.TASK_DELETED:
      return updateTasks(state, p.boardId, p.columnId, (tasks) => tasks.filter((t) => t.id !== p.taskId));

    case ActionType.TASK_MOVED: {
      const board = state.boards.find((b) => b.id === p.boardId);
      const columns = board && moveTask(board.columns, p.source, p.destination);
      return columns ? updateBoard(state, p.boardId, (b) => ({ ...b, columns })) : state;
    }

    default:
      return state;
  }
}

// ---------- selectors ----------
export const selectActiveBoard = (state) => state.boards.find((b) => b.id === state.activeBoardId) ?? null;
