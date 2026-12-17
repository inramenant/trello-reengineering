import React, { useState } from 'react';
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
          />
          <button onClick={saveEdit}>Сохранить</button>
        </>
      ) : (
        <>
          <h5>{task.name}</h5>
          {task.description && <p>{task.description}</p>}
          <div className="task-buttons">
            <button onClick={() => setIsEditing(true)}>✏️</button>
            <button onClick={onToggleComplete}>{task.completed ? '↩️' : '✅'}</button>
          </div>
        </>
      )}
    </div>
  );
};

export default Task;
