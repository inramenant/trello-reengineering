import { useState } from 'react';
import { useBoards } from '../context/boardContext';
import { isValidName } from '../domain/boardReducer';
import '../styles/BoardList.css';

const stop = (e) => e.stopPropagation();

const BoardList = () => {
  const { state, actions } = useBoards();
  const [newBoardName, setNewBoardName] = useState('');
  const [editingBoardId, setEditingBoardId] = useState(null);
  const [editedName, setEditedName] = useState('');

  const addBoard = () => {
    if (!isValidName(newBoardName)) return;
    actions.addBoard(newBoardName);
    setNewBoardName('');
  };

  const deleteBoard = (id) => {
    if (window.confirm('Удалить доску?')) actions.deleteBoard(id);
  };

  const saveEditedBoard = (id) => {
    actions.renameBoard(id, editedName);
    setEditingBoardId(null);
    setEditedName('');
  };

  return (
    <div className="board-list">
      <h2>Доски</h2>
      <div className="new-board">
        <input
          type="text"
          value={newBoardName}
          onChange={(e) => setNewBoardName(e.target.value)}
          placeholder="Новая доска"
        />
        <button onClick={addBoard}>Добавить</button>
      </div>
      <ul>
        {state.boards.map((board) => (
          <div key={board.id} className="board" onClick={() => actions.openBoard(board.id)}>
            {/* Controls stop propagation so they never also open the board (LEGACY-BUG 1/2). */}
            {editingBoardId === board.id ? (
              <span className="board-edit" onClick={stop}>
                <input value={editedName} onChange={(e) => setEditedName(e.target.value)} />
                <button onClick={() => saveEditedBoard(board.id)}>Сохранить</button>
              </span>
            ) : (
              <>
                <span>{board.name}</span>
                <button
                  onClick={(e) => {
                    stop(e);
                    setEditingBoardId(board.id);
                    setEditedName(board.name);
                  }}
                >
                  ✏️
                </button>
                <button
                  onClick={(e) => {
                    stop(e);
                    deleteBoard(board.id);
                  }}
                >
                  🗑️
                </button>
              </>
            )}
          </div>
        ))}
      </ul>
    </div>
  );
};

export default BoardList;
