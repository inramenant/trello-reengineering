# 3. Project governance plan

## 3.1 Choice of life-cycle approach

| Criterion (weight) | Predictive (Waterfall) | Iterative (Scrum) | Flow (Kanban) | **Hybrid** |
|---|---|---|---|---|
| Fits fixed course milestones and deliverables (20%) | 5 | 3 | 2 | **5** |
| Copes with unknowns uncovered by reverse engineering (25%) | 1 | 5 | 4 | **5** |
| Overhead for a one-person team (15%) | 3 | 2 (ceremonies, roles) | 5 | **4** |
| Keeps a working, releasable system at every step (25%) | 1 | 5 | 4 | **5** |
| Produces assessable planning artefacts (15%) | 5 | 3 | 2 | **4** |
| **Weighted score (out of 5)** | 2.7 | 3.9 | 3.5 | **4.7** |

**Chosen: hybrid.**

- **Predictive outer frame.** Four phase gates, each tied to an assessment deliverable:
  G1 analysis complete → G2 strategy approved → G3 implementation released → G4 evaluation and defense.
  Scope, budget (hours) and milestones are fixed at G2.
- **Iterative inner loop.** Implementation is delivered in short increments. Each one is a
  branch, merged with `--no-ff` and tagged as a release. Each increment must leave `main`
  releasable and keep the characterization suite green. The work queue is visualized on a
  Kanban board (To do → In progress → Review → Done) with WIP = 1.

**Justification.** Reverse engineering keeps uncovering facts that change the plan. Two of the six
defects were found only *during* implementation. A pure waterfall would have frozen a wrong plan,
while pure Scrum adds ceremonies a solo developer cannot staff. Fixing the gates and iterating
inside them gives predictability for the course and adaptability for the code.

## 3.2 Scope

**In scope**

- Reverse engineering, metrics baseline and technical-debt analysis of `trello_project`
- Characterization tests; refactoring to a domain layer; toolchain and dependency modernization
- Versioned client-side persistence with migration and recovery
- Fixing all defects found; basic accessibility
- CI/CD pipeline, container image, release and rollback procedure
- Documentation: report, decision records, diagrams, presentation

**Out of scope** (explicit, to control scope creep)

- New user features (labels, due dates, multiple users, sharing)
- A backend, accounts or server-side storage
- A visual redesign or new UI language; i18n
- TypeScript migration, React 19 upgrade (both on the roadmap, see [04-modernization-strategy.md](04-modernization-strategy.md))

### Work breakdown structure

```mermaid
flowchart LR
  P[Trello reengineering] --> A[1 Analysis]
  P --> S[2 Strategy]
  P --> I[3 Implementation]
  P --> Q[4 Quality and DevOps]
  P --> D[5 Documentation and defense]
  A --> A1[1.1 Inventory and baseline metrics]
  A --> A2[1.2 Architecture recovery]
  A --> A3[1.3 Debt register]
  S --> S1[2.1 Alternatives and decision matrix]
  S --> S2[2.2 Target architecture and ADRs]
  I --> I1[3.1 Safety net]
  I --> I2[3.2 Domain refactoring]
  I --> I3[3.3 Toolchain migration]
  I --> I4[3.4 Persistence]
  I --> I5[3.5 Defects and accessibility]
  Q --> Q1[4.1 CI pipeline]
  Q --> Q2[4.2 Container and release]
  Q --> Q3[4.3 Validation and rollback rehearsal]
  D --> D1[5.1 Report]
  D --> D2[5.2 Slides and demo]
```

## 3.3 Prioritized product backlog

