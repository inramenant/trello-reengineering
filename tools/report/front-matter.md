# Executive summary

**System.** *Trello Boards* is a small React single-page application for Kanban boards
(boards → columns → tasks, with drag-and-drop). It was received as an undocumented student
codebase with no history, no specification and no working tests.

**Problem.** Users lost all their boards on every page reload. Six functional defects were
present. The deprecated Create React App toolchain carried 98 known vulnerabilities (5 critical,
35 high), the drag-and-drop library was archived, and knowledge of the data structure was
duplicated across three UI components, which made every change risky.

**Approach.** The project followed a hybrid life cycle: four predictive phase gates for the
course milestones, with an iterative, branch-per-increment loop inside them. Reverse engineering
recovered the architecture, dependencies, code smells, metrics and a debt register of 16 items.
Five modernization alternatives were scored on eight weighted criteria. **Incremental
reengineering in place (A1)** won with 4.30 out of 5 and stayed first under every weighting tested.

**Implementation.** First, 21 characterization tests pinned the legacy behaviour. The code was
then restructured around a pure, unit-tested domain reducer and moved from CRA to Vite and
Vitest and to a maintained drag-and-drop library. Schema-versioned persistence with migration,
backup and a kill switch was added. The six defects and twelve accessibility gaps were fixed,
and a CI/CD pipeline, release workflow and hardened container definition were built. Each
increment was released as a Git tag, from `v0.1.0-legacy` to `v0.5.0`.

**Results.** All 12 measurable success criteria are met:

| Metric | Before | After |
|---|---|---|
| Known vulnerabilities | 98 | **0** |
| Installed packages | 1,356 | **356** |
| Automated tests / statement coverage | 1 failing / 0% | **72 passing / 99.3%** |
| Code duplication | 3.32% | **0%** |
| Known functional defects | 6 | **0** |
| Production build time | 6.3 s | **0.73 s** |
| Data survives reload | no | **yes, versioned** |
| Rehearsed rollback | not possible | **6 s, no data loss** |

The CI pipeline (SC11) passes on GitHub Actions, including the container build, and a deliberate
failing run showed that it blocks regressions. One step is open: the release workflow created the
GitHub Release but failed to upload the container image to the registry.

**Recommendation.** Fix the image upload and scan the image, then add end-to-end
drag-and-drop tests and a read-only warning banner, before any larger platform upgrade.
