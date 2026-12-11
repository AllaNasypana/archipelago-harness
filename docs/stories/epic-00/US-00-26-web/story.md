---
id: US-00-26-web
epic: EPIC-00
layer: web
title: Share one paged-list hook between the lists
risk: normal
depends_on: null
brd_refs: [FR-013, FR-017, NFR-005]
epic_refs: [D-04-07, D-04-19, D-03-39, D-03-41, D-03-42, D-03-44, D-03-45, GOAL-AC-45]
version: 2
---

# US-00-26-web — Share one paged-list hook between the lists

**As** a user of the Goals and Projects Lists **I want** them to keep working exactly as today
**so that** the Contributions List can reuse the same Load More behaviour.

- **AC-1** Given the Goals List, then first rows, dimmed rows during a filter change, Empty,
  Loading, Error with Try again and Load More behave as before (D-03-39, D-03-44), now through one
  shared paged-list hook; the one change is that a filter change away from a filter with no Goals
  shows skeleton rows while the new rows load, not nothing (D-04-19).
  _(GOAL-AC-45, D-04-07, D-04-19)_
- **AC-2** Given the Projects List, then the same holds, including a placeholder with no row never
  shown as Empty and Create shown from the list query (D-03-45); this placeholder rule is the
  hook's only rule, not a per-list option (D-04-19). _(FR-013, D-04-07, D-04-19)_
- **AC-3** Given an ended session during a read, then both lists replace the page through
  `/api/session/clear` as today (D-03-41); reads are not retried and not refetched on focus
  (D-03-42). _(D-03-41, D-03-42)_
- **AC-4** Given the last page loads, then the focus moves to the first new row's name link only if
  it was on Load More; otherwise it stays (D-03-44). _(NFR-005)_

UI: no visible change except the Goals skeleton of AC-1 (D-04-19). Strings: none.

Notes: refactor of `features/goals/hooks/use-goal-list.ts` and
`features/projects/hooks/use-project-list.ts` into one hook under `src/hooks/` (used by two
features now, a third with US-04-05-web; apps/web/AGENTS.md "shared code moves … after a second
feature needs it"). Justified size exception: one shared hook and its two callers. The ended
session is recognised by an `isSessionEnded(error)` predicate each wrapper passes; the read-error
classes and query utilities stay. The existing tests of both hooks keep their expectations, except
a Goals case that pins the old placeholder or ended-session outcome, which changes to D-04-19;
none is deleted to pass. Promote at HUMAN_ACCEPTANCE: the hook's line in web pattern 04,
paged-list line.