Priority uses **MoSCoW**. Within a priority level, items are ordered by debt score
([2.7](02-current-state-analysis.md#27-technical-debt-register-and-prioritization)) and by dependency.
Size is in story points (Fibonacci).

| ID | Epic | Backlog item (with acceptance criterion) | MoSCoW | SP | Status / release |
|---|---|---|---|---|---|
| PB-01 | E1 Safety net | Baseline captured: install, build, test, audit, metrics logged and reproducible | Must | 3 | Done · v0.1.1 |
| PB-02 | E1 | Characterization tests: every user flow pinned; ≥ 90% coverage on unmodified code | Must | 5 | Done · v0.1.1 |
| PB-03 | E2 Refactoring | Pure reducer owns every state transition; unit-tested without React | Must | 5 | Done · v0.2.0 |
| PB-04 | E2 | Components call actions only; 0 nested updates in UI; characterization suite unchanged and green | Must | 3 | Done · v0.2.0 |
| PB-05 | E3 Toolchain | CRA → Vite + Vitest; same tests pass; build ≤ legacy time | Must | 5 | Done · v0.2.0 |
| PB-06 | E3 | `react-beautiful-dnd` → `@hello-pangea/dnd`; DnD verified in a real browser under StrictMode | Must | 2 | Done · v0.2.0 |
| PB-07 | E3 | Unused dependencies and dead files removed | Should | 1 | Done · v0.2.0 |
| PB-08 | E3 | Lint gate: complexity ≤ 8, depth ≤ 3, 0 warnings | Should | 2 | Done · v0.2.0 |
| PB-09 | E4 Persistence | State saved to localStorage and restored on reload | Must | 5 | Done · v0.3.0 |
| PB-10 | E4 | Schema version + migration; corrupt data backed up; newer-version data never overwritten | Must | 3 | Done · v0.3.0 |
| PB-11 | E4 | Kill switch `VITE_PERSISTENCE=off` | Should | 1 | Done · v0.3.0 |
| PB-12 | E5 Defects | Board controls no longer open the board (#1, #2); board rename works | Must | 1 | Done · v0.4.0 |
| PB-13 | E5 | Names trimmed, input cleared, blank renames rejected (#4) | Should | 2 | Done · v0.4.0 |
| PB-14 | E5 | Unique IDs (#5) | Must | 1 | Done · v0.4.0 |
| PB-15 | E5 | Empty column accepts drops (#6) | Must | 1 | Done · v0.4.0 |
| PB-16 | E6 Accessibility | Every control named, board list keyboard-operable, jsx-a11y in gate (CR-01) | Should | 3 | Done · v0.4.0 |
| PB-17 | E7 DevOps | GitHub Actions CI: lint, test + coverage gate, build, audit on every push/PR | Must | 3 | Done (local) · v0.5.0. Workflow written; local mirror green; GitHub run pending |
| PB-18 | E7 | Docker image (multi-stage, nginx, security headers) | Should | 3 | In progress: Dockerfile + nginx written; image build pending Docker |
| PB-19 | E7 | Release workflow: tag → build → GitHub Release with artifact | Should | 2 | Done (local) · v0.5.0: `release-local.mjs` (tag, tar.gz, SHA-256, notes) |
| PB-20 | E7 | Rollback rehearsal recorded (v0.5 → v0.4 → v0.2 → v0.5, data intact) | Must | 2 | Done · 2026-12-18 |
| PB-21 | E7 | End-to-end DnD test (Playwright) replaces the manual check | Could | 3 | To do |
| PB-22 | E8 Docs | Problem, analysis, governance, strategy, ADRs | Must | 5 | Done |
| PB-23 | E8 | Technical report (PDF) | Must | 5 | Done · 2026-12-18 |
| PB-24 | E8 | Slides (10–15) and demo script | Must | 3 | Done · 2026-12-18 |
| PB-25 | n/a | Enter key submits new board/column/task | Could | 1 | Backlog |
| PB-27 | E4 | Visible banner when storage is read-only, unavailable or recovered (rehearsal finding F1, CR-06) | Should | 2 | To do |
| PB-26 | n/a | i18n (TD14) · TypeScript (TD16) · React 19 (CR-03) · backend sync | Won't (this release) | n/a | Roadmap |

**Totals:** 71 SP committed (PB-01…PB-24 and PB-27): 63 SP done, 8 SP remaining (PB-18 image build, PB-21, PB-27).

## 3.4 Effort estimation

Three-point (PERT) estimates per epic, in hours, for **one developer working manually without AI**.
They are the planning baseline for sizing the project. `E = (O + 4M + P) / 6`, `σ = (P − O) / 6`.

| Epic | Optimistic | Most likely | Pessimistic | **E (h)** | σ (h) |
|---|---|---|---|---|---|
| E0 Reverse engineering and analysis | 8 | 12 | 20 | 12.7 | 2.0 |
| E1 Safety net | 8 | 14 | 24 | 14.7 | 2.7 |
| E2 Domain refactoring | 6 | 10 | 18 | 10.7 | 2.0 |
| E3 Toolchain migration | 6 | 12 | 24 | 13.0 | 3.0 |
| E4 Persistence | 6 | 10 | 16 | 10.3 | 1.7 |
| E5 Defects | 3 | 6 | 12 | 6.5 | 1.5 |
| E6 Accessibility | 2 | 4 | 8 | 4.3 | 1.0 |
| E7 DevOps | 6 | 10 | 20 | 11.0 | 2.3 |
| E8 Documentation, report, slides | 20 | 30 | 45 | 30.8 | 4.2 |
| **Total** | 65 | 108 | 187 | **114.0** | **7.3** |

Project σ = √Σσ² ≈ 7.3 h. An approximately 95% confidence range is 114 ± 2σ, which is **about 100–128 hours**.
With roughly 20 h per week available, the plan needs **6 weeks**. A 10% management reserve
(about 11 h) is held for risks R6–R8.

**Estimate vs actual.** Implementation epics E1–E6 (estimated 60 h) were carried out with an
AI coding assistant under the author's direction. The Git timestamps show the implementation
commits within a single working session on 2026-12-18. Analysis, review, verification and
documentation stay with the author and are tracked against E0 and E8. Lesson for estimation:
**historical or expert estimates for manual work do not transfer to AI-assisted delivery.** The
bottleneck moves from writing code to specifying, reviewing and verifying it. Future estimates
should size the review and verification work explicitly.

## 3.5 Schedule

The phase gates are fixed. Completed phases show their actual dates (from Git tags), and the
remaining phases are planned from 2026-12-19. **The defense date must be set to the
instructor's deadline.**

```mermaid
gantt
  title Trello reengineering: phases and milestones
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  tickInterval 1day
  section Analysis (G1)
  Inventory, baseline, architecture recovery :done, a1, 2026-12-18, 1d
  Characterization tests (v0.1.1)            :done, a2, 2026-12-18, 1d
  section Strategy (G2)
  Alternatives, ADRs, governance plan        :done, s1, 2026-12-18, 1d
  section Implementation (G3)
  Domain refactor + toolchain (v0.2.0)       :done, i1, 2026-12-18, 1d
  Persistence (v0.3.0)                       :done, i2, 2026-12-18, 1d
  Defects + accessibility (v0.4.0)           :done, i3, 2026-12-18, 1d
  section Quality and DevOps
  CI pipeline, Docker, release workflow      :done, q1, 2026-12-18, 1d
  Validation + rollback rehearsal            :done, q2, 2026-12-18, 1d
  section Documentation and defense (G4)
  Technical report                           :active, d1, 2026-12-18, 2d
  Slides + demo script                       :d2, after d1, 2d
  Defense rehearsal                          :d3, after d2, 1d
```

| Milestone | Gate | Exit criterion | Evidence |
|---|---|---|---|
| M1 Baseline frozen | G1 | Legacy imported unmodified, metrics logged | tag `v0.1.0-legacy` |
| M2 Safety net in place | G1 | 21 characterization tests green on legacy | tag `v0.1.1-safety-net` |
| M3 Strategy approved | G2 | Decision matrix and ADRs accepted | `docs/04`, `docs/adr` |
| M4 Modern toolchain | G3 | Vite/Vitest, 0 vulnerabilities, tests green | tag `v0.2.0` |
| M5 Persistence | G3 | Reload keeps data; migration tested | tag `v0.3.0` |
| M6 Defect-free | G3 | All `LEGACY-BUG` tests flipped | tag `v0.4.0` |
| M7 Delivery pipeline | G4 | CI green on `main`; image built; rollback rehearsed | `docs/evidence/ci`, `docs/evidence/rollback` (image build pending Docker) |
| M8 Defense | G4 | Report, slides, demo submitted | PDF, slides |

## 3.6 Responsibilities (RACI)

R = responsible, A = accountable, C = consulted, I = informed.

| Activity | Author (PO, developer, QA, release manager) | Instructor / examiner | AI assistant (tool) |
|---|---|---|---|
| Scope, objectives, prioritization | **A/R** | C | n/a |
| Reverse engineering and analysis | **A/R** | I | R (support) |
| Architecture and strategy decisions | **A/R** | C | C |
| Implementation and tests | **A** | n/a | R (under review) |
| Code review and acceptance of every change | **A/R** | n/a | n/a |
| CI/CD and releases | **A/R** | I | R (support) |
| Report, slides, defense | **A/R** | I (assesses) | C |
| Topic approval and assessment | I | **A/R** | n/a |

The AI assistant is a tool. It is never *accountable*, and every change it produces is reviewed
and accepted by the author, as section 8 of the requirements demands.

## 3.7 Risk register

Probability (P) and impact (I) are scored 1–5. Score = P × I: ≥ 12 is high, 6–11 medium, ≤ 5 low.

| ID | Risk | P | I | Score | Response | Trigger / indicator | Status |
|---|---|---|---|---|---|---|---|
| R1 | Refactoring silently changes behaviour | 3 | 4 | 12 | **Mitigate:** characterization tests before any change; suite must stay green at every commit | a characterization test fails | Closed: suite green at every step |
| R2 | Toolchain migration breaks build or tests | 3 | 3 | 9 | **Mitigate:** isolated branch, same tests on the new runner | failing build on branch | Occurred (mock API, lint errors); fixed on branch before merge |
| R3 | New DnD library behaves differently | 2 | 4 | 8 | **Mitigate:** API-compatible fork; manual browser check under StrictMode | DnD check fails | Closed: reorder and cross-column moves verified |
| R4 | Persisted data lost or corrupted by a later change or a rollback | 3 | 5 | **15** | **Mitigate:** schema versioning, migrations, backup key, read-only mode for newer data, kill switch | load status `recovered` / `newer-version` | Closed: rehearsal passed, 5 scenarios, 0 data loss |
| R5 | Ecosystem incompatibility (ESLint 10 vs `eslint-plugin-react`) | 3 | 2 | 6 | **Accept:** stay on ESLint 9 (ADR-0006) | npm peer-dependency error | Occurred; accepted |
| R6 | Real drag-and-drop cannot be tested in jsdom | 5 | 3 | **15** | **Mitigate:** DnD adapter unit-tested; manual checklist; Playwright e2e (PB-21) | n/a | Occurred; manual evidence recorded |
| R7 | Scope creep (TypeScript, React 19, backend) | 4 | 3 | **12** | **Avoid:** explicit out-of-scope list; change control | new CR raised | Controlled: CR-03 to CR-05 deferred |
| R8 | Schedule overrun (part-time, single person) | 3 | 4 | **12** | **Mitigate:** Must items first; 10% reserve; WIP = 1 | remaining SP not falling | On track |
| R9 | Author cannot explain AI-assisted code at the defense | 3 | 5 | **15** | **Mitigate:** small, explained commits; author reviews every diff; ADRs; Q&A rehearsal | cannot explain a commit | Open: monitored until the defense |
| R10 | Browser storage unavailable (privacy mode, quota) | 2 | 3 | 6 | **Mitigate:** graceful in-memory fallback, tested | load status `unavailable` | Closed |
| R11 | Vulnerable dependencies reintroduced | 3 | 3 | 9 | **Mitigate:** `npm audit` in CI fails on high/critical | audit job red | Mitigated: audit stage in the pipeline |
| R12 | Legacy intent unknown (no Git history) | 5 | 2 | 10 | **Accept + mitigate:** treat current behaviour as the specification; every intended change is a documented `LEGACY-BUG` flip | n/a | Occurred; handled |

## 3.8 Change control

The process is lightweight and fits one developer with an external approver:

1. **Raise** a change request (CR) as an issue with: description, reason, affected backlog items,
   estimated effort, risk.
2. **Assess** it against the objectives (O1–O7), the remaining capacity and the risk register.
3. **Decide:** the author (product owner) decides within the reserve (≤ 5 SP). Anything larger, or
   anything that changes the scope statement, goes to the instructor.
4. **Implement** on its own branch. Merging requires the Definition of Done.
5. **Record** the decision here and, if it is architectural, as an ADR.

| CR | Request | Raised from | Decision | Effect |
|---|---|---|---|---|
| CR-01 | Add accessibility to scope | jsx-a11y and characterization findings | **Approved** (3 SP, within reserve) | PB-16, v0.4.0 |
| CR-02 | Fix empty-column drop defect (#6) | manual browser test during PB-06 | **Approved** (1 SP) | PB-15 |
| CR-03 | Upgrade to React 19 | `npm outdated` | **Deferred**: not needed for the objectives; separate risk | roadmap |
| CR-04 | Upgrade to ESLint 10 | npm deprecation notice | **Rejected for now**: plugin incompatibility (R5) | ADR-0006 |
| CR-05 | Migrate to TypeScript | maintainability idea | **Deferred**: large effort (TD16); roadmap | roadmap |
| CR-06 | Warn the user when storage is read-only | rollback rehearsal finding F1 | **Approved** (2 SP, within reserve) | PB-27 |

## 3.9 Stakeholder communication plan

| Stakeholder | What | Channel | Frequency |
|---|---|---|---|
| Instructor / examiner | Progress against milestones, risks, change requests | Short status note + repository link | Weekly and at each gate |
| Instructor / examiner | Final report, slides, live demo | PDF + repository access + defense | Once (G4) |
| End users | What changed, known limitations, how to recover data | Release notes (GitHub Releases / tag messages) | Each release |
| Future maintainers | Setup, architecture, decisions | README, `docs/`, ADRs, commit history | Continuous |
| Operations / hosting | How to build, deploy, roll back | `docs/rollback-plan.md`, Dockerfile, CI logs | Each release |

## 3.10 Engineering workflow and Definition of Done

**Git workflow.** `main` is always releasable. Work happens on short-lived branches
(`feat/…`, `fix/…`, `docs/…`) and is merged with `--no-ff`, so each increment stays visible in the
history. Commits follow *Conventional Commits* (`feat:`, `fix:`, `refactor:`, `build:`, `test:`,
`docs:`). Releases are annotated semantic-version tags.

```mermaid
gitGraph
  commit id: "import legacy" tag: "v0.1.0-legacy"
  commit id: "baseline evidence"
  commit id: "characterization tests" tag: "v0.1.1-safety-net"
  commit id: "refactor(domain)"
  commit id: "refactor(ui)"
  branch feat/vite-migration
  commit id: "build: Vite, Vitest, hello-pangea"
  checkout main
  merge feat/vite-migration tag: "v0.2.0"
  branch feat/persistence
  commit id: "feat(persistence)"
  checkout main
  merge feat/persistence tag: "v0.3.0"
  branch fix/legacy-bugs
  commit id: "fix: bubbling"
  commit id: "fix: trim names"
  commit id: "fix: uuid ids"
  commit id: "fix: drop zone"
  commit id: "feat(a11y)"
  checkout main
  merge fix/legacy-bugs tag: "v0.4.0"
  branch docs/project-documentation
  commit id: "docs + evidence"
  checkout main
  merge docs/project-documentation
  branch feat/delivery-pipeline
  commit id: "ci: workflows, container"
  commit id: "ci: release script"
  checkout main
  merge feat/delivery-pipeline
  commit id: "chore(release)" tag: "v0.5.0"
```

**Definition of Done** (an increment is merged only when all of these hold)

- [ ] `npm run verify` is green: lint with 0 warnings, all tests, coverage ≥ gate, production build
- [ ] The characterization suite is unchanged, or any change is an explicit `LEGACY-BUG` flip in the same commit
- [ ] New behaviour has unit or component tests
- [ ] `npm audit` reports no high or critical vulnerabilities
- [ ] Docs, ADRs and the rollback plan are updated when behaviour, architecture or data format changes
- [ ] The author has reviewed the diff and can explain it
