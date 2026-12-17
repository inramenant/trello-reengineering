# ADR-0005: Versioned localStorage persistence

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
Users lost all data on reload (LEGACY-BUG 3, debt TD2). Constraints: no backend, static hosting.
Once data is persisted, the storage format becomes a compatibility contract with every future
(and past) release. Options: localStorage; IndexedDB; backend API.

## Decision
Persist to **localStorage** under `trello.boards` as an envelope
`{ schemaVersion, savedAt, data }`, with:
1. step-wise migrations `migrations[n]: v(n) → v(n+1)`. v0 is the legacy in-memory shape;
2. structural validation after migration;
3. a backup copy (`trello.boards.backup.<ts>`) of anything unreadable, so it is never silently dropped;
4. read-only mode when the stored schema is **newer** than the running build (rollback safety);
5. in-memory fallback when storage is unavailable; a build-time kill switch `VITE_PERSISTENCE=off`.

IndexedDB was rejected for now: an asynchronous API and more code for a few kilobytes of JSON.
A backend violates the scope.

## Consequences
- Data survives reloads (verified manually and by tests). A v0 → v1 migration was verified in the browser.
- A code rollback never destroys data written by a newer version.
- The ~5 MB quota and per-browser, per-device storage are limits. Write failures are reported,
  not thrown. Export/import or sync are roadmap items behind the same `loadState`/`saveState` interface.
- Every future change to the state shape **must** add a migration and a test (Definition of Done).
