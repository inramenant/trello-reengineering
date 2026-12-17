# 1. Problem definition

> Course: SFT7303 Software Development Management and Reengineering. Topic 15: *Integrated
> reengineering of an existing application*, also covering topics 2 (technical debt), 7 (data layer),
> 10 (regression testing) and 14 (dependency modernization).
> Author: Nariman Ten, group SE-261M

## 1.1 System context

`trello_project` is a single-page Kanban web application written in React. Users create
**boards**, add **columns** (lists) to a board, add **tasks** (cards) to columns, edit and complete
tasks, and move tasks between columns with drag-and-drop. The interface is in Russian.

The application runs entirely in the browser. It has no backend, no user accounts and no network
calls. It was bootstrapped with Create React App (CRA). Its dependency versions (React 18.3.1,
Tailwind 4.1.4, Testing Library 16.3) place its creation around April 2025.

```mermaid
C4Context
  title System context (legacy and target, unchanged scope)
  Person(user, "Board user", "Plans personal or small-team work")
  System(app, "Trello Boards SPA", "React single-page app, runs in the browser")
  System_Ext(browser, "Web browser", "Hosts the app; localStorage (target only)")
  System_Ext(host, "Static web host", "Serves the built files (nginx / any CDN)")
  Rel(user, app, "Creates boards, columns, tasks; drags cards")
  Rel(app, browser, "Runs in; persists state to (target)")
  Rel(host, app, "Delivers HTML/JS/CSS")
```

## 1.2 Stakeholders

| Stakeholder | Interest | Influence | What they need from this project |
|---|---|---|---|
| End users (students, small teams) | Reliable task tracking that does not lose work | Medium | Data that survives a reload, no confusing bugs, keyboard access |
| Product owner / sponsor (the author, acting for the users) | Value for effort; a future-proof product | High | A prioritized backlog, a predictable plan, visible progress |
| Developer / maintainer (the author) | Code that is safe and cheap to change | High | Tests, clear structure, a modern toolchain, documentation |
| Future maintainers / contributors | Fast onboarding | Low (now), High (later) | README, decision records, architecture diagrams |
| Security / operations (hosting) | No known vulnerabilities; repeatable deploys | Medium | Clean `npm audit`, CI pipeline, container image, rollback plan |
| Course instructor / examiner | Evidence of management and reengineering competence | High | Traceable decisions, metrics, a runnable demo |

## 1.3 Business problem

The application works for a short demo but fails as a product:

1. **Users lose all their work on every reload.** State lives only in memory.
2. **Several features are broken or unreachable.** Renaming a board is impossible. Cancelling a
   delete opens the board instead. Cards cannot be dropped into an empty column. Items created
   in the same millisecond become entangled. (These six defects were discovered during this
   project; see [02-current-state-analysis.md](02-current-state-analysis.md).)
3. **The codebase is expensive and risky to change.** Board-update logic is copied across three
   components (10 hand-written nested-array updates). The project has no working tests, no CI and
   no documentation.
4. **The toolchain is a liability.** CRA is deprecated and pulls in 1,356 packages with
   **98 known vulnerabilities (5 critical)**. The drag-and-drop library `react-beautiful-dnd` is
   archived and does not officially support React 18 StrictMode.

Without intervention, every new feature raises the defect rate further, and the deprecated
toolchain will eventually stop installing or building on current Node.js releases.

## 1.4 Constraints

| Type | Constraint |
|---|---|
| Scope | Keep the product scope: same features, same UI language and look. No backend and no accounts. |
| Compatibility | Existing user-visible behaviour must be preserved except for deliberate defect fixes. |
| Technology | Stay within the React ecosystem (team skill set). Pure static hosting must remain possible. |
| Resources | One developer, part-time, about 6 weeks (course schedule); zero budget, open-source tools only. |
| Assessment | Changes must be traceable in Git and measurable before and after. Every decision must be justifiable at the oral defense. |
| Legacy evidence | The code was received as a ZIP archive **without Git history**. Repository-history analysis therefore starts at the import commit (`v0.1.0-legacy`). |

## 1.5 Modernization objectives

| ID | Objective |
|---|---|
| O1 | Establish a **safety net**: automated regression tests that capture current behaviour before any change |
| O2 | **Remove structural technical debt**: one place for business logic, no duplicated state updates, no prop drilling |
| O3 | **Modernize the toolchain** and remove vulnerable, deprecated and unused dependencies |
| O4 | **Add durable persistence** with a safe data-migration and recovery path |
| O5 | **Fix all known functional defects** and the basic accessibility gaps |
| O6 | Introduce **engineering practices**: branching, tagged releases, quality gates, CI/CD, containerized delivery |
| O7 | Make the system **documented and evidence-based**: metrics, diagrams, decision records, rollback plan |

## 1.6 Measurable success criteria

Targets were set before implementation. The achieved values are tracked in
[05-validation.md](05-validation.md).

| ID | Criterion | Legacy baseline | Target | Objective |
|---|---|---|---|---|
| SC1 | Critical + high `npm audit` vulnerabilities | 40 | **0** | O3 |
| SC2 | Statement coverage of `src/` | 0% | **≥ 90%** (enforced in CI) | O1 |
| SC3 | Characterization tests green after every refactoring step | n/a | **100%** of steps | O1, O2 |
| SC4 | Hand-written nested state updates in UI components | 10 | **0** | O2 |
| SC5 | Code duplication (jscpd, ≥ 30 tokens) | 3.32% | **0%** | O2 |
| SC6 | Known functional defects | 6 | **0** | O5 |
| SC7 | User data survives page reload | No | **Yes**, with schema versioning | O4 |
| SC8 | Production JS bundle (gzip) | 77.41 kB | **≤ +10%** (≤ 85 kB) | O3 |
| SC9 | Production build time | 6.3 s | **≤ legacy** | O3 |
| SC10 | Controls without a meaningful accessible name | 12 | **0** | O5 |
| SC11 | CI pipeline (lint, test + coverage, build, audit) green on `main` | none | **Green** on every merge | O6 |
| SC12 | Rollback to the previous release without data loss | not possible | **≤ 10 min, no data loss** (rehearsed) | O6 |
