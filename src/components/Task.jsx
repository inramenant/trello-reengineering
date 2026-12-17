import { useState } from 'react';
import '../styles/Task.css';

/** Presentational: task description editor and completion toggle. */
const Task = ({ task, onEdit, onToggleComplete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedDescription, setEditedDescription] = useState(task.description || '');

  const saveEdit = () => {
    onEdit({ description: editedDescription });
    setIsEditing(false);
  };

  return (
    <div className={`task ${task.completed ? 'completed' : ''}`}>
      {isEditing ? (
        <>
          <textarea
            value={editedDescription}
            onChange={(e) => setEditedDescription(e.target.value)}
            placeholder="Описание"
            aria-label="Описание задачи"
          />
          <button onClick={saveEdit}>Сохранить</button>
        </>
      ) : (
        <>
          {task.description && <p>{task.description}</p>}
          <div className="task-buttons">
            <button onClick={() => setIsEditing(true)} aria-label={`Изменить описание задачи ${task.title}`} title="Описание">
              ✏️
            </button>
            <button
              onClick={onToggleComplete}
              aria-pressed={!!task.completed}
              aria-label={task.completed ? `Вернуть задачу ${task.title} в работу` : `Отметить задачу ${task.title} выполненной`}
            >
              {task.completed ? '↩️' : '✅'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Task;
