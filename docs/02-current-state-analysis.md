# 2. Current-state analysis (reverse engineering)

All findings refer to the unmodified import, tag **`v0.1.0-legacy`**. Raw evidence (logs, metrics,
audit JSON) is in [`evidence/baseline/`](evidence/baseline/README.md).

## 2.1 Method

| Step | Technique | Tool / evidence |
|---|---|---|
| 1 | Inventory files, dependencies and scripts | `package.json`, `npm ls`, `npm outdated` |
| 2 | Recover the module dependency graph | static import extraction (`grep '^import'` on every file) |
| 3 | Recover the component tree and data flow | manual code reading; props and context usage |
| 4 | Establish a quality baseline | `npm ci`, `npm run build`, test run with coverage, `npm audit` |
| 5 | Measure maintainability | `tools/metrics` (ESLint 9.39.1 complexity/length/depth + jscpd 4.0.5 duplication), pinned so the after-measurement is identical |
| 6 | Pin down behaviour | 21 characterization tests on the unmodified code (93.5% statement coverage) |
| 7 | Exploratory testing | manual run in Chromium, including real drag-and-drop |

## 2.2 Software life cycle (as recovered)

The evidence points to an ad-hoc **code-and-fix** life cycle:

| Practice | Evidence in the archive | Maturity |
|---|---|---|
| Requirements | none written; features inferred from the UI | absent |
| Version control | archive without `.git`; history not recoverable | absent (for us) |
| Testing | only the CRA template test, which fails (it looks for "learn react" and renders without the context provider) | absent |
| Build / CI | `react-scripts` defaults; no pipeline configuration | minimal |
| Documentation | the CRA template README only | absent |
| Code review / linting | CRA default ESLint; 1 warning shipped | minimal |
| Release management | no versions, tags or changelog | absent |

**Consequence:** no requirement, test or history explained *why* the code behaves as it does.
Behaviour had to be recovered from the code and fixed by characterization tests before any change.

## 2.3 Architecture: legacy

### Module dependency graph (recovered from imports)

```mermaid
flowchart TD
  index["index.js"] --> App["App.jsx"]
  index --> Ctx["context/AppContext.jsx<br/>(useState: boards, activeBoardId)"]
  App --> Ctx
  App --> BoardList["components/BoardList.jsx"]
  App --> Board["components/Board.jsx"]
  BoardList --> Ctx
  Board --> Ctx
  Board --> Column["components/Column.jsx"]
  Board --> RBD[["react-beautiful-dnd<br/>(archived)"]]
  Column --> TaskCard["components/TaskCard.jsx"]
  Column --> RBD
  TaskCard --> Task["components/Task.jsx"]
  classDef ext fill:#fde2e2,stroke:#c0392b
  class RBD ext
```

### Component tree and data flow

```mermaid
flowchart TD
  P["AppProvider<br/>boards, setBoards, activeBoardId"] -->|context| A[App]
  A -->|context| BL[BoardList]
  A -->|"prop: board"| B[Board]
  B -->|"props: column, board,<br/>updateBoardColumns"| C[Column]
  C -->|"props: task, column, board,<br/>updateBoardColumns"| TC[TaskCard]
  TC -->|"props: task, onEdit,<br/>onToggleComplete"| T[Task]
  B -. "setBoards(whole array)" .-> P
  C -. "rebuilds board.columns" .-> B
  TC -. "rebuilds column.tasks + board.columns" .-> B
```

Observations:

- There is **no domain layer.** Each component edits the nested `boards → columns → tasks`
  structure itself and hands the whole new array back up. `Column` and `TaskCard` must receive
  the *entire board* just to rebuild it.
- There are **two update channels**: `BoardList` and `Board` use context, while `Column`,
  `TaskCard` and `Task` use callbacks passed down as props (`updateBoardColumns` is drilled
  three levels deep).
- **The data model is inconsistent.** Board IDs are numbers (`Date.now()`), while column and task
  IDs are strings (`Date.now().toString()`). `Task.jsx` reads `task.name`, which never exists
  (tasks have `title`). The description editor writes a stray `name: undefined` into every task
  it saves.
