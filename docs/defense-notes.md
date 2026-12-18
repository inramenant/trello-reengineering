# Defense notes

> Author: Nariman Ten, group SE-261M · Course SFT7303 · Topic 15, integrated reengineering
>
> Defense format (requirements, section 5): 7–10 min presentation, 3–5 min demo, about 5 min questions.
> Slides: the "Integrated reengineering of a legacy React Kanban app" deck (15 slides, speaker notes on
> each slide; export it as PDF or PowerPoint). Technical report: [report/technical-report.pdf](report/technical-report.pdf).

## 1. Timing plan

| Slides | Section | Time | Running total |
|---|---|---|---|
| 1–3 | Cover, problem, objectives and success criteria | 1:30 | 1:30 |
| 4–5 | Current state and technical debt | 1:30 | 3:00 |
| 6–7 | Governance: life cycle, backlog, estimate, risks | 1:30 | 4:30 |
| 8–9 | Strategy and target design | 1:30 | 6:00 |
| 10–11 | Implementation, testing and DevOps | 1:30 | 7:30 |
| 12–13 | Results, migration and rollback | 1:00 | 8:30 |
| 14–15 | Conclusions, then hand over to the demo | 0:30 | 9:00 |

If time is short, compress slides 6–7 (the report has the full plan) and keep slides 12–13: the rubric
weights evaluation and rollback, and they carry the evidence.

## 2. Demo script (3–5 minutes)

Prepare **before** the defense, in two terminals at the repository root:

```powershell
npm run dev
```

```powershell
node scripts/deploy-local.mjs v0.5.0
node scripts/serve-static.mjs .cache/site 8090
```

Open `http://localhost:3000` (the dev app) and `http://127.0.0.1:8090` (the "production" site) in the
browser. Clear the 8090 site's storage once beforehand so the demo starts from an empty board list.

| # | Action | What to say | Time |
|---|---|---|---|
| 1 | On 8090: create a board, open it, add two columns and three tasks | "This is the released v0.5.0 artifact, served with the production headers." | 0:45 |
| 2 | Tab to a card, press Space, arrow keys, Space | "Drag-and-drop works from the keyboard; every control has an accessible name." | 0:30 |
| 3 | Click the rename button on a board, rename it | "This was defect 1: the click used to bubble and open the board." | 0:20 |
| 4 | Reload the page (F5) | "Data survives a reload: versioned envelope in localStorage." | 0:15 |
| 5 | DevTools → Application → Local Storage: show `{schemaVersion: 1, savedAt, data}` | "The schema version is what makes migration and rollback safe." | 0:20 |
| 6 | Third terminal: `node scripts/deploy-local.mjs v0.4.0`, reload 8090 | "Rollback: checksum verified, swapped in. The data is still there." | 0:40 |
| 7 | `node scripts/deploy-local.mjs v0.5.0`, reload | "And forward again: nothing lost." | 0:20 |
| 8 | Show the green CI run on GitHub Actions (offline: `docs/evidence/ci/<run>/summary.md`) | "Seven gates; the recorded negative test in `docs/evidence/ci` shows the gate turning red." | 0:40 |

**Fallback if something fails live:** show the recorded evidence instead:
`docs/evidence/rollback/timeline.txt`, `docs/evidence/rollback/deployments.log`, and the CI run summaries
under `docs/evidence/ci/`. Say plainly that the live step failed and show the recorded run.

## 3. Likely questions and short answers

**Why not rewrite from scratch?** The decision matrix (report, chapter 4) scores the rewrite 3.15
against 4.30. A rewrite discards behaviour nobody documented, and gives no value until it is finished.
The sensitivity check shows the rewrite overtakes only if maintainability and extensibility carry about
two-thirds of the weight.

**What is a characterization test, and why first?** A test that records what the code does today, not
what it should do. With 21 of them green before any change, every refactoring step can be shown to
preserve behaviour. Known bugs were pinned as LEGACY-BUG tests and flipped to FIXED in the same commit as
each fix, so every behaviour change is visible in the history.

