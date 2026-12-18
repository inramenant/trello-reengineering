# 5. Validation, quality and security

Status of the success criteria defined in [section 1.6](01-problem-definition.md#16-measurable-success-criteria).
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
| SC11 | CI green on `main` | none | green on every merge | **Green** on `main` in GitHub Actions (all 4 jobs) and locally (7/7 stages); a negative test proves the gate blocks a regression | ✅ Met | `evidence/ci/github-actions.md`, `evidence/ci/` |
| SC12 | Rollback ≤ 10 min, no data loss | not possible | rehearsed | **6 s** to a verified rollback; 5 scenarios, 0 data loss | ✅ Met | `evidence/rollback/README.md` |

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
| Vulnerable dependencies | `npm audit`: 98 → 0. The pipeline stage `npm audit --audit-level=high` fails the build | ✅ |
| Supply chain size | 1,356 → 356 packages; lockfile committed; `npm ci` used for exact installs | ✅ |
| Install scripts | npm flagged unreviewed `postinstall` scripts (core-js) in the legacy tree; gone after migration | ✅ |
| XSS | All user text is rendered via React (auto-escaped). No `dangerouslySetInnerHTML`, `eval` or `innerHTML` in `src/` | ✅ (code review) |
| Untrusted persisted data | Stored JSON is parsed in `try/catch`, structurally validated and migrated. Invalid data is quarantined in a backup key | ✅ (tests) |
| Secrets | None in the repository. The app has no credentials or API keys | ✅ |
| HTTP security headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP) | Defined once in `deploy/security-headers.conf`; checked by the pipeline smoke stage; no CSP violations in the browser, including drag-and-drop | ✅ (all headers on the local mirror; CSP and `nosniff` also on the container in CI) |
| Artifact integrity | SHA-256 checksum created at release, verified before every deploy; a tampered archive is refused (rehearsal scenario 5) | ✅ |
| Container | Multi-stage build, non-root `nginx-unprivileged`, healthcheck, no Node.js in the runtime image | ✅ built and smoke-tested in GitHub Actions; not yet scanned for vulnerabilities |

## Migration and rollback

See [rollback-plan.md](rollback-plan.md). Rehearsed on 2026-12-18: v0.5.0 → v0.4.0 → v0.2.0 → v0.5.0, plus newer-schema and tampered-artifact scenarios, all passed ([evidence](evidence/rollback/README.md)). **Result: all 12 success criteria are met.**

## Limitations

- Measurements were taken on one machine, in single runs.
- Drag-and-drop is verified manually; automated e2e coverage is planned (PB-21).
- Hosted CI started on 2026-12-18. Earlier merges were checked only locally.
- The release workflow created the GitHub Release for v0.5.0, but its last step, uploading the container image to the registry, failed ([evidence](evidence/ci/github-actions.md)). The image has not been scanned.
- In read-only mode (newer schema, storage unavailable) the UI does not warn that edits will not be saved (rehearsal finding F1, backlog PB-27).
- localStorage is per-browser and per-device and has no sync. Clearing site data deletes boards, which is inherent to the chosen persistence (ADR-0005).