- **There is no persistence layer.** `useState([])` is the only store.

## 2.4 Baseline metrics

| Metric | Value |
|---|---|
| Source files / SLOC | 9 / 398 |
| Functions / avg CC / max CC | 63 / 1.57 / 7 |
| Avg / max function length | 10.1 / 85 lines. Components over 40 lines: `Column` 85, `Board` 73, `BoardList` 71, `TaskCard` 62 (with 4 near-identical handlers) |
| Duplicated code | 19 lines in 3 clones (3.32%), all in `TaskCard.jsx` |
| Hand-written nested-array updates (`.columns.map/filter`) | 10 in `Board` (3), `Column` (3), `TaskCard` (4) |
| Tests / coverage | 1 test, failing / 0% |
| Dependencies installed | 1,356 packages |
| Vulnerabilities | 98: 5 critical, 35 high, 51 moderate, 7 low |
| Build | passes, 1 ESLint warning; JS 77.41 kB gzip; 6.3 s |

Complexity per function is low because the app is small. **The debt is structural**
(duplication, coupling, missing layers) and environmental (toolchain, tests), not algorithmic.

## 2.5 Code smells

| # | Smell (Fowler catalogue) | Where | Evidence |
|---|---|---|---|
| CS1 | **Shotgun surgery** | Board, Column, TaskCard | 10 sites rebuild the nested structure; changing the data shape touches 3 files |
| CS2 | **Duplicated code** | `TaskCard.jsx` | jscpd: 3 clones of the "map tasks → map columns → update" block |
| CS3 | **Long method / large component** | `Column` (85 lines), `Board` (73), `BoardList` (71), `TaskCard` (62) | metrics tool |
| CS4 | **Feature envy** | Column, TaskCard | manipulate `board.columns`, which belongs to the board |
| CS5 | **Message chains / prop drilling** | `updateBoardColumns`, `board` passed 3 levels | data-flow diagram |
| CS6 | **Primitive obsession / inconsistent types** | IDs | numbers vs strings; `Date.now()` as identity |
| CS7 | **Dead code** | `reportWebVitals.js`, `logo.svg`, `index.css`, `setEditedName`, the `<h5>{task.name}</h5>` heading | never imported, rendered or used |
| CS8 | **Speculative generality / unused dependencies** | tailwindcss, postcss, autoprefixer, web-vitals | installed, never configured or imported |
| CS9 | **Inappropriate intimacy with the browser** | `window.confirm` inside components | hard to test; blocks the UI thread |
| CS10 | **Non-semantic markup** | `<div onClick>` as a button; `<div>` inside `<ul>`; emoji-only buttons | not keyboard-operable, no accessible names |

## 2.6 Defects discovered (pinned as `LEGACY-BUG` tests)

| # | Defect | How it was found | Root cause |
|---|---|---|---|
| 1 | Clicking a board's ✏️ also opens the board, so **board renaming is unreachable** | characterization test + coverage (`BoardList.jsx` lines 29–34 never executed) | click event bubbles to the parent `div` |
| 2 | Cancelling a board delete still opens the board | characterization test | same as #1 |
| 3 | All data is lost on reload | characterization test | no persistence |
| 4 | A rejected blank name stays in the input, and names are stored untrimmed (`"  Done"`) | characterization test (first run failed unexpectedly) | validation only rejects; it never normalizes or clears |
| 5 | Two items created in the same millisecond share an ID, so toggling one toggles both | characterization test with a frozen clock | `Date.now()` used as identity |
| 6 | Cards cannot be dropped into an **empty** column | manual exploratory test in Chromium | CSS `min-height` applied to `.task-list div` (the cards), not to `.task-list` (the drop zone, 0 px tall) |

## 2.7 Technical-debt register and prioritization

Priority = **(Impact × Interest) ÷ Effort**, each scored 1–5. *Impact* is the harm to users or to
the business. *Interest* is how much the debt slows or endangers every future change. *Effort* is
the cost to repay it. A score ≥ 4 means "repay in this project".

