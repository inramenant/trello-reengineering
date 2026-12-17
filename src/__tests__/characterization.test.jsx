/**
 * Characterization (golden-master) tests for the legacy Trello clone.
 *
 * They record the behaviour of v0.1.0-legacy *as it is* through the UI, so the
 * refactoring that follows can be shown to preserve it. Tests named
 * "LEGACY-BUG ..." pin down defects found during reverse engineering; when a
 * defect is fixed, the matching test is changed in the same commit, so the
 * history shows the intended behaviour change.
 */
import { render, screen, within, act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { AppProvider } from '../context/AppContext';

// Drag-and-drop cannot be driven in jsdom, so the DnD library is replaced by a
// stub that captures the onDragEnd handler the Board registers.
vi.mock('@hello-pangea/dnd', () => ({
  DragDropContext: ({ onDragEnd, children }) => {
    global.__onDragEnd = onDragEnd;
    return children;
  },
  Droppable: ({ droppableId, children }) =>
    children({ droppableProps: { 'data-droppable-id': droppableId }, innerRef: () => {}, placeholder: null }),
  Draggable: ({ draggableId, children }) =>
    children({ draggableProps: { 'data-draggable-id': draggableId }, dragHandleProps: {}, innerRef: () => {} }),
}));

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(() => vi.restoreAllMocks());

const renderApp = () =>
  render(
    <AppProvider>
      <App />
    </AppProvider>
  );

// ---------- helpers that drive the UI like a user ----------
const addBoard = async (name) => {
  const input = screen.getByPlaceholderText('Новая доска');
  await userEvent.type(input, name);
  await userEvent.click(within(input.parentElement).getByText('Добавить'));
};
const boardItem = (name) => screen.getByText(name, { selector: 'span' }).closest('.board');
const openBoard = async (name) => userEvent.click(screen.getByText(name, { selector: 'span' }));
const addColumn = async (name) => {
  await userEvent.type(screen.getByPlaceholderText('Имя колонки'), name);
  await userEvent.click(screen.getByText('Добавить колонну'));
};
const column = (name) =>
  screen.getAllByRole('heading', { level: 3 }).find((h) => h.textContent.startsWith(name)).closest('.column');
const addTask = async (colName, title) => {
  const col = column(colName);
  await userEvent.type(within(col).getByPlaceholderText('Новая задача'), title);
  await userEvent.click(within(col.querySelector('.new-task')).getByText('Добавить'));
};
const taskCard = (title) => screen.getByText(title, { selector: 'p' }).closest('.task-card');
const taskTitles = (colName) => Array.from(column(colName).querySelectorAll('.task-card > p')).map((p) => p.textContent);

const setupBoard = async () => {
  renderApp();
  await addBoard('Sprint');
  await openBoard('Sprint');
  await addColumn('Todo');
  await addColumn('Done');
  await addTask('Todo', 'A');
  await addTask('Todo', 'B');
};

// ---------- Board list ----------
describe('board list', () => {
  test('starts empty and adds a board', async () => {
    renderApp();
    expect(screen.getByRole('heading', { name: 'Доски' })).toBeInTheDocument();
    await addBoard('Sprint');
    expect(boardItem('Sprint')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Новая доска')).toHaveValue('');
  });

  test('ignores blank board names', async () => {
    renderApp();
    await addBoard('   ');
    expect(document.querySelectorAll('.board-list .board')).toHaveLength(0);
  });

  test('deletes a board after confirmation', async () => {
    renderApp();
    await addBoard('Sprint');
    await userEvent.click(within(boardItem('Sprint')).getByText('🗑️'));
    expect(window.confirm).toHaveBeenCalledWith('Удалить доску?');
    expect(screen.queryByText('Sprint')).not.toBeInTheDocument();
  });

  // FIXED (was LEGACY-BUG: clicking a board's edit button also opens the board)
  test('clicking a board\'s edit button edits in place without opening it', async () => {
    renderApp();
    await addBoard('Sprint');
    await userEvent.click(within(boardItem('Sprint')).getByText('✏️'));
    expect(screen.queryByText('Доска: Sprint')).not.toBeInTheDocument();
    expect(screen.getByDisplayValue('Sprint')).toBeInTheDocument();
  });

  test('renames a board (unreachable in the legacy version)', async () => {
    renderApp();
    await addBoard('Sprint');
    await userEvent.click(within(boardItem('Sprint')).getByText('✏️'));
    const input = screen.getByDisplayValue('Sprint');
    await userEvent.click(input); // clicking into the field must not open the board either
    await userEvent.clear(input);
    await userEvent.type(input, 'Release');
    await userEvent.click(screen.getByText('Сохранить'));
    expect(boardItem('Release')).toBeInTheDocument();
    expect(screen.queryByText('Доска: Release')).not.toBeInTheDocument();
  });

  // FIXED (was LEGACY-BUG: cancelling a board delete still opens the board)
  test('cancelling a board delete keeps the board and stays on the list', async () => {
    window.confirm.mockReturnValue(false);
    renderApp();
    await addBoard('Sprint');
    await userEvent.click(within(boardItem('Sprint')).getByText('🗑️'));
    expect(screen.queryByText('Доска: Sprint')).not.toBeInTheDocument();
    expect(boardItem('Sprint')).toBeInTheDocument();
  });

  // FIXED (was LEGACY-BUG: data is not persisted, so a reload loses every board)
  test('boards, columns and tasks survive a reload', async () => {
    await setupBoard();
    cleanup(); // simulates closing the page
    renderApp();
    expect(screen.getByText('Доска: Sprint')).toBeInTheDocument();
    expect(taskTitles('Todo')).toEqual(['A', 'B']);
  });
});

// ---------- Board & columns ----------
describe('board and columns', () => {
  test('opens a board and returns to the list', async () => {
    renderApp();
    await addBoard('Sprint');
    await openBoard('Sprint');
    expect(screen.getByText('Доска: Sprint')).toBeInTheDocument();
    await userEvent.click(screen.getByText('↩️'));
    expect(screen.getByRole('heading', { name: 'Доски' })).toBeInTheDocument();
  });

  const columnNames = () => Array.from(document.querySelectorAll('.column h3')).map((h) => h.firstChild.textContent);

  test('adds columns in order and ignores blank names', async () => {
    renderApp();
    await addBoard('Sprint');
    await openBoard('Sprint');
    await addColumn('Todo');
    await addColumn('Done');
    expect(columnNames()).toEqual(['Todo', 'Done']);
    await addColumn('  ');
    expect(columnNames()).toEqual(['Todo', 'Done']);
  });

  // FIXED (was LEGACY-BUG: a rejected blank name stays in the input and names are not trimmed)
  test('a rejected blank name clears the input and names are trimmed', async () => {
    renderApp();
    await addBoard('Sprint');
    await openBoard('Sprint');
    await addColumn('  ');
    expect(screen.getByPlaceholderText('Имя колонки')).toHaveValue('');
    await addColumn('  Done ');
    expect(columnNames()).toEqual(['Done']);
  });

  test('renaming a column to a blank name keeps the old name', async () => {
    await setupBoard();
    const col = column('Todo');
    await userEvent.click(within(col.querySelector('h3')).getByText('✏️'));
    const input = within(col).getByDisplayValue('Todo');
    await userEvent.clear(input);
    await userEvent.type(input, '   ');
    await userEvent.click(within(input.parentElement).getByText('Сохранить'));
    expect(columnNames()).toEqual(['Todo', 'Done']);
  });

  test('renames a column', async () => {
    await setupBoard();
    const col = column('Todo');
    await userEvent.click(within(col.querySelector('h3')).getByText('✏️'));
    const input = within(col).getByDisplayValue('Todo');
    await userEvent.clear(input);
    await userEvent.type(input, 'Backlog');
    await userEvent.click(within(input.parentElement).getByText('Сохранить'));
    expect(column('Backlog')).toBeInTheDocument();
    expect(taskTitles('Backlog')).toEqual(['A', 'B']);
  });

  test('deletes a column together with its tasks after confirmation', async () => {
    await setupBoard();
    await userEvent.click(within(column('Todo').querySelector('h3')).getByText('🗑️'));
    expect(window.confirm).toHaveBeenCalledWith('Удалить колонку?');
    expect(screen.queryByText('A')).not.toBeInTheDocument();
    expect(column('Done')).toBeInTheDocument();
  });

  test('board content survives navigating back to the list and in again', async () => {
    await setupBoard();
    await userEvent.click(screen.getByText('↩️'));
    await openBoard('Sprint');
    expect(taskTitles('Todo')).toEqual(['A', 'B']);
  });
});

// ---------- Tasks ----------
describe('tasks', () => {
  test('adds tasks to the end of a column and ignores blank titles', async () => {
    await setupBoard();
    await addTask('Todo', '   ');
    expect(taskTitles('Todo')).toEqual(['A', 'B']);
    expect(taskTitles('Done')).toEqual([]);
  });

  test('renames a task', async () => {
    await setupBoard();
    await userEvent.click(within(taskCard('A').querySelector('.task-actions')).getByText('✏️'));
    const input = within(column('Todo')).getByDisplayValue('A');
    await userEvent.clear(input);
    await userEvent.type(input, 'A2');
    await userEvent.click(within(input.parentElement).getByText('Сохранить'));
    expect(taskTitles('Todo')).toEqual(['A2', 'B']);
  });

  test('deletes a task without confirmation', async () => {
    await setupBoard();
    await userEvent.click(within(taskCard('A')).getByText('🗑️'));
    expect(taskTitles('Todo')).toEqual(['B']);
    expect(window.confirm).not.toHaveBeenCalled();
  });

  test('toggles completion', async () => {
    await setupBoard();
    await userEvent.click(within(taskCard('A')).getByText('✅'));
    expect(taskCard('A')).toHaveClass('completed');
    await userEvent.click(within(taskCard('A')).getByText('↩️'));
    expect(taskCard('A')).not.toHaveClass('completed');
  });

  test('adds a description to a task', async () => {
    await setupBoard();
    await userEvent.click(within(taskCard('A').querySelector('.task-buttons')).getByText('✏️'));
    await userEvent.type(screen.getByPlaceholderText('Описание'), 'details');
    await userEvent.click(screen.getByText('Сохранить'));
    expect(within(taskCard('A')).getByText('details')).toBeInTheDocument();
  });

  // FIXED (was LEGACY-BUG: tasks created in the same millisecond share an id, so toggling one toggles both)
  test('tasks created in the same millisecond stay independent', async () => {
    await setupBoard();
    vi.spyOn(Date, 'now').mockReturnValue(42);
    await addTask('Done', 'X');
    await addTask('Done', 'Y');
    await userEvent.click(within(taskCard('X')).getByText('✅'));
    expect(taskCard('X')).toHaveClass('completed');
    expect(taskCard('Y')).not.toHaveClass('completed');
  });
});

// ---------- Drag and drop ----------
describe('drag and drop (onDragEnd)', () => {
  const ids = () => {
    const [todo, done] = Array.from(document.querySelectorAll('[data-droppable-id]')).map((e) => e.dataset.droppableId);
    return { todo, done };
  };
  const drag = (source, destination) => act(() => global.__onDragEnd({ source, destination }));

  test('reorders inside a column', async () => {
    await setupBoard();
    const { todo } = ids();
    drag({ droppableId: todo, index: 0 }, { droppableId: todo, index: 1 });
    expect(taskTitles('Todo')).toEqual(['B', 'A']);
  });

  test('moves a task to another column at the drop index', async () => {
    await setupBoard();
    const { todo, done } = ids();
    drag({ droppableId: todo, index: 1 }, { droppableId: done, index: 0 });
    expect(taskTitles('Todo')).toEqual(['A']);
    expect(taskTitles('Done')).toEqual(['B']);
  });

  test('dropping outside any column changes nothing', async () => {
    await setupBoard();
    const { todo } = ids();
    drag({ droppableId: todo, index: 0 }, null);
    expect(taskTitles('Todo')).toEqual(['A', 'B']);
  });
});
