# Before / after comparison

Legacy = tag `v0.1.0-legacy` (unmodified import). After = tag `v0.4.0`.
Both measured on 2026-12-18, Windows 11, Node.js 26.15.1, npm 11.21.3. Static metrics come from
the same pinned tool (`tools/metrics`, ESLint 9.39.1 + jscpd 4.0.5) run on both trees.
Raw evidence: `baseline/` and `after/`.

## Security and dependencies

| Metric | Legacy | After | Change |
|---|---|---|---|
| `npm audit` vulnerabilities | **98** (5 critical, 35 high, 51 moderate, 7 low) | **0** | −100% |
| Packages installed by `npm ci` | 1,356 | 356 | −74% |
| Clean install time (`npm ci`) | 61.5 s | 15.0 s | −76% |
| Deprecated or archived runtime/build deps | 2 (`react-scripts`, `react-beautiful-dnd`) | 0 | |
| Unused dependencies | 4 (tailwindcss, postcss, autoprefixer, web-vitals) | 0 | |
| Outdated direct dependencies (`npm outdated`) | 10 | 5 (major versions only, deferred: see limitations) | |

## Quality and testing

| Metric | Legacy | After | Change |
|---|---|---|---|
| Automated tests | 1 (failing) | 72 passing in 6 files | |
| Statement / branch coverage | 0% / 0% | 99.3% / 93.2% | |
| Coverage gate in pipeline | none | 90/85/90/90 % (stmts/branches/funcs/lines) | |
| Lint result | 1 warning (CRA defaults) | 0 problems under a stricter gate | |
| Lint gate | CRA defaults | + complexity ≤ 8, depth ≤ 3, jsx-a11y strict, max 0 warnings | |
| Known functional defects | 6 (`LEGACY-BUG` 1–6) | 0 | |
| Controls without a meaningful accessible name | 12 (9 emoji-only buttons, 3 unlabelled edit inputs) | 0 (tested) | |
| Data survives a page reload | No | Yes (schema-versioned, with migration and backup) | |

## Maintainability (static metrics)

| Metric | Legacy | After | Comment |
|---|---|---|---|
| Duplicated code (jscpd, ≥ 30 tokens) | 19 lines, 3 clones (3.32%) | **0** | |
| Places that rebuild the nested `columns` array | 10 in 3 UI components | 3: two private helpers in `domain/boardReducer.js` and one render loop (`Board.jsx`) | Every state change now goes through one module |
| Components that know the board data shape | 3 (Board, Column, TaskCard) | 0 | Components call intention-revealing actions |
| Avg function length | 10.1 lines | 5.3 lines | −48% |
| Max function length | 85 lines (`Column`) | 75 lines (`Column`) | components over 40 lines: 4 → 3; `TaskCard` 62 → 47. Their length is now mostly accessible JSX markup |
| Avg / max cyclomatic complexity | 1.57 / 7 | 1.53 / 7 | no function exceeds the gate of 8 |
| Functions with CC > 5 | 1 | 3 | `Task` render (7), `moveTask` (6), `loadState` (6). The last two are new, tested error handling |
| Prop-drilling depth of `updateBoardColumns` | 3 levels | 0 (context + actions) | |
| Source lines (SLOC) | 398 | 556 | +40%, all new code: persistence (100), domain layer (114), accessibility attributes |

## Build and delivery

| Metric | Legacy | After | Change |
|---|---|---|---|
| Production build time | 6.3 s | 0.73 s | −88% |
| JS bundle (gzip) | 77.41 kB | 77.77 kB | +0.5%, which absorbs persistence and accessibility features |
| CSS bundle (gzip) | 1.13 kB | 1.17 kB | |
| Release tags | none | `v0.1.0-legacy`, `v0.1.1-safety-net`, `v0.2.0`, `v0.3.0`, `v0.4.0` | |

## Interpretation

- **Security and supply chain** improved the most: almost all of the 98 advisories came
  from the deprecated CRA toolchain, which was removed.
- **Maintainability:** duplication fell to zero and knowledge of the data shape now lives in
  one module. SLOC went up because features were added (persistence, accessibility). Per-function
  size went down, which is the better measure of how easy the code is to change.
- **Complexity** was already low in the legacy code (a small app). The quality gate now stops it
  from growing: the reducer's original `switch` (CC 21) was caught by the new lint rule and split
  into per-action handlers before it was merged.
- **Bundle size** is flat because the same React 18 runtime dominates it.

## Limitations of the measurement

- One machine, one run per measurement. Timing numbers are indicative, not statistically tested.
- The "rebuild sites" metric is a regex count, not semantic analysis. It counts one render loop in both versions.
- Coverage comes from jsdom. Real drag-and-drop was verified manually (`after/manual-dnd-check.md`), not automatically.
