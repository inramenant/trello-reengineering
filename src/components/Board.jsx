import React, { useState } from 'react';
import { DragDropContext } from 'react-beautiful-dnd';
import { useBoards } from '../context/AppContext';
import { isValidName } from '../domain/boardReducer';
import Column from './Column';
import '../styles/Board.css';

/** Translates the DnD library's result into the domain's move-task command. */
export const toMove = ({ source, destination }) => ({
  source: { columnId: source.droppableId, index: source.index },
  destination: destination && { columnId: destination.droppableId, index: destination.index },
});

const Board = ({ board }) => {
  const { actions } = useBoards();
  const [newColumnName, setNewColumnName] = useState('');

  const addColumn = () => {
    if (!isValidName(newColumnName)) return;
    actions.addColumn(board.id, newColumnName);
    setNewColumnName('');
  };

  const onDragEnd = (result) => {
    const { source, destination } = toMove(result);
    actions.moveTask(board.id, source, destination);
  };

  return (
    <div className="board">
      <div className="board-name">
        <h3>Доска: {board.name}</h3>
        <button onClick={actions.closeBoard}>↩️</button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="columns">
          {board.columns.map((column) => (
            <div key={column.id} className="co">
              <Column boardId={board.id} column={column} />
            </div>
          ))}

          <div className="add-column">
            <input
              value={newColumnName}
              onChange={(e) => setNewColumnName(e.target.value)}
              placeholder="Имя колонки"
            />
            <button onClick={addColumn}>Добавить колонну</button>
          </div>
        </div>
      </DragDropContext>
    </div>
  );
};

export default Board;
