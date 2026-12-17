import { useState } from 'react';
import { Droppable, Draggable } from '@hello-pangea/dnd';
import { useBoards } from '../context/boardContext';
import TaskCard from './TaskCard';
import '../styles/Column.css';

const Column = ({ boardId, column }) => {
  const { actions } = useBoards();
  const [newTaskName, setNewTaskName] = useState('');
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState(column.name);

  const addTask = () => {
    actions.addTask(boardId, column.id, newTaskName);
    setNewTaskName('');
  };

  const deleteColumn = () => {
    if (window.confirm('Удалить колонку?')) actions.deleteColumn(boardId, column.id);
  };

  const saveNewName = () => {
    actions.renameColumn(boardId, column.id, newName);
    setEditing(false);
  };

  return (
    <div className="column">
      {editing ? (
        <div className="edit-column">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} aria-label="Новое название колонки" />
          <button onClick={saveNewName}>Сохранить</button>
        </div>
      ) : (
        <h3>
          {column.name}
          <button
            aria-label={`Переименовать колонку ${column.name}`}
            title="Переименовать"
            onClick={() => {
              setNewName(column.name);
              setEditing(true);
            }}
          >
            ✏️
          </button>
          <button onClick={deleteColumn} aria-label={`Удалить колонку ${column.name}`} title="Удалить">
            🗑️
          </button>
        </h3>
      )}

      <Droppable droppableId={column.id}>
        {(provided) => (
          <div className="task-list" {...provided.droppableProps} ref={provided.innerRef}>
            {column.tasks.map((task, index) => (
              <Draggable key={task.id} draggableId={task.id} index={index}>
                {(dragProvided) => (
                  <div
                    className="draggable-task"
                    ref={dragProvided.innerRef}
                    {...dragProvided.draggableProps}
                    {...dragProvided.dragHandleProps}
                  >
                    <TaskCard boardId={boardId} columnId={column.id} task={task} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <div className="new-task">
        <input
          type="text"
          value={newTaskName}
          onChange={(e) => setNewTaskName(e.target.value)}
          placeholder="Новая задача"
          aria-label={`Новая задача в колонке ${column.name}`}
        />
        <button onClick={addTask}>Добавить</button>
      </div>
    </div>
  );
};

export default Column;