**How did you measure technical debt?** A register of 16 items, each scored (impact × interest) ÷
effort on 1–5 scales. Interest is how much the item slows every future change. The score ranks; the
order of repayment also respects dependencies (tests before refactoring).

**Why a hybrid life cycle?** Fixed course milestones favour phase gates; reverse engineering keeps
changing the plan (two of six defects were found during implementation), which favours iterations. The
hybrid scored 4.7 of 5 against 3.9 for Scrum and 2.7 for Waterfall.

**How reliable is the 114-hour estimate?** It is a PERT three-point estimate: σ ≈ 7.3 h, so about
100–128 h at 95% confidence. It was made for manual work. AI assistance shortened implementation, so
actual hours cannot validate it; the report states this as a limitation and a lesson.

**How does the rollback avoid data loss?** Data is stored in a versioned envelope. A newer build
migrates old data forward; an older build that finds data from a newer schema switches to read-only mode
and never overwrites it. Unreadable data is copied to a backup key before anything else happens. The
rehearsal (v0.5 → v0.4 → v0.2 → v0.5) lost nothing; a verified rollback took 6 s.

**What did the rehearsal find?** Finding F1: in read-only mode the app does not warn the user that edits
will not be saved. Logged as CR-06 / PB-27 (Should, 2 SP), not yet implemented.

**Is CI really running?** Yes, on GitHub Actions: <https://github.com/Inramenant/trello-reengineering/actions>.
The run on `main` passed on Node 22 and 24, with the audit and the Docker build and smoke test. The
repository was published after v0.5.0, so earlier merges were checked with the local runner,
`scripts/ci-local.mjs`. The negative test proves the gate works: a planted one-line regression failed
15 of 72 tests.

**Why is the Release run red?** It passed the quality gate and created the GitHub Release with the
archive and checksum. Only the last step, uploading the Docker image to the registry, failed. The same
image builds and passes its smoke test in CI. (Update this answer once the cause is known.)

**How did you handle security?** Dependency vulnerabilities went from 98 to 0 by leaving the deprecated
toolchain. The audit is a pipeline gate. The served app sends a strict Content-Security-Policy and other
security headers, checked by the smoke test. No secrets are in the repository. Release archives carry a
SHA-256 checksum that the deploy verifies; a tampered archive was refused in the rehearsal.

**Why Context and useReducer instead of Redux?** The state is small and local. A pure reducer gives the
same testability as Redux without a new dependency (ADR-0004). The reducer is plain JavaScript, so moving
to Redux Toolkit later would reuse it.

**Why @hello-pangea/dnd?** It is the maintained fork of the archived react-beautiful-dnd with the same API,
so the swap needed no component rewrite (ADR-0003). The adapter module isolates it, so it can be replaced
later.

**Why not TypeScript or React 19?** Both are on the roadmap. They were deferred to keep each increment
small and its risk separate (CR-03, CR-05). ESLint 10 was rejected for now because a required plugin did
not support it (CR-04, ADR-0006).

**What did AI do, and what did you do?** AI assistance (Claude) was used for drafting code, tests and
documentation, as stated in the report (section 5.9). Every change went through the same gates as
hand-written code: tests, lint, review of each small commit. Be ready to open any file and explain it:
`src/domain/boardReducer.js`, `src/infrastructure/storage.js`, `src/context/AppContext.jsx`.

**What would you do next?** Fix the image upload in the release workflow and scan the
image; implement the read-only warning (CR-06); add Playwright tests for drag-and-drop and
reload; then TypeScript.

## 4. Before the defense: checklist

- [ ] Export the deck as PDF and PowerPoint (Share › Export), keep both offline.
- [ ] Open `docs/report/technical-report.pdf` and the repository in an editor.
- [ ] Run `npm ci` and `npm test` once on the presentation laptop.
- [ ] Prepare the demo terminals and browser tabs (section 2); clear the 8090 site's storage.
- [ ] Rehearse once with a timer: 9 minutes of slides, 4 minutes of demo.
- [ ] Set the defense date in the governance plan's schedule (milestone M8).
