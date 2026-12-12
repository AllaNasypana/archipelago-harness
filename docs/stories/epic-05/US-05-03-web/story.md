---
id: US-05-03-web
epic: EPIC-05
layer: web
title: Show a stale or refused save in Update Progress
risk: normal
depends_on: US-05-03-api
brd_refs: [FR-026, BR-010, BR-011, NFR-003, NFR-005]
epic_refs: [PRG-AC-24, PRG-AC-26, PRG-AC-27, PRG-AC-36, PRG-AC-37, PRG-AC-39]
version: 1
---

# US-05-03-web — Show a stale or refused save in Update Progress

**As** a signed-in user **I want** the dialog to show me when my Goal changed elsewhere **so that**
I never overwrite a newer value by mistake.

- **AC-1** Given the save answers `409 stale_write`, then the web reads the Goal again and the
  dialog shows a warning with the current percentage and **Reload Current Progress**; the value it
  opened with is marked Outdated, the slider and the field are disabled, the Note stays editable,
  and Save Progress is disabled. Nothing is retried. _(PRG-AC-36, 37; PF-06; §3.3; §6 row 08;
  ADR-012)_
- **AC-2** Given **Reload Current Progress**, then the dialog takes the current value and
  `version` from the server, keeps the Note, and Save Progress waits for a value other than the
  current one; a new save uses the new `version`. _(PRG-AC-37; §3.3; §6 row 16)_
- **AC-3** Given the save is refused because the Goal was completed or archived, or its Project
  archived, meanwhile, then the dialog shows one warning, the fields are disabled and Close is the
  only action; after Close, Goal Details shows the Goal's new state with no Update Progress.
  _(PRG-AC-24, 26, 27, 39; mockup state Goal no longer updatable)_
- **AC-4** Given each of these states, then the focus lands on the warning's action (Reload
  Current Progress or Close) and the texts are in `en` and `uk`. _(NFR-005, BR-032)_

UI: `docs/design/mockups/epic-05-progress/02-update-progress.html` — states Concurrent update
conflict, Reloading, Conflict · reloaded, Goal no longer updatable. Corrections: design README →
EPIC-05 → Conflict; EPIC-05 §6 correction "reload current progress before a new Save". Strings:
`en` + `uk`.

Notes: feature `goals`, on the dialog of US-05-02-web. The re-read reuses how `use-stale-edit`
(Edit Goal) and `use-edit-contribution-reload` (US-04-13-web) reload; the BFF has no `GET` of one
Goal today, so how the dialog reads it is settled at SPECIFICATION. `409 stale_write` comes from
US-05-02-api, the lifecycle codes from US-05-03-api; a finalized-week refusal cannot happen through
the UI (C14) and shows the dialog's save error. The focus rule of AC-4 is proposed; CLARIFICATION
confirms it.
