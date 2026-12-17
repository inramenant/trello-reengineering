# ADR-0004: Pure reducer + React Context for state

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
Ten hand-written nested updates were spread over three components (shotgun surgery, duplicated
code, feature envy), and update callbacks were drilled three levels deep. Options: keep lifted
`useState`; `useReducer` + Context; Redux Toolkit; Zustand.

## Decision
- All state transitions live in one **pure reducer** (`domain/boardReducer.js`). It is
  implemented as a map of small per-action handlers that share private immutable-update helpers.
  Validation and normalization (trimming, blank rejection) live there too.
- Components get state and **intention-revealing action creators** (`addTask`, `moveTask`, …)
  from a `useBoards()` hook backed by `useReducer` and Context.
- No external state library: the state is small, there is one store, and no middleware is needed.

## Consequences
- 23+ reducer unit tests run without React. Duplication fell from 3.32% to 0%, and
  hand-written nested updates in components from 10 to 0.
- `useBoards()` throws a clear error outside the provider. The legacy test crashed with a
  cryptic destructuring error in exactly that case.
- The whole context value changes on every update, so all consumers re-render. That is
  acceptable at this size. If boards grow large, split the context or move to a selector-based
  store (the reducer ports to Redux Toolkit unchanged).
