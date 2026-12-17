# ADR-0001: Incremental reengineering guarded by characterization tests

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
The legacy app has no specification, no Git history and one broken test. Its behaviour, including
its defects, is defined only by the code. Five strategic alternatives were scored
([04 §4.1](../04-modernization-strategy.md#41-strategic-alternatives)). Incremental reengineering
scored highest (4.30 of 5) and was robust under every weighting tested.

## Decision
- Modernize in place, in small releasable increments (one branch → one merge → one tag).
- **Before changing any production code**, write characterization tests through the UI that pin
  the current behaviour, defects included. Defects get tests named `LEGACY-BUG …`.
- A refactoring step is accepted only if the characterization suite passes **unchanged**.
  Intended behaviour changes (bug fixes) flip a `LEGACY-BUG` test in the same commit.

## Consequences
- Positive: every step is provably behaviour-preserving. Bug fixes are explicit and reviewable
  in the history. Work can stop after any increment.
- Positive: writing the tests uncovered defects #1 and #4 (and coverage exposed unreachable code).
- Negative: tests are coupled to the markup (CSS classes, emoji labels), so UI restructuring
  requires helper updates. This was accepted, and the helpers moved to role-based queries in v0.4.0.
- Negative: jsdom cannot drive real drag-and-drop, so DnD is pinned at the `onDragEnd` level
  plus a manual checklist (risk R6).
