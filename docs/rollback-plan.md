# Rollback and recovery plan

## Release units
Every release is an annotated Git tag (`v0.2.0` … `v0.5.0`). Its deployable artifact is
`trello-boards-<tag>.tar.gz` (the static `dist/` folder) with a `.sha256` checksum. From v0.5.0 on,
these are produced by `npm run release:local -- X.Y.Z` (locally) or `.github/workflows/release.yml`
(on GitHub, which also pushes a container image). Older tags can be rebuilt with
`node scripts/build-tag.mjs <tag>`.

**Rolling back means redeploying the artifact of the previous tag.** Assets are content-hashed and
`index.html` is served with `Cache-Control: no-cache`, so clients pick up the change on their next load.

## Persistence (localStorage, schema-versioned)

| Situation | What the app does | Data effect |
|---|---|---|
| No saved data | Starts empty | none |
| Saved data with an older schema | Migrates forward step by step (`migrations[n]`) | upgraded in place on next save |
| Corrupt or invalid data | Copies the raw value to `trello.boards.backup.<timestamp>`, starts empty | original preserved under the backup key |
| Data from a **newer** schema (after a rollback) | Starts empty in **read-only** mode and never writes | newer data left untouched (rehearsed) |
| Storage unavailable (privacy mode, quota) | Runs in memory only | none |

## Procedures

1. **Roll back the code (preferred: previous release).**
   ```bash
   node scripts/deploy-local.mjs v0.4.0      # verifies SHA-256, swaps the site; logs to .cache/deployments.log
   ```
   With the container: redeploy image `ghcr.io/<owner>/<repo>:<previous-tag>`.
   User data survives. Builds from `v0.3.0` on read it. Older builds ignore it without deleting it.
2. **Disable persistence without a code change:** `VITE_PERSISTENCE=off npm run build`
   (container: `docker build --build-arg VITE_PERSISTENCE=off .`). The app then runs in memory
   only and does not touch existing data.
3. **Restore a backup:** in the browser devtools console, run
   `localStorage.setItem('trello.boards', localStorage.getItem('trello.boards.backup.<ts>'))` and reload.
4. **Export before risky upgrades:** `copy(localStorage.getItem('trello.boards'))` in the console.
5. **Never deploy an artifact whose checksum does not match.** `deploy-local.mjs` refuses it automatically.

## Verification after a rollback
- The deployed version is the expected one: `GET /VERSION` (local) or the image tag.
- `GET /healthz` returns `ok`.
- Smoke test in a browser that already holds data: the board list and tasks are visible (`>= v0.3.0`),
  or are absent but still in storage (`< v0.3.0`).

## Rehearsal record
Rehearsed on 2026-12-18 with 5 scenarios: rollback to the previous release, worst-case rollback to
a pre-persistence build, roll-forward, newer-schema protection and a tampered artifact. All passed,
with 6 s to a verified rollback and no data loss. See [evidence/rollback/README.md](evidence/rollback/README.md).
