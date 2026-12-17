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
