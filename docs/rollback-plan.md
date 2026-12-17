# Rollback and recovery plan

## Release units
Every release is an annotated git tag (`v0.1.0-legacy`, `v0.2.0`, ...). The deployable artifact
is the static `dist/` folder produced by `npm run build` (a Docker image is added later in the roadmap).
Rolling back means redeploying the artifact of the previous tag.

## Persistence (localStorage, schema-versioned)

| Situation | What the app does | Data effect |
|---|---|---|
| No saved data | Starts empty | none |
| Saved data with an older schema | Migrates forward step by step (`migrations[n]`) | upgraded in place on next save |
| Corrupt / invalid data | Copies the raw value to `trello.boards.backup.<timestamp>`, starts empty | original preserved under the backup key |
| Data from a **newer** schema (after a rollback) | Starts empty in **read-only** mode and never writes | newer data left untouched |
| Storage unavailable (privacy mode, quota) | Runs in memory only | none |

### Procedures
1. **Roll back the code:** `git checkout <previous-tag> && npm ci && npm run build`, then redeploy `dist/`.
   User data survives. Builds before `v0.3.0` do not read storage at all. Later builds
   will not overwrite data written by a newer schema (see table).
2. **Disable persistence without a code change:** build with `VITE_PERSISTENCE=off npm run build`.
   The app then behaves like the legacy in-memory version and does not touch existing data.
3. **Restore a backup:** in the browser devtools console, run
   `localStorage.setItem('trello.boards', localStorage.getItem('trello.boards.backup.<ts>'))` and reload.
4. **Export before risky upgrades:** `copy(localStorage.getItem('trello.boards'))` in the console.

## Verification after a rollback
- `npm run verify` is green on the tag being deployed.
- Smoke test: create board → column → task, reload, data still present (`>= v0.3.0`).
