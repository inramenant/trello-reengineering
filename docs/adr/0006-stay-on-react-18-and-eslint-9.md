# ADR-0006: Stay on React 18 and ESLint 9 for this release

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
`npm outdated` reports newer majors: React 19 and ESLint 10. `eslint-plugin-react` 7.37 declares
peer support only up to ESLint 9.7+, and npm marks ESLint 9 as no longer supported.

## Decision
Keep **React 18.3** and **ESLint 9.39** in this release (change requests CR-03 and CR-04).

- Changing the framework major in the same release as the toolchain and the state layer would
  stack risks and make failures hard to attribute (one risky change per increment).
- ESLint 10 would mean dropping `eslint-plugin-react` rules or running an unsupported pairing.

## Consequences
- The modernization objectives are met without a framework upgrade. `@hello-pangea/dnd`
  already supports React 19, so that path stays open.
- ESLint 9 is a dev-only tool and does not ship to users. The EOL notice is a known limitation,
  tracked on the roadmap (Phase 8).
- Revisit when `eslint-plugin-react` supports ESLint 10, or when React 18 leaves security support.
