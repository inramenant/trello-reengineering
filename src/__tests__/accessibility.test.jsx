/**
 * Accessibility regression checks (complements the static jsx-a11y lint rules).
 * Uses the real @hello-pangea/dnd components, so it also smoke-tests that the
 * DnD library renders in this environment.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { AppProvider } from '../context/AppContext';
import { STORAGE_KEY, SCHEMA_VERSION } from '../infrastructure/storage';

const seed = (activeBoardId = null) =>
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      data: {
        activeBoardId,
        boards: [
          {
            id: 'b1',
            name: 'Sprint',
            columns: [{ id: 'c1', name: 'Todo', tasks: [{ id: 't1', title: 'Write report', completed: false, description: 'd' }] }],
          },
        ],
      },
    })
  );

const renderApp = () => render(<AppProvider><App /></AppProvider>);
const hasWords = (s) => /\p{L}{2,}/u.test(s ?? '');

/** Accessible name per the subset of the accname algorithm used in this app. */
const nameOf = (el) =>
  el.getAttribute('aria-label') ?? (el.labels?.[0]?.textContent || el.textContent);

test.each([
  ['board list', () => seed(null)],
  ['board view', () => seed('b1')],
])('every control on the %s has a meaningful accessible name', (_, arrange) => {
  arrange();
  renderApp();
  const controls = [...screen.getAllByRole('button'), ...screen.getAllByRole('textbox')];
  const unnamed = controls.filter((el) => !hasWords(nameOf(el))).map((el) => el.outerHTML);
  expect(unnamed).toEqual([]);
});

test('a board can be opened with the keyboard only', async () => {
  seed(null);
  renderApp();
  await userEvent.tab(); // new-board input
  await userEvent.tab(); // add button
  await userEvent.tab(); // board name
  expect(screen.getByRole('button', { name: 'Sprint' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByText('Доска: Sprint')).toBeInTheDocument();
});

test('completion toggle exposes its state to assistive technology', async () => {
  seed('b1');
  renderApp();
  const toggle = screen.getByRole('button', { name: 'Отметить задачу Write report выполненной' });
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(toggle);
  expect(screen.getByRole('button', { name: 'Вернуть задачу Write report в работу' })).toHaveAttribute('aria-pressed', 'true');
});

test('icon buttons are reachable by role and name', () => {
  seed('b1');
  renderApp();
  ['Назад к списку досок', 'Переименовать колонку Todo', 'Удалить колонку Todo', 'Переименовать задачу Write report',
    'Удалить задачу Write report', 'Изменить описание задачи Write report'].forEach((name) =>
    expect(screen.getByRole('button', { name })).toBeInTheDocument());
});
