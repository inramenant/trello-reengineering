# Baseline evidence — `v0.1.0-legacy`

Collected 2026-12-18 on the unmodified legacy code (commit tagged `v0.1.0-legacy`).
Environment: Windows 11, Node.js 26.15.1, npm 11.21.3.

## Reproduce

```bash
git checkout v0.1.0-legacy
npm ci                                                       # -> npm-ci.log
npm run build                                                # -> build.log
CI=true npx react-scripts test --watchAll=false --coverage   # -> test.log
npm audit --json > npm-audit.json ; npm outdated             # -> npm-outdated.txt
cd tools/metrics && npm ci && cd ../..
node tools/metrics/metrics.mjs src docs/evidence/baseline/metrics "v0.1.0-legacy baseline"
```

(`tools/metrics` was added after the baseline tag. It is a standalone tool with pinned
versions, so it gives the same results when run against the legacy tree.)

## Summary

| Area | Result | Evidence |
|---|---|---|
| Install | 1,356 packages, 61 s | `npm-ci.log` |
| Build | Passes with 1 ESLint warning (`setEditedName` unused in `Task.jsx`) | `build.log` |
| Bundle size (gzip) | JS 77.41 kB, CSS 1.13 kB | `build.log` |
| Tests | **1 of 1 failing** (TypeError: `AppContext` used without `AppProvider`) | `test.log` |
| Test coverage | **0%** effective (the only test crashes before any assertion) | `test.log` |
| Vulnerabilities | **98** (5 critical, 35 high, 51 moderate, 7 low) | `npm-audit.json` |
| Deprecated stack | `react-scripts` 5 (CRA deprecated), `react-beautiful-dnd` 13 (archived) | `package.json` |
| Outdated direct deps | 10 | `npm-outdated.txt` |
| Source LOC / SLOC | 462 / 398 in 9 files | `metrics/metrics.md` |
| Functions / avg CC / max CC | 63 / 1.57 / 7 | `metrics/metrics.md` |
| Longest function | 85 lines | `metrics/metrics.md` |
| Duplication (jscpd, 30 tokens) | 19 lines, 3 clones (3.32%) | `metrics/jscpd/` |
| "Rebuild columns" sites | **10** places in 3 components know the board data shape | `metrics/metrics.md` |
| Persistence | None. All data is lost on page reload | code inspection |

## Characterization test suite (safety net)

`src/__tests__/characterization.test.jsx` replaces the broken template test (`App.test.js`).
It drives the legacy UI with Testing Library and records current behaviour, defects included.

```bash
CI=true npx react-scripts test --watchAll=false --verbose --coverage   # -> characterization-tests.log
```

| Result | Value |
|---|---|
| Tests | 21 / 21 passing on the **unchanged** legacy code |
| Statement / branch / function / line coverage | 93.5% / 88.2% / 93.4% / 94.2% |

Defects pinned as `LEGACY-BUG` tests (each will be fixed in a separate, traceable commit):

1. Clicking a board's ✏️ also opens the board (click event bubbles to the parent).
   **As a result, board renaming can never be reached** (`BoardList.jsx` lines 29–34 are never covered).
2. Cancelling a board delete still opens the board (same cause).
3. No persistence: reloading the page loses all data.
4. Rejected blank input is not cleared, and names are never trimmed (`"  Done"`).
5. IDs come from `Date.now()`: two items created in the same millisecond share an ID,
   so toggling one task also toggles the other (React also warns about duplicate keys).
