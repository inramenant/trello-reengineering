# Rollback rehearsal (PB-20, success criterion SC12)

**Date:** 2026-12-18 (times below in UTC, 2026-12-17). **Operator:** author, assisted by Claude.
**Result: ✅ PASSED.** Rollback took ≤ 6 s per step and lost no data in any scenario.

## Setup

| Item | Value |
|---|---|
| "Production" | `scripts/serve-static.mjs .cache/site 8090`: same headers, routing and caching as `deploy/nginx.conf` |
| Origin | `http://127.0.0.1:8090`, kept fixed so the browser's localStorage carries over between deploys, as it would for real users |
| Deploy mechanism | `scripts/deploy-local.mjs <tag>`: verify SHA-256 → extract to staging → swap |
| Artifacts | `v0.5.0` from `npm run release:local`; `v0.4.0` and `v0.2.0` rebuilt from their tags with `scripts/build-tag.mjs` |
| Client | Chromium (built-in browser pane), operated through the real UI |

## Scenarios and results

| # | Scenario | Steps | Expected | Observed | Result |
|---|---|---|---|---|---|
| 1 | Normal rollback to the previous release | v0.5.0 with data (board "Rehearsal", 2 columns, 2 tasks, one moved by keyboard DnD) → deploy v0.4.0 → reload | Data visible and unchanged | Board reopened, `Todo: Second task`, `Done: Survive rollback`; stored data 461 bytes, schema v1 | ✅ |
| 2 | Worst-case rollback to a pre-persistence build | deploy v0.2.0 → reload | App starts empty (it cannot read storage), **stored data untouched** | 0 boards shown; storage still holds the board, 461 bytes, schema v1 | ✅ |
| 3 | Roll forward | deploy v0.5.0 → reload | All data back | Identical board and tasks, 461 bytes | ✅ |
| 4 | Rollback after a (simulated) schema upgrade | store a **schema v2** envelope (as a future v0.6 would) → reload v0.5.0 → **add a board through the UI** | v0.5.0 runs read-only and never overwrites v2 data | Board appears on screen; storage byte-identical to the v2 payload; no backup created | ✅ |
| 5 | Tampered artifact | append 1 byte to a copy of the v0.5.0 archive, keep its checksum → deploy | Deploy refused, site unchanged | `checksum mismatch … refusing to deploy`, exit 1; `/VERSION` still `v0.5.0` | ✅ |

Also observed: **no Content-Security-Policy violations** in the browser console while using the
app under the production headers, including drag-and-drop (which injects `<style>` elements).

## Timeline (`timeline.txt`, `deployments.log`)

| Time (UTC) | Event | Since T0 |
|---|---|---|
| 22:51:45 | T0: incident declared; v0.4.0 deployed (73 ms) | 0 s |
| 22:51:51 | T1: rollback to v0.4.0 verified in the browser | 6 s |
| 22:51:51 | v0.2.0 deployed (74 ms) | 6 s |
| 22:51:57 | T2: rollback to v0.2.0 verified | 12 s |
| 22:51:57 | v0.5.0 deployed (73 ms) | 12 s |
| 22:52:03 | T3: roll-forward verified | 18 s |

Target SC12: rollback ≤ 10 min without data loss. Achieved: **6 s** to a verified rollback.
In a real hosting setup, CDN cache invalidation for `index.html` adds time. Assets are
content-hashed and `index.html` is served `no-cache`, so no invalidation is needed for them.

## Findings

- **F1 (limitation, new backlog item PB-27):** in read-only mode (scenario 4) the app accepts
  edits without telling the user that they will not be saved. Data safety holds, but the user
  experience is misleading. Proposed fix: a visible banner when `storageStatus` is
  `newer-version`, `unavailable` or `recovered`.
- **F2:** rolling back to a pre-persistence build (scenario 2) hides data from users until the
  roll-forward. This is acceptable as an emergency measure only. The preferred rollback target
  is always the previous release (scenario 1).
