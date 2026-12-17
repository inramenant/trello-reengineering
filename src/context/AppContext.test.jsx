import { render, screen, fireEvent } from '@testing-library/react';
import { AppProvider } from './AppContext';
import { useBoards } from './boardContext';
import { STORAGE_KEY, SCHEMA_VERSION } from '../infrastructure/storage';

const Probe = () => {
  const { state, actions, storageStatus } = useBoards();
  return (
    <>
      <span data-testid="status">{storageStatus}</span>
      <span data-testid="count">{state.boards.length}</span>
      <button onClick={() => actions.addBoard('New')}>add</button>
    </>
  );
};

test('useBoards outside the provider fails fast with a clear message', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(() => render(<Probe />)).toThrow('useBoards must be used inside <AppProvider>');
  vi.restoreAllMocks();
});

test('state changes are saved to the given storage', () => {
  render(<AppProvider storage={window.localStorage}><Probe /></AppProvider>);
  fireEvent.click(screen.getByText('add'));
  const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
  expect(saved.schemaVersion).toBe(SCHEMA_VERSION);
  expect(saved.data.boards.map((b) => b.name)).toEqual(['New']);
});

test('newer-version data is never overwritten by this build', () => {
  const newer = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1, data: { boards: [] } });
  window.localStorage.setItem(STORAGE_KEY, newer);
  render(<AppProvider storage={window.localStorage}><Probe /></AppProvider>);
  fireEvent.click(screen.getByText('add'));
  expect(screen.getByTestId('status')).toHaveTextContent('newer-version');
  expect(screen.getByTestId('count')).toHaveTextContent('1');
  expect(window.localStorage.getItem(STORAGE_KEY)).toBe(newer);
});

test('persistence can be disabled with storage={null}', () => {
  render(<AppProvider storage={null}><Probe /></AppProvider>);
  fireEvent.click(screen.getByText('add'));
  expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
});
