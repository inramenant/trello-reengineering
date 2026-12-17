import { useEffect, useMemo, useReducer, useState } from 'react';
import { boardReducer } from '../domain/boardReducer';
import { createBoardActions } from '../domain/actions';
import { defaultStorage, loadState, saveState } from '../infrastructure/storage';
import { BoardContext } from './boardContext';

/**
 * @param storage  Web Storage implementation; defaults to localStorage (null disables persistence).
 */
export const AppProvider = ({ children, storage = defaultStorage() }) => {
  const [loaded] = useState(() => loadState(storage));
  const [state, dispatch] = useReducer(boardReducer, loaded.state);
  const actions = useMemo(() => createBoardActions(dispatch), []);

  useEffect(() => {
    if (loaded.writable) saveState(storage, state);
  }, [state, storage, loaded]);

  const value = useMemo(() => ({ state, actions, storageStatus: loaded.status }), [state, actions, loaded]);
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
};
