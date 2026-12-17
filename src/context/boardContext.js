import { createContext, useContext } from 'react';

export const BoardContext = createContext(null);

/** Access board state and actions; fails fast when used outside <AppProvider>. */
export const useBoards = () => {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoards must be used inside <AppProvider>');
  return ctx;
};
