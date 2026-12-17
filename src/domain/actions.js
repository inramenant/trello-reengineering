import { ActionType as T } from './boardReducer';
import { newId as defaultNewId } from './ids';

/**
 * Action creators bound to a dispatch function. Components call these
 * intention-revealing functions instead of manipulating nested state.
 */
export const createBoardActions = (dispatch, newId = defaultNewId) => ({
  addBoard: (name) => dispatch({ type: T.BOARD_ADDED, payload: { id: newId(), name } }),
  renameBoard: (boardId, name) => dispatch({ type: T.BOARD_RENAMED, payload: { boardId, name } }),
  deleteBoard: (boardId) => dispatch({ type: T.BOARD_DELETED, payload: { boardId } }),
  openBoard: (boardId) => dispatch({ type: T.BOARD_OPENED, payload: { boardId } }),
  closeBoard: () => dispatch({ type: T.BOARD_CLOSED }),

  addColumn: (boardId, name) => dispatch({ type: T.COLUMN_ADDED, payload: { boardId, id: newId(), name } }),
  renameColumn: (boardId, columnId, name) => dispatch({ type: T.COLUMN_RENAMED, payload: { boardId, columnId, name } }),
  deleteColumn: (boardId, columnId) => dispatch({ type: T.COLUMN_DELETED, payload: { boardId, columnId } }),

  addTask: (boardId, columnId, title) =>
    dispatch({ type: T.TASK_ADDED, payload: { boardId, columnId, id: newId(), title } }),
  updateTask: (boardId, columnId, taskId, changes) =>
    dispatch({ type: T.TASK_UPDATED, payload: { boardId, columnId, taskId, changes } }),
  toggleTask: (boardId, columnId, taskId) => dispatch({ type: T.TASK_TOGGLED, payload: { boardId, columnId, taskId } }),
  deleteTask: (boardId, columnId, taskId) => dispatch({ type: T.TASK_DELETED, payload: { boardId, columnId, taskId } }),
  moveTask: (boardId, source, destination) =>
    dispatch({ type: T.TASK_MOVED, payload: { boardId, source, destination } }),
});
