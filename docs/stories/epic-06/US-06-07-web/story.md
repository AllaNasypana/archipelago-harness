---
id: US-06-07-web
epic: EPIC-06
layer: web
title: Edit a confirmed plan and save a new version
risk: normal
depends_on: US-06-07-api
brd_refs: [FR-030, FR-049, BR-020, BR-022, NFR-003, NFR-005]
epic_refs: [WF-AC-12, WF-AC-14, WF-AC-15, WF-AC-20, EPIC-03 GOAL-AC-31, EPIC-03 GOAL-AC-32, D-03-05]
version: 2
---

# US-06-07-web — Edit a confirmed plan and save a new version

**As** a signed-in user **I want** to change the plan of a current or future week **so that** my
Current Plan follows what I now intend.

- **AC-1** Given Edit Plan, then the plan form opens with the Current version's Goals, values and
  order, and Save Changes stays `aria-disabled` until the plan differs from it and is valid.
  _(WF-AC-15; epic §7 state 09)_
- **AC-2** Given a change of Goals or allocations, when I save, then the confirmed view shows
  Current vN + 1 with the Original unchanged, the focus on the page title and no notification.
  _(WF-AC-12, 14, 20; FR-049)_
- **AC-3** Given only a new order, then Save Changes is enabled with a hint that no version will
  be created; after the save the read view keeps its version badge and time. _(WF-AC-15; BR-020
  D41; README → EPIC-06 → Where the order lives)_
- **AC-4** Given a Goal of the Current version that is now Completed, archived or of an archived
  Project, then it stays in the form with a warning and can be kept or removed; the Select never
  offers it. _(BR-022; GOAL-AC-31, 32; D-03-05)_
- **AC-5** Given `409 stale_write`, also for a new order alone, then one warning with Reload Current
  Plan appears and the form is disabled except Cancel; Reload closes the form and shows the new
  Current version with the focus on the page title; the unsaved numbers are lost; nothing retries.
  _(NFR-003; ADR-012 → Web; README → Conflict)_

UI: `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` — states Edit (unchanged,
changed, retained inactive Goal), Save New Version, Goal later completed, Conflict, Future week
confirmed. Corrections: README → EPIC-06 → Plan form, Where the order lives, Conflict, No success
notification. Strings: `en` + `uk`.

Notes: feature `focus`; the plan form of US-06-02-web. Edit is page state, not in the URL. Cancel
leaves without a question (FR-050) and returns the focus to Edit Plan; the leave guard is
US-06-08-web.
