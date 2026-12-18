# CI evidence

Each folder is one run of `npm run ci:local` (`scripts/ci-local.mjs`), which executes the same
stages as the `verify` and `security` jobs of `.github/workflows/ci.yml`. Each run contains
`summary.md` plus one log per stage.

| Run | Purpose | Result |
|---|---|---|
| `2026-12-17T22-46-42-f5e8da8/` | First full run on the pipeline branch | ✅ 7/7 stages passed |
| `2026-12-18T10-43-26-91be14f/` | Run on `main` before it was pushed to GitHub | ✅ 7/7 stages passed |
| `negative-test-regression-caught/` | **Negative test.** A one-line regression (`injected-regression.diff`: new tasks prepended instead of appended) was applied without committing | ❌ test stage failed: 15 of 72 tests caught it (7 reducer unit tests, 8 characterization tests); all other stages passed. The change was reverted |

GitHub-hosted runs are listed in [github-actions.md](github-actions.md).
Release runs are stored under `../release/<tag>/ci/`.
The `container` job (Docker build + header smoke test) needs Docker, which is not installed on
the development machine; it runs on GitHub. The local smoke stage checks the same headers against
`scripts/serve-static.mjs`, which reads the same `deploy/security-headers.conf` as nginx.
