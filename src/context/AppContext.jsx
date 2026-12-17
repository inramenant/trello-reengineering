import { useMemo, useReducer } from 'react';
import { boardReducer, initialState } from '../domain/boardReducer';
import { createBoardActions } from '../domain/actions';
import { BoardContext } from './boardContext';

export const AppProvider = ({ children, initial = initialState }) => {
  const [state, dispatch] = useReducer(boardReducer, initial);
  const actions = useMemo(() => createBoardActions(dispatch), []);
  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
};
