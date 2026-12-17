# ADR-0003: Replace react-beautiful-dnd with @hello-pangea/dnd

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
`react-beautiful-dnd` 13 is archived by its maintainer and does not officially support React 18
StrictMode, which the app enables. Options: keep it; `@hello-pangea/dnd` (community fork);
`dnd-kit` (different API); native HTML5 drag-and-drop.

## Decision
Use **@hello-pangea/dnd**. It is a maintained fork with the same API (`DragDropContext`,
`Droppable`, `Draggable`), supports React 18/19, and keeps keyboard dragging and screen-reader
announcements. The library's `DropResult` is converted to a domain command in one place
(`components/dndAdapter.js`).

## Consequences
- Migration cost was an import change in two files.
- Verified manually in Chromium under StrictMode (keyboard reorder and cross-column moves).
- The adapter limits the coupling: moving to `dnd-kit` later means changing the adapter and two
  components, not the domain.
- Still a single-maintainer-community dependency. Its health is re-checked via `npm outdated`
  and `npm audit` in CI.
