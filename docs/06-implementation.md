# 6. Implementation and engineering practices

This chapter describes the representative change that was implemented: the whole of strategy A1,
delivered as five releasable increments. It also covers the engineering practices that make the
change traceable, tested and reversible.

## 6.1 Increments delivered

| Increment | Branch | Release | What changed | Evidence |
|---|---|---|---|---|
| Baseline | `main` | `v0.1.0-legacy` | Original code imported unmodified; baseline metrics, audit and build logs captured | `docs/evidence/baseline/` |
| Safety net | `main` | `v0.1.1-safety-net` | 21 characterization tests pin the legacy behaviour, including 4 known bugs written as `LEGACY-BUG` tests | `src/__tests__/characterization.test.jsx` |
| Restructure and replatform | `feat/vite-migration` | `v0.2.0` | Pure domain reducer and action creators; UI routed through context actions; CRA → Vite + Vitest; `react-beautiful-dnd` → `@hello-pangea/dnd`; ESLint 9 flat config with quality gates | ADR-0002, 0003, 0004 |
| Data layer | `feat/persistence` | `v0.3.0` | Schema-versioned localStorage with migration v0 → v1, quarantine backup, read-only mode for newer data, kill switch | ADR-0005, `storage.test.js` |
| Quality | `fix/legacy-bugs` | `v0.4.0` | 6 legacy defects fixed (each `LEGACY-BUG` test flipped in the same commit); accessible names, keyboard flow | `accessibility.test.jsx`, `evidence/after/` |
| Delivery | `feat/delivery-pipeline` | `v0.5.0` | CI and release workflows, container image definition, local CI and release tooling, rollback rehearsal | `docs/evidence/ci/`, `docs/evidence/release/`, `docs/evidence/rollback/` |

## 6.2 The central refactoring: one place for state changes

In the legacy code, three UI components each rebuilt the nested `boards → columns → tasks` array
themselves and passed the result up through `updateBoardColumns` (10 rebuild sites, 3 clones).

**Before** (`Column.jsx`, legacy): the component knows the whole data shape.

```jsx
const addTask = () => {
  const newTask = { id: Date.now().toString(), title: newTaskName, completed: false };
  const updatedColumns = board.columns.map((col) =>
    col.id === column.id ? { ...col, tasks: [...col.tasks, newTask] } : col
  );
  updateBoardColumns(updatedColumns);
  setNewTaskName('');
};
```

**After:** the component states an intention. The pure reducer owns the data shape, validation
and ID generation, and composes small update helpers.

```js
// src/domain/boardReducer.js
const updateColumn = (state, boardId, columnId, fn) =>
  updateBoard(state, boardId, (board) => ({
    ...board,
    columns: board.columns.map((c) => (c.id === columnId ? fn(c) : c)),
  }));
const updateTasks = (state, boardId, columnId, fn) =>
  updateColumn(state, boardId, columnId, (column) => ({ ...column, tasks: fn(column.tasks) }));

const addTask = (state, p) =>
  ifValid(state, p.title, (title) =>
    updateTasks(state, p.boardId, p.columnId, (tasks) => [...tasks, { id: p.id, title, completed: false }]));
```

```jsx
// src/components/TaskCard.jsx (after)
onClick={() => actions.deleteTask(boardId, columnId, task.id)}
```

The result: 0 clones, 0 nested updates in UI components, and a reducer that is unit-tested
without rendering anything (29 tests). Each action is a small handler in a lookup table, so the
complexity gate (≤ 8) holds. The first version, a `switch` with cyclomatic complexity 21, was
rejected by the gate and split before it was merged.

```mermaid
flowchart TB
  UI["Components<br/>(Board, Column, TaskCard, BoardList)"] -- "actions.addTask(...)" --> A["domain/actions.js"]
  A -- "dispatch({type, payload})" --> R["domain/boardReducer.js<br/>(pure, validated)"]
  R -- "new state" --> P["context/AppContext.jsx<br/>(useReducer)"]
  P -- "saveState (if writable)" --> S["infrastructure/storage.js<br/>(versioned localStorage)"]
  S -- "loadState + migrate" --> P
  P -- "state via useBoards()" --> UI
```

## 6.3 Version control and Git workflow

- **One branch per increment** (`feat/…`, `fix/…`, `docs/…`), merged into `main` with `--no-ff`
  so that each increment stays visible as a unit in the history and can be reverted as one.
- **Conventional Commits** (`refactor(domain): …`, `test: …`, `ci: …`, `chore(release): …`). The
  type tells a reviewer what kind of risk a commit carries; release notes are generated from them.
- **Annotated release tags** `v0.1.0-legacy` … `v0.5.0` on `main`. Every tag is a rollback target.
- **Rule:** the characterization suite is green at every commit on `main`. A test changes only
  when a defect is fixed on purpose (`LEGACY-BUG` → `FIXED`), in the same commit as the fix.

Repository state at release v0.5.0: 5 branches merged with `--no-ff` (three code increments, the documentation, the delivery pipeline) and 7 tags.

## 6.4 Testing strategy

