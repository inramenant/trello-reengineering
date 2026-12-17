# 4. Modernization strategy

## 4.1 Strategic alternatives

| ID | Alternative | Description |
|---|---|---|
| A0 | **Retain and patch** | Keep CRA and the current structure; fix the visible bugs in place |
| A1 | **Incremental reengineering in place** | Safety net first, then refactor to a domain layer, replace the toolchain and dependencies, add persistence, fix defects, one releasable step at a time |
| A2 | **Big-bang rewrite** | New application from scratch (e.g. TypeScript + Next.js + Zustand), cut over when feature-complete |
| A3 | **Re-architect with a backend** | Extract board management into a service (REST API + database), turning the SPA into a client |
| A4 | **Replace with an off-the-shelf product** | Retire the app; move users to Trello, Jira or Notion |

### Decision matrix

Each alternative is scored 1–5, where 5 is best for that criterion (for example, lowest risk or lowest cost).

| Criterion | Weight | A0 Patch | **A1 Incremental** | A2 Rewrite | A3 Backend | A4 Replace |
|---|---|---|---|---|---|---|
| Delivery and regression risk | 20% | 4 | **4** | 2 | 2 | 4 |
| Effort and cost | 15% | 5 | **4** | 2 | 1 | 5 |
| Time to first value | 10% | 5 | **4** | 2 | 2 | 5 |
| Maintainability gain | 15% | 1 | **4** | 5 | 4 | 3 |
| Security gain | 10% | 1 | **5** | 5 | 3 | 4 |
| Behaviour preservation | 10% | 5 | **5** | 2 | 3 | 2 |
| Future extensibility | 10% | 1 | **4** | 5 | 5 | 2 |
| Fit with constraints (static hosting, solo, React, assessable) | 10% | 3 | **5** | 3 | 1 | 1 |
| **Weighted score** | 100% | 3.20 | **4.30** | 3.15 | 2.55 | 3.40 |

**Sensitivity check** (weights varied, scores unchanged):

| Weighting | A0 | **A1** | A2 | A3 | A4 |
|---|---|---|---|---|---|
| Base (above) | 3.20 | **4.30** | 3.15 | 2.55 | 3.40 |
| All criteria equal | 3.13 | **4.38** | 3.25 | 2.63 | 3.25 |
| Maintainability and extensibility doubled | 2.76 | **4.24** | 3.52 | 2.92 | 3.24 |
| Risk and behaviour preservation set to 0% | 2.71 | **4.29** | 3.64 | 2.64 | 3.43 |

A1 ranks first under every weighting tested. A2 is better than A1 only on maintainability and
extensibility (+1 each) and worse on five criteria. Holding the other weights at their base
values, A2 would overtake A1 only if those two criteria together carried about two-thirds of
the total weight. The decision is therefore robust.

**Why not the runners-up**

- **A4 (Replace)** scores well on cost, but it fails two hard constraints: it is not a
  reengineering of the existing system, and users' data and workflow would move to an external
  vendor (lock-in, account requirement). It is treated as a knockout.
- **A0 (Patch)** fixes symptoms only. CRA and its 98 vulnerabilities, the duplicated update
  logic and the missing tests would all remain, and objectives O2, O3 and O6 would not be met.
- **A2 (Rewrite)** gives the cleanest end state, but it throws away working behaviour and has to
  rediscover it. With no specification and no history (R12), that is the classic second-system
  risk. Its value is kept: A1 moves the code toward the same target shape step by step.
- **A3 (Backend)** solves a problem nobody has yet (multi-user sharing). It violates the
  static-hosting constraint and adds a server attack surface and operating costs.

**Selected: A1, incremental reengineering in place.** It combines *refactoring* (domain
extraction), *replatforming* (toolchain), *dependency modernization* and *data-layer
reengineering* behind a safety net of characterization tests, with every step independently
releasable and reversible.

## 4.2 Technical decisions inside A1

Each decision is recorded as an ADR in [`adr/`](adr/).

| Decision | Options considered | Chosen | Main reason | ADR |
|---|---|---|---|---|
| Order of work | migrate first · **tests first** | Tests first | No specification exists; behaviour must be pinned before it can be preserved | [0001](adr/0001-incremental-reengineering-with-characterization-tests.md) |
| Build tool | keep CRA · eject CRA · **Vite** · Next.js · Parcel | Vite | CRA is deprecated; ejecting keeps its debt; Next.js adds an unneeded server model; Vite builds static files fast | [0002](adr/0002-vite-and-vitest.md) |
| Test runner | Jest · **Vitest** | Vitest | Shares the Vite config; Jest-compatible API, so the 21 tests moved with mechanical `jest.*` → `vi.*` substitutions | [0002](adr/0002-vite-and-vitest.md) |
| Drag-and-drop | keep rbd · **@hello-pangea/dnd** · dnd-kit · native HTML5 | @hello-pangea/dnd | Maintained fork with the same API: an import change instead of a rewrite. dnd-kit is noted for the future | [0003](adr/0003-hello-pangea-dnd.md) |
| State management | lifted `useState` · **useReducer + Context** · Redux Toolkit · Zustand | useReducer + Context | No new dependency; a pure, unit-testable reducer; app size does not justify Redux; the reducer can be moved to RTK unchanged | [0004](adr/0004-pure-reducer-and-context.md) |
| Persistence | none · **localStorage** · IndexedDB · backend API | localStorage, versioned envelope | Small JSON state; synchronous API; static hosting; schema version and migrations make it evolvable | [0005](adr/0005-versioned-localstorage-persistence.md) |
| Dependency versions | latest majors · **latest compatible** | React 18, ESLint 9 | One risky upgrade at a time; `eslint-plugin-react` does not support ESLint 10 | [0006](adr/0006-stay-on-react-18-and-eslint-9.md) |

