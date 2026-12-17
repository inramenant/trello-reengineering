/**
 * Identifier generation, isolated so it can be replaced in one place.
 * NOTE: still the legacy Date.now() scheme (behaviour-preserving refactor);
 * see LEGACY-BUG "tasks created in the same millisecond share an id".
 */
export const newId = () => Date.now().toString();