| Layer | File | Tests | Purpose |
|---|---|---|---|
| Characterization (regression) | `src/__tests__/characterization.test.jsx` | 23 | Whole-app user flows through the real UI. Pinned legacy behaviour before any change and guarded every refactoring step |
| Accessibility | `src/__tests__/accessibility.test.jsx` | 5 | Every control has an accessible name; a keyboard-only flow works; toggle state is announced |
| Domain unit | `src/domain/boardReducer.test.js` | 29 | Every action, validation, trimming, moves, immutability |
| Persistence unit | `src/infrastructure/storage.test.js` | 10 | Envelope, v0 → v1 migration, corrupt data quarantine, newer-schema read-only mode, unavailable storage |
| Provider integration | `src/context/AppContext.test.jsx` | 4 | Saving, newer-version data never overwritten, persistence switched off, hook used outside its provider |
| IDs | `src/domain/ids.test.js` | 1 | Unique IDs from `crypto.randomUUID` |

**72 tests in total** (table-driven cases counted individually, as Vitest reports them), with coverage of 99.3% of
statements and 93.2% of branches. The gate is 90% statements, lines and functions, and 85% branches.
Drag-and-drop in a real browser was checked manually with the keyboard sensor, because jsdom has
no layout engine (`docs/evidence/after/manual-dnd-check.md`).

## 6.5 CI/CD pipeline

```mermaid
flowchart LR
  push["push / pull request"] --> verify
  subgraph verify["verify (Node 22 and 24)"]
    direction TB
    i["npm ci"] --> l["lint<br/>0 warnings"] --> t["tests + coverage gate"] --> b["build"] --> s["bundle budget<br/>≤ 85 kB gzip"]
  end
  push --> sec["security<br/>npm audit --audit-level=high"]
  verify --> cont["container<br/>docker build + header smoke test"]
  tag["tag vX.Y.Z"] --> rel["release<br/>verify → tar.gz + SHA-256 → GitHub Release → GHCR image"]
```

- `.github/workflows/ci.yml` runs on every push and pull request; `.github/workflows/release.yml`
  runs on version tags.
- **Hosted runs.** The repository is public at
  <https://github.com/Inramenant/trello-reengineering>. On 2026-12-18 the CI workflow passed on
  `main`: both Node versions, the dependency audit, and the container build with its smoke test.
  The run list is in `docs/evidence/ci/github-actions.md`.
- **Local runs.** Before the repository was published, the same stages were run by
  `scripts/ci-local.mjs` (`npm run ci:local`). It executes the same commands in the same order and
  writes one log per stage plus a summary to `docs/evidence/ci/`. The smoke stage starts the built
  site on `scripts/serve-static.mjs`, which reads the same header file as the nginx image, and
  checks the health endpoint, routing, caching and all six security headers.
- **Negative test.** A one-line regression (new tasks prepended instead of appended) was applied
  without committing. The pipeline failed at the test stage: 15 of 72 tests caught it (7 reducer
  tests, 8 characterization tests). This shows that the gate actually blocks regressions.

## 6.6 Release workflow

`npm run release:local -- X.Y.Z` mirrors `release.yml`:

1. Refuse unless on a clean `main` and the tag does not exist yet.
2. Bump the version and commit `chore(release): vX.Y.Z`.
3. Run the full pipeline. Stop if any stage fails.
4. Package `dist/` as `trello-boards-vX.Y.Z.tar.gz` and write its SHA-256 checksum.
5. Generate release notes from the commits since the previous tag.
6. Commit the evidence (pipeline logs, notes, checksum, file manifest) and create an annotated tag.

**Release v0.5.0** passed all 7 stages. Its artifact checksum is
`391e7ea8…3a0975ae32` (full value in `docs/evidence/release/v0.5.0/`). The first attempt
failed at step 6 because an ignore pattern hid the evidence folder. The version bump was undone,
the pattern fixed in its own commit, and the release re-run. Because the tag is created last, a
failed release leaves no tag behind.

**On GitHub**, pushing the `v0.5.0` tag ran `release.yml`. It passed the quality gate and created the
GitHub Release with the archive and checksum. The last step, uploading the container image to the
registry, failed and is still open.

## 6.7 Deployment artifact

| Item | Design | Status |
|---|---|---|
| `Dockerfile` | Multi-stage: `node:22-alpine` builds, `nginxinc/nginx-unprivileged:1.27-alpine` serves on port 8080 as a non-root user; healthcheck on `/healthz`; build argument `VITE_PERSISTENCE` (kill switch) | Built and smoke-tested in GitHub Actions; not built locally (no Docker on the machine) |
| `deploy/nginx.conf` | SPA fallback, `no-cache` for `index.html`, one-year `immutable` cache for hashed assets, `server_tokens off` | Behaviour mirrored and tested by the local server |
| `deploy/security-headers.conf` | CSP (`default-src 'self'`, no inline scripts, `frame-ancestors 'none'`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, COOP | Verified in the pipeline and in the browser (no CSP violations, including drag-and-drop) |

## 6.8 Build and run instructions

```bash
npm ci                         # exact install from the lockfile (Node ≥ 22.12)
npm run dev                    # development server on http://localhost:3000
npm test                       # 72 tests
npm run verify                 # lint + coverage gate + production build
npm run ci:local               # full pipeline with recorded evidence
npm run serve:dist             # serve dist/ with production headers on :8080
docker build -t trello-boards . && docker run -p 8080:8080 trello-boards
```

## 6.9 Use of AI assistance

Implementation was carried out with an AI coding assistant (Claude, Anthropic) under the
author's direction, as permitted by section 8 of the project requirements. The author chose the
topic, the strategy and the order of the work, reviewed every change, and ran the
verifications. The small, single-purpose commits, the ADRs and this report exist partly so that
every decision can be explained at the defense. The effect of this on the effort estimate is
discussed in section 3.4.
