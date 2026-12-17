# Static metrics — v0.4.0 after refactoring

Measured 2026-12-17T22:30:59.432Z on `src/` (tests excluded) with tools/metrics (ESLint 9.39.1, jscpd 4.0.5).

| Metric | Value |
|---|---|
| Source files | 14 |
| Physical LOC / source LOC | 710 / 556 |
| Functions | 131 |
| Avg / max cyclomatic complexity | 1.53 / 7 |
| Functions with complexity > 5 | 3 |
| Max nesting depth | 2 |
| Avg / max function length (lines) | 5.3 / 75 |
| Duplicated lines (clones) | 0 (0) — 0% |
| "Rebuild columns" sites (shotgun surgery) | 3 |

## Per file

| File | LOC | SLOC | Rebuild sites |
|---|---|---|---|
| App.jsx | 15 | 11 | 0 |
| components/Board.jsx | 55 | 47 | 1 |
| components/BoardList.jsx | 79 | 71 | 0 |
| components/Column.jsx | 90 | 81 | 0 |
| components/Task.jsx | 48 | 42 | 0 |
| components/TaskCard.jsx | 57 | 52 | 0 |
| components/dndAdapter.js | 6 | 4 | 0 |
| context/AppContext.jsx | 22 | 15 | 0 |
| context/boardContext.js | 11 | 7 | 0 |
| domain/actions.js | 28 | 20 | 0 |
| domain/boardReducer.js | 138 | 93 | 2 |
| domain/ids.js | 9 | 1 | 0 |
| infrastructure/storage.js | 138 | 100 | 0 |
| main.jsx | 14 | 12 | 0 |

## Most complex functions

| Function | File:line | CC | Length |
|---|---|---|---|
| Arrow function | components/Task.jsx:5 | 7 | 39 |
| Arrow function | domain/boardReducer.js:60 | 6 | 16 |
| Function 'loadState' | infrastructure/storage.js:78 | 6 | 17 |
| Function 'parseStored' | infrastructure/storage.js:99 | 5 | 12 |
| Function 'defaultStorage' | infrastructure/storage.js:130 | 5 | 8 |
| Function 'boardReducer' | domain/boardReducer.js:131 | 4 | 4 |
| Arrow function | infrastructure/storage.js:43 | 4 | 5 |
| Arrow function | components/TaskCard.jsx:6 | 3 | 47 |
| Arrow function | domain/boardReducer.js:72 | 3 | 5 |
| Arrow function | domain/boardReducer.js:98 | 3 | 6 |
