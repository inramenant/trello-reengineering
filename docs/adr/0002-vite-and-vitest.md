# ADR-0002: Replace Create React App with Vite and Vitest

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
`react-scripts` 5 (Create React App) is deprecated. Through its transitive tree it accounted for
nearly all of the 98 `npm audit` advisories (5 critical, 35 high) and 1,356 installed packages.
Options: keep CRA; eject CRA; Vite; Next.js; Parcel.

## Decision
Use **Vite** for dev server and build, and **Vitest** (jsdom) for tests, configured in one
`vite.config.js`. Use the ESLint 9 flat config with quality gates (complexity ≤ 8, depth ≤ 3,
0 warnings, jsx-a11y strict).

- Ejecting CRA would keep the same vulnerable webpack/Babel tree and make us maintain it.
- Next.js introduces a server/SSR model the product does not need (static hosting constraint).
- Parcel is viable, but Vite has the larger React ecosystem and a first-class test runner (Vitest).

## Consequences
- Measured: 0 vulnerabilities; 356 packages; install 61 s → 15 s; build 6.3 s → 0.7 s.
- Tests migrated with mechanical `jest.*` → `vi.*` substitutions; all 44 passed on the first run.
- `index.html` moves to the project root, and `%PUBLIC_URL%` placeholders are removed.
- JSX must live in `.jsx` files (Vite does not transform JSX in `.js`).
- The new lint gate immediately flagged the reducer `switch` (CC 21), which was split into
  per-action handlers.
