# CI run: NEGATIVE TEST: deliberate regression (new tasks prepended)

**Result: ❌ FAILED**

| | |
|---|---|
| Commit | `f5e8da8` on `feat/delivery-pipeline` (with uncommitted changes) |
| Started | 2026-12-17T22:47:18.839Z |
| Runner | Windows_NT 10.0.26300, Node.js v26.15.1, npm 11.21.3 |
| Mirrors | `.github/workflows/ci.yml` jobs `verify` + `security` (container job needs Docker) |

| # | Stage | Result | Duration | Log |
|---|---|---|---|---|
| 1 | Install (npm ci) | ✅ pass | 9.5 s | [01-install.log](01-install.log) |
| 2 | Lint (0 warnings, complexity, a11y) | ✅ pass | 2.6 s | [02-lint.log](02-lint.log) |
| 3 | Test + coverage gate | ❌ fail | 17.1 s | [03-test.log](03-test.log) |
| 4 | Production build | ✅ pass | 0.6 s | [04-build.log](04-build.log) |
| 5 | Bundle size budget (≤ 85 kB gzip) | ✅ pass | 0.1 s | [05-budget.log](05-budget.log) |
| 6 | Dependency audit (fail on high/critical) | ✅ pass | 1.0 s | [06-audit.log](06-audit.log) |
| 7 | Smoke test of built app (headers, routing, caching) | ✅ pass | 0.0 s | [07-smoke.log](07-smoke.log) |
