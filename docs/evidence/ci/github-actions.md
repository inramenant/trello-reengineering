# GitHub-hosted runs, 2026-12-18

Repository: <https://github.com/Inramenant/trello-reengineering> (public). First push of all branches and tags.

| Workflow | Branch or tag | Commit | Result | Run |
|---|---|---|---|---|
| CI | `main` | `91be14f` | ✅ passed | [50279013912](https://github.com/Inramenant/trello-reengineering/actions/runs/50279013912) |
| CI | `feat/delivery-pipeline` | `827d1cd` | ✅ passed | [50279058782](https://github.com/Inramenant/trello-reengineering/actions/runs/50279058782) |
| CI | `docs/report-and-slides` | `7dff373` | ✅ passed | [50279059014](https://github.com/Inramenant/trello-reengineering/actions/runs/50279059014) |
| Release | `v0.5.0` | `8cf0f54` | ❌ failed at the last step | [50279194821](https://github.com/Inramenant/trello-reengineering/actions/runs/50279194821) |

Jobs of the run on `main`:

| Job | Result | Duration |
|---|---|---|
| Lint, test, build (Node 22) | ✅ | 21 s |
| Lint, test, build (Node 24) | ✅ | 25 s |
| Dependency audit | ✅ | 10 s |
| Container image: Docker build, then health, CSP and `nosniff` header checks | ✅ | 15 s |

**Release run.** The quality gate, packaging, release notes and GitHub Release (archive and SHA-256
checksum attached) all succeeded. The last step, "Build and push image", failed, so the image was not
confirmed as published to GitHub's container registry. The cause is still open. The image itself
builds and passes its smoke test in the CI runs above.

Earlier increments were merged before the repository was published. They were checked locally at the
time and have no hosted run of their own.
