import React from 'react';
import { useBoards } from './context/AppContext';
import { selectActiveBoard } from './domain/boardReducer';
import BoardList from './components/BoardList';
import Board from './components/Board';
import './styles/App.css';

function App() {
  const { state } = useBoards();
  const board = selectActiveBoard(state);

  return <div className="App">{board ? <Board board={board} /> : <BoardList />}</div>;
}

export default App;
