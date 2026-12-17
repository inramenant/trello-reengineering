# Trello Boards: reengineered

A Kanban board app (boards → columns → tasks, drag-and-drop). It was reverse-engineered and
modernised from a legacy Create React App project as the final project for
**SFT7303: Software Development Management and Reengineering**.

| | Legacy (`v0.1.0-legacy`) | Now (`v0.4.0`) |
|---|---|---|
| Toolchain | Create React App 5 (deprecated), Jest | Vite 8, Vitest 5, ESLint 9 |
| Drag-and-drop | react-beautiful-dnd (archived) | @hello-pangea/dnd |
| State | Hand-written nested updates in 3 components | One pure reducer (`src/domain`) |
| Persistence | None | Schema-versioned localStorage with migration and recovery |
| Tests / coverage | 1 failing / 0% | 72 passing / 99% statements |
| `npm audit` | 98 vulnerabilities | 0 |

Full numbers: [docs/evidence/comparison.md](docs/evidence/comparison.md).

## Documentation

| Document | Content |
|---|---|
| [1. Problem definition](docs/01-problem-definition.md) | Context, stakeholders, business problem, constraints, objectives, success criteria |
| [2. Current-state analysis](docs/02-current-state-analysis.md) | Life cycle, recovered architecture and dependencies, metrics, code smells, defects, debt register |
| [3. Governance plan](docs/03-governance-plan.md) | Life-cycle choice, scope/WBS, backlog, PERT estimates, schedule, RACI, risks, change control, communication, Definition of Done |
| [4. Modernization strategy](docs/04-modernization-strategy.md) | Alternatives and decision matrix, technical decisions, target architecture, data migration, roadmap |
| [5. Validation](docs/05-validation.md) | Success criteria vs results, quality and security checks |
| [Architecture decision records](docs/adr/README.md) | ADR-0001 to ADR-0006 |
| [Rollback plan](docs/rollback-plan.md) | Release units, persistence safety, procedures |
| [Evidence](docs/evidence/comparison.md) | Baseline and after logs, metrics, before/after comparison |

## Requirements

- Node.js **22.12 or newer** (tested with 26.15.1) and npm

## Run

```bash
npm ci          # install exact locked dependencies
npm run dev     # http://localhost:3000
```

## Verify (the same checks the pipeline runs)

```bash
npm run lint       # ESLint: complexity, nesting, React hooks, jsx-a11y; zero warnings allowed
npm test           # 72 unit, characterization and accessibility tests
npm run coverage   # tests plus coverage gate (90% stmts / 85% branches)
npm run build      # production build to dist/
npm run verify     # all of the above
npm run metrics    # static metrics -> docs/evidence/after/metrics/
```

Run the metrics tool once with `cd tools/metrics && npm ci`.

## Configuration

| Variable | Effect |
|---|---|
| `VITE_PERSISTENCE=off` | Build without persistence (in-memory only); a rollback lever, see [docs/rollback-plan.md](docs/rollback-plan.md) |

## Project layout

```
src/
  domain/          pure business logic: boardReducer, action creators, ids (no React)
  infrastructure/  storage.js: versioned persistence, migrations, recovery
  context/         AppProvider (useReducer + persistence) and useBoards() hook
  components/      presentational React components + DnD adapter
  __tests__/       characterization (golden-master) and accessibility tests
tools/metrics/     pinned, standalone static-metrics tool used for before/after
docs/              evidence, rollback plan, project documentation
```

## Release history

| Tag | Content |
|---|---|
| `v0.1.0-legacy` | Original code, unmodified (baseline) |
| `v0.1.1-safety-net` | Characterization test suite (21 tests) on the unmodified code |
| `v0.2.0` | Domain reducer extraction; CRA → Vite/Vitest; @hello-pangea/dnd |
| `v0.3.0` | Versioned persistence with migration, backup and read-only safety mode |
| `v0.4.0` | Six legacy defects fixed; accessibility |

## Acknowledgements

- The original application is the `trello_project` codebase supplied for this course.
- Libraries: React, Vite, Vitest, Testing Library, @hello-pangea/dnd, ESLint, jscpd.
- AI assistance: parts of the refactoring, tests and documentation were drafted with
  Claude (Anthropic) under the author's direction. Every change was reviewed and verified
  by the author and is explained in the commit history.
