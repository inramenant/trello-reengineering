import React, { createContext, useContext, useMemo, useReducer } from 'react';
import { boardReducer, initialState } from '../domain/boardReducer';
import { createBoardActions } from '../domain/actions';

export const AppContext = createContext(null);

export const AppProvider = ({ children, initial = initialState }) => {
  const [state, dispatch] = useReducer(boardReducer, initial);
  const actions = useMemo(() => createBoardActions(dispatch), []);
  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

/** Access board state and actions; fails fast when used outside <AppProvider>. */
export const useBoards = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useBoards must be used inside <AppProvider>');
  return ctx;
};