## 4.3 Target architecture

Layers, with dependencies pointing inward only. The domain layer imports nothing from React,
the browser or the other layers.

```mermaid
flowchart TB
  subgraph UI["Presentation: src/components"]
    Comps["BoardList · Board · Column<br/>TaskCard · Task"]; DnDAdapter["dndAdapter.js"]
  end
  subgraph APP["Application: src/context"]
    Provider["AppProvider (useReducer + save effect)"]; Hook["useBoards() hook"]
  end
  subgraph DOMAIN["Domain: src/domain (pure, no React)"]
    Reducer["boardReducer + selectors + moveTask"]; Actions["action creators"]; Ids["ids (UUID)"]
  end
  subgraph INFRA["Infrastructure: src/infrastructure"]
    Storage["storage.js<br/>versioned envelope, migrations, recovery"]
  end
  LS[("localStorage")]
  DND[["@hello-pangea/dnd"]]
  Comps --> Hook
  Comps --> DnDAdapter --> DND
  Comps --> DND
  Hook --> Provider
  Provider --> Reducer
  Provider --> Actions
  Provider --> Storage
  Actions --> Reducer
  Actions --> Ids
  Storage --> Reducer
  Storage --> LS
```

### Module dependency graph after reengineering (recovered from imports, `v0.4.0`)

```mermaid
flowchart LR
  main["main.jsx"] --> App["App.jsx"]
  main --> Prov["context/AppContext.jsx"]
  App --> Hook["context/boardContext.js"]
  App --> Red["domain/boardReducer.js"]
  App --> BoardList["components/BoardList.jsx"]
  App --> Board["components/Board.jsx"]
  Prov --> Red
  Prov --> Act["domain/actions.js"]
  Prov --> Sto["infrastructure/storage.js"]
  Prov --> Hook
  Act --> Red
  Act --> Ids["domain/ids.js"]
  Sto --> Red
  BoardList --> Hook
  Board --> Hook
  Board --> Column["components/Column.jsx"]
  Board --> Adp["components/dndAdapter.js"]
  Board --> DND[["@hello-pangea/dnd"]]
  Column --> Hook
  Column --> TaskCard["components/TaskCard.jsx"]
  Column --> DND
  TaskCard --> Hook
  TaskCard --> Task["components/Task.jsx"]
```

### Runtime flow: moving a card

```mermaid
sequenceDiagram
  actor U as User
  participant DnD as @hello-pangea/dnd
  participant B as Board.jsx
  participant A as actions.moveTask
  participant R as boardReducer
  participant P as AppProvider
  participant S as storage.saveState
  U->>DnD: drag card, drop on column
  DnD->>B: onDragEnd(DropResult)
  B->>B: toMove(result) adapter
  B->>A: moveTask(boardId, source, destination)
  A->>R: dispatch(task/moved)
  R-->>P: new immutable state (or same state if invalid)
  P-->>B: re-render via context
  P->>S: effect: save versioned envelope
```

**What changed, structurally**

| Concern | Legacy | Target |
|---|---|---|
| Where business rules live | 3 components, 10 copies | 1 pure module, 13 small handlers |
| How components change state | `setBoards(wholeArray)` or drilled callbacks | named actions from `useBoards()` |
| How third-party libraries are used | DnD result parsed inside the component | adapter (`toMove`) isolates the library format |
| Persistence | none | infrastructure module behind 2 functions (`loadState`, `saveState`) |
| Testability | needs the full UI | domain and storage testable without React |

The adapter and storage modules use **branch by abstraction**. The DnD library or the storage
back end (for example IndexedDB or a server) can be swapped behind an unchanged interface, so the
next modernization is incremental too.

## 4.4 Data migration design

- The stored format is an envelope: `{ schemaVersion, savedAt, data }`.
- `migrations[n]` upgrades version *n* to *n + 1*, and the steps are applied in order on load.
  v0 is the legacy in-memory shape (numeric board IDs, a stray `task.name`), so even a manual
  export from the old app can be imported.
- Validation runs after migration. Invalid data is **copied to a backup key, never deleted**.
- A build that finds a **newer** schema starts read-only and never writes. This is what makes
  code rollback safe (see [rollback-plan.md](rollback-plan.md)).

## 4.5 Implementation roadmap

| Phase | Content | Release | Status |
|---|---|---|---|
| 0 Baseline | Legacy imported unmodified; metrics, audit, logs | `v0.1.0-legacy` | ✅ Done |
| 1 Safety net | 21 characterization tests | `v0.1.1-safety-net` | ✅ Done |
| 2 Restructure and replatform | Pure reducer and actions; Vite, Vitest, @hello-pangea/dnd | `v0.2.0` | ✅ Done |
| 3 Data layer | Versioned localStorage; migration, backup, kill switch | `v0.3.0` | ✅ Done |
| 4 Quality | 6 defects fixed; accessibility | `v0.4.0` | ✅ Done |
| 5 Delivery | CI and release workflows; container definition; rollback rehearsal | `v0.5.0` | ✅ Done |
| 6 Verification | Publish repository, run GitHub CI, build image; Playwright e2e; read-only banner (PB-27) | v0.6.0 | Next |
| 7 Type safety | TypeScript, starting with domain and storage | later | Roadmap |
| 8 Platform | React 19; ESLint 10 when plugins support it | later | Roadmap |
| 9 Product | i18n; export and import; optional sync backend behind the storage interface | later | Roadmap |

Every phase ends in a tagged, releasable version, so the roadmap can stop after any phase
and still leave a better system than before.
