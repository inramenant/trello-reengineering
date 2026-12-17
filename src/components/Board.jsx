import { useState } from 'react';
import { DragDropContext } from '@hello-pangea/dnd';
import { useBoards } from '../context/boardContext';
import Column from './Column';
import { toMove } from './dndAdapter';
import '../styles/Board.css';

const Board = ({ board }) => {
  const { actions } = useBoards();
  const [newColumnName, setNewColumnName] = useState('');

  const addColumn = () => {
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
        <button onClick={actions.closeBoard} aria-label="Назад к списку досок" title="Назад">
          ↩️
        </button>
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
              aria-label="Название новой колонки"
            />
            <button onClick={addColumn}>Добавить колонну</button>
          </div>
        </div>
      </DragDropContext>
    </div>
  );
};

export default Board;
