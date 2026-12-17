import { useState } from 'react';
import { useBoards } from '../context/boardContext';
import Task from './Task';
import '../styles/TaskCard.css';

const TaskCard = ({ boardId, columnId, task }) => {
  const { actions } = useBoards();
  const [editing, setEditing] = useState(false);
  const [newTitle, setNewTitle] = useState(task.title);

  const saveNewTitle = () => {
    actions.updateTask(boardId, columnId, task.id, { title: newTitle });
    setEditing(false);
  };

  return (
    <div className={`task-card ${task.completed ? 'completed' : ''}`}>
      {editing ? (
        <>
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} aria-label="Новое название задачи" />
          <button onClick={saveNewTitle}>Сохранить</button>
        </>
      ) : (
        <>
          <p>{task.title}</p>
          <div className="task-actions">
            <button
              aria-label={`Переименовать задачу ${task.title}`}
              title="Переименовать"
              onClick={() => {
                setNewTitle(task.title);
                setEditing(true);
              }}
            >
              ✏️
            </button>
            <button
              onClick={() => actions.deleteTask(boardId, columnId, task.id)}
              aria-label={`Удалить задачу ${task.title}`}
              title="Удалить"
            >
              🗑️
            </button>
          </div>
          <Task
            task={task}
            onEdit={(changes) => actions.updateTask(boardId, columnId, task.id, changes)}
            onToggleComplete={() => actions.toggleTask(boardId, columnId, task.id)}
          />
        </>
      )}
    </div>
  );
};

export default TaskCard;
