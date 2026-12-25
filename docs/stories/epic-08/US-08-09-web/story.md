---
id: US-08-09-web
epic: EPIC-08
layer: web
title: Finalize a week and see it read-only
risk: normal
depends_on: US-08-09-api
brd_refs: [FR-043, FR-049, BR-029, BR-031, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-03,
    WR-AC-26,
    WR-AC-27,
    WR-AC-28,
    WR-AC-34,
    WR-AC-35,
    WR-AC-36,
    WR-AC-37,
    WR-AC-38,
    WR-AC-50,
    WR-AC-53,
    WR-09,
    WR-10,
    WR-11,
    WR-13,
    WR-14,
    Screen 09,
    Screen 10,
    Screen 11,
    Screen 12,
    D-08-02,
  ]
version: 1
---

# US-08-09-web — Finalize a week and see it read-only

**As** a signed-in user **I want** to confirm and finalize a week **so that** it is closed and I
know what was locked.

- **AC-1** Given a pending week, then Finalize Week is available also without a plan, time or
  answers, and is disabled with a line that says why while an answer is unsaved, being saved, failed
  to save or in conflict. _(WR-AC-26, 36, 37, 38; Screen 09)_
- **AC-2** Given Finalize Week, when it is pressed, then a dialog names the week, lists the
  Contributions, progress updates, plan versions and answers that become read-only and says that a
  finalized week cannot be reopened; it opens with the focus on Cancel, and Esc closes it.
  _(WR-AC-27, 28; Screen 10)_
- **AC-3** Given the dialog, when it is confirmed, then it stays open as Finalizing… until the
  server answers; then the page itself shows Finalized with the focus on its title, and no toast.
  _(WR-AC-50; Screens 10, 11)_
- **AC-4** Given a finalized week, then a banner gives the time of finalization, the review reads as
  it was, the answers are text with "No answer." for a blank one, and there is neither Finalize Week
  nor Reopen. _(WR-AC-34, 35, 53; Screen 12)_

UI: `docs/design/mockups/epic-08-weekly-reflection/10-reflection-finalize.html` — Finalize
Confirmation Dialog, Finalizing…, Finalized read-only, Finalized without a plan and answers;
`02-reflection-week.html` — Ready to Finalize. Corrections: README → EPIC-08 (Finalize Week,
Finalized), Foundations → Dialogs, Actions. Strings: `en` + `uk`.

Notes:

- Builds on the week page (US-08-02-web) and on the save status and the conflict of the answers
  (US-08-06-web, US-08-07-web). The current week has no page here, so it offers no Finalize Week
  (WR-AC-03). That the finalized review reads as it was (AC-4) is the work of US-08-10-api.
- The overview shows the new status after the return. A refused or failed finalization gets its page
  states in US-08-10-web; until then the week stays pending and the dialog reports the failure.
