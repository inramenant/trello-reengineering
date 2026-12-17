# 5. Validation, quality and security

Status of the success criteria defined in [01 §1.6](01-problem-definition.md#16-measurable-success-criteria).
Measured on `v0.4.0` unless stated otherwise. Evidence: [`evidence/comparison.md`](evidence/comparison.md).

| ID | Criterion | Baseline | Target | Achieved | Status | Evidence |
|---|---|---|---|---|---|---|
| SC1 | Critical + high vulnerabilities | 40 | 0 | **0** (0 of any severity) | ✅ Met | `evidence/after/npm-audit.json` |
| SC2 | Statement coverage | 0% | ≥ 90% | **99.3%** (branches 93.2%) | ✅ Met | `evidence/after/test.log` |
| SC3 | Characterization suite green after every refactoring step | n/a | 100% | **100%**: green at every commit; changes only as `LEGACY-BUG` flips | ✅ Met | commit history |
| SC4 | Nested state updates in UI components | 10 | 0 | **0** | ✅ Met | `evidence/after/metrics/metrics.md` |
| SC5 | Duplication | 3.32% | 0% | **0%** | ✅ Met | `evidence/after/metrics/jscpd/` |
| SC6 | Known functional defects | 6 | 0 | **0** | ✅ Met | `LEGACY-BUG` tests flipped; `evidence/after/manual-dnd-check.md` |
| SC7 | Data survives reload | No | Yes, versioned | **Yes**, schema v1 with v0 migration | ✅ Met | storage tests; manual check |
| SC8 | JS bundle (gzip) | 77.41 kB | ≤ 85 kB | **77.77 kB** (+0.5%) | ✅ Met | `evidence/after/build.log` |
| SC9 | Build time | 6.3 s | ≤ legacy | **0.73 s** | ✅ Met | `evidence/after/build.log` |
| SC10 | Controls without a meaningful accessible name | 12 | 0 | **0** | ✅ Met | `src/__tests__/accessibility.test.jsx` |
| SC11 | CI green on `main` | none | green on every merge | n/a | ⏳ Pending (PB-17) | CI run links (to add) |
| SC12 | Rollback ≤ 10 min, no data loss | not possible | rehearsed | n/a | ⏳ Pending (PB-20) | rehearsal log (to add) |

## Quality checks in place

| Check | Tool | Gate |
|---|---|---|
| Static analysis | ESLint 9: recommended, React, hooks, jsx-a11y strict, complexity ≤ 8, depth ≤ 3 | 0 errors, 0 warnings |
| Unit tests | Vitest: reducer, storage, IDs, provider | all pass |
| Regression tests | 21 characterization flows through the UI | all pass; changes only as explicit flips |
| Accessibility tests | accessible names, keyboard-only flow, `aria-pressed` | all pass |
| Coverage | `@vitest/coverage-v8` | 90% statements and lines, 85% branches, 90% functions |
| Duplication and size | `tools/metrics` (pinned ESLint + jscpd) | tracked per release |
| Manual exploratory | real-browser drag-and-drop and migration checklist | recorded |

## Security checks

| Area | Finding / control | Status |
|---|---|---|
| Vulnerable dependencies | `npm audit`: 98 → 0. A CI job will fail on high or critical findings | ✅ / CI pending |
| Supply chain size | 1,356 → 356 packages; lockfile committed; `npm ci` used for exact installs | ✅ |
| Install scripts | npm flagged unreviewed `postinstall` scripts (core-js) in the legacy tree; gone after migration | ✅ |
| XSS | All user text is rendered via React (auto-escaped). No `dangerouslySetInnerHTML`, `eval` or `innerHTML` in `src/` | ✅ (code review) |
| Untrusted persisted data | Stored JSON is parsed in `try/catch`, structurally validated and migrated. Invalid data is quarantined in a backup key | ✅ (tests) |
| Secrets | None in the repository. The app has no credentials or API keys | ✅ |
| HTTP security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, …) | To be set in the nginx config of the container image | ⏳ PB-18 |

## Migration and rollback

See [rollback-plan.md](rollback-plan.md). The rehearsal (PB-20) will be recorded here.

## Limitations

- Measurements were taken on one machine, in single runs.
- Drag-and-drop is verified manually; automated e2e coverage is planned (PB-21).
- localStorage is per-browser and per-device and has no sync. Clearing site data deletes boards, which is inherent to the chosen persistence (ADR-0005).
