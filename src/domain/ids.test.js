import { newId } from './ids';

test('ids are unique UUID strings even when created in the same millisecond', () => {
  vi.spyOn(Date, 'now').mockReturnValue(42);
  const ids = Array.from({ length: 1000 }, newId);
  expect(new Set(ids).size).toBe(1000);
  ids.forEach((id) => expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
  vi.restoreAllMocks();
});
