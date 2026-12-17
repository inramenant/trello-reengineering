import { useState } from 'react';
import { useBoards } from '../context/boardContext';
import '../styles/BoardList.css';

const BoardList = () => {
  const { state, actions } = useBoards();
  const [newBoardName, setNewBoardName] = useState('');
  const [editingBoardId, setEditingBoardId] = useState(null);
  const [editedName, setEditedName] = useState('');

  const addBoard = () => {
    actions.addBoard(newBoardName);
    setNewBoardName('');
  };

  const deleteBoard = (id) => {
    if (window.confirm('Удалить доску?')) actions.deleteBoard(id);
  };

  const startEditing = (board) => {
    setEditingBoardId(board.id);
    setEditedName(board.name);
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
          aria-label="Название новой доски"
        />
        <button onClick={addBoard}>Добавить</button>
      </div>
      {/* Only the name button opens a board: sibling controls can no longer
          trigger it (LEGACY-BUG 1/2), and it is reachable by keyboard. */}
      <ul>
        {state.boards.map((board) => (
          <li key={board.id} className="board">
            {editingBoardId === board.id ? (
              <>
                <input
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  aria-label="Новое название доски"
                />
                <button onClick={() => saveEditedBoard(board.id)}>Сохранить</button>
              </>
            ) : (
              <>
                <button className="board-open" onClick={() => actions.openBoard(board.id)}>
                  {board.name}
                </button>
                <button onClick={() => startEditing(board)} aria-label={`Переименовать доску ${board.name}`} title="Переименовать">
                  ✏️
                </button>
                <button onClick={() => deleteBoard(board.id)} aria-label={`Удалить доску ${board.name}`} title="Удалить">
                  🗑️
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default BoardList;
