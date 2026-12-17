# Manual drag-and-drop check (after Vite + @hello-pangea/dnd migration)

jsdom cannot run real drag-and-drop, so it was checked by hand in a browser
(Chromium, `npm run dev`, React StrictMode on), 2026-12-18.

| # | Step | Expected | Result |
|---|---|---|---|
| 1 | Create board "Sprint", columns Todo/Done, tasks "Task A", "Task B" in Todo | Visible | Pass |
| 2 | Keyboard drag: focus Task A, Space, ArrowDown, Space | Todo = B, A | **Pass** (`Todo: Task B,Task A`) |
| 3 | Move Task A into the **empty** Done column (keyboard ArrowRight or mouse) | Done = A | **Fail. Pre-existing defect** |

Finding for step 3 (LEGACY-BUG 6): `Column.css` gives `min-height: 30px` to `.task-list div`,
meaning the cards *inside* the list, not the list itself. An empty column's drop
area is therefore 0 px tall (`getBoundingClientRect().height === 0`), so no card can
ever be dropped into an empty column. The CSS is unchanged since `v0.1.0-legacy`,
so the migration did not introduce this.

## Re-check after the fix (branch `fix/legacy-bugs`), 2026-12-18

Seeded storage with a **legacy v0** payload (no envelope, numeric board id) and reloaded.

| # | Step | Expected | Result |
|---|---|---|---|
| 4 | Reload with v0 data in `localStorage` | Migrated to schema v1, board id `"1700000000000"`, board reopened | **Pass** |
| 5 | Empty column drop zone height | > 0 px | **Pass** (60 px, was 0 px) |
| 6 | Keyboard drag Task A from Todo into the empty Done column | Todo = B, Done = A | **Pass** (`Todo: Task B`, `Done: Task A`) |