| ID | Debt item | Type | Impact | Interest | Effort | **Score** | Decision |
|---|---|---|---|---|---|---|---|
| TD1 | No automated tests (only test broken) | Test | 3 | 5 | 2 | **7.5** | Repay first (v0.1.1): it enables everything else |
| TD2 | No persistence: work lost on reload | Design | 5 | 2 | 2 | **5.0** | Repay (v0.3.0) |
| TD3 | Deprecated CRA, 98 vulnerabilities | Build/Dependency | 4 | 4 | 3 | **5.3** | Repay (v0.2.0) |
| TD4 | Shotgun surgery / duplicated state updates (CS1, CS2, CS4) | Code/Design | 3 | 5 | 3 | **5.0** | Repay (v0.2.0) |
| TD5 | Archived `react-beautiful-dnd` | Dependency | 3 | 3 | 2 | **4.5** | Repay (v0.2.0) |
| TD6 | Event-bubbling defects (#1, #2) | Defect | 4 | 2 | 1 | **8.0** | Repay (v0.4.0) |
| TD7 | `Date.now()` IDs (#5, CS6) | Defect/Design | 3 | 3 | 1 | **9.0** | Repay (v0.4.0) |
| TD8 | Untrimmed names, input not cleared (#4) | Defect | 2 | 2 | 1 | **4.0** | Repay (v0.4.0) |
| TD9 | Empty column cannot receive drops (#6) | Defect | 4 | 1 | 1 | **4.0** | Repay (v0.4.0) |
| TD10 | Accessibility (CS10) | Code | 3 | 2 | 2 | **3.0** | Repay (v0.4.0): low cost, done alongside TD6 |
| TD11 | Prop drilling (CS5) | Design | 2 | 3 | 2 | **3.0** | Repaid as a side effect of TD4 |
| TD12 | Dead code and unused dependencies (CS7, CS8) | Code | 1 | 2 | 1 | **2.0** | Repaid as a side effect of TD3 |
| TD13 | No CI/CD, no releases, no docs | Process | 3 | 4 | 3 | **4.0** | Repay (pipeline + docs) |
| TD14 | Hard-coded Russian strings, no i18n | Design | 2 | 2 | 3 | 1.3 | **Defer**: no requirement for other languages yet |
| TD15 | `window.confirm` in components (CS9) | Design | 1 | 1 | 2 | 0.5 | **Defer**: works; replace when a dialog component is needed |
| TD16 | Plain JavaScript (no static types) | Code | 2 | 3 | 4 | 1.5 | **Defer**: TypeScript migration on the roadmap |

```mermaid
quadrantChart
  title Technical debt: impact vs effort (bubble = item)
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan carefully
  quadrant-2 Quick wins
  quadrant-3 Fill-ins
  quadrant-4 Defer
  TD1 tests: [0.34, 0.63]
  TD2 persistence: [0.30, 0.88]
  TD3 CRA toolchain: [0.50, 0.75]
  TD4 shotgun surgery: [0.56, 0.56]
  TD5 archived DnD: [0.30, 0.57]
  TD6 bubbling bugs: [0.14, 0.80]
  TD7 Date.now ids: [0.12, 0.52]
  TD9 empty drop zone: [0.16, 0.70]
  TD14 i18n: [0.55, 0.30]
  TD16 TypeScript: [0.75, 0.35]
```

## 2.8 Summary of findings

1. **Repayment order follows dependencies, not only the score.** TD6 and TD7 score higher than TD1,
   but the missing safety net (TD1) is a precondition. Without it, no refactoring could
   be shown to be safe, so it was repaid first.
2. The **highest-impact user problem is data loss** (TD2). It had to be designed with migration and
   rollback in mind, because persisting data creates a compatibility commitment.
3. **Most security risk comes from one dependency decision** (CRA): replacing the toolchain removes
   almost every advisory at once.
4. Two defects (#1 and #6) were **only visible through coverage data and manual testing**. Static
   reading of the code did not reveal them. This justifies combining reverse-engineering techniques.
