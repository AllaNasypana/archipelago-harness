---
id: US-08-10-web
epic: EPIC-08
layer: web
title: Recover from a refused or failed finalization
risk: normal
depends_on: US-08-09-web
brd_refs: [FR-043, BR-029, BR-032, NFR-003, NFR-005]
epic_refs:
  [
    WR-AC-30,
    WR-AC-31,
    WR-AC-32,
    WR-AC-33,
    WR-AC-44,
    WR-AC-45,
    WR-12,
    WR-16,
    Screen 13,
    Screen 14,
    EPIC-08 §7.3,
  ]
version: 2
---

# US-08-10-web — Recover from a refused or failed finalization

**As** a signed-in user **I want** to know what happened when a week could not be finalized **so
that** I act on what is true and lose nothing.

- **AC-1** Given the week changed since the review, when the finalization is refused, then the
  review is read again, the dialog closes and a banner above the review says that the data changed;
  the focus is on the page title; the week stays pending, and finalizing needs the dialog and a new
  confirmation; the banner stays until that confirmation is sent. _(WR-AC-31, 44, 45; Screen 13;
  D-08-17, D-08-20)_
- **AC-2** Given any other failure on a week that is read as pending, then the dialog closes, a
  banner says that the week is still pending and the answers are saved, the focus is on the page
  title, and the one primary action reads Retry Finalization. _(WR-AC-32, 33; Screen 14; D-08-20)_
- **AC-3** Given Retry Finalization, when it is pressed, then the same request is sent without a
  second dialog, the button is busy and the answers are read-only until the outcome is known:
  success shows the finalized page, changed data the state of AC-1, another failure the banner of
  AC-2 again. An edit of an answer, or a re-read that brings a change, ends the retry: the button is
  Finalize Week with its dialog again. _(WR-AC-30; epic §7.3)_
- **AC-4** Given no clear answer, then the page reads the week's status before it says anything: a
  finalized week is shown as finalized, a pending one offers Retry Finalization; the page never
  repeats the request by itself. _(epic §7.2; ADR-016 §6)_
- **AC-5** Given the status cannot be read (the browser is offline, or the re-read fails), then the
  page does not say that the week is pending: offline, a banner says that the week could not be
  checked and Finalize Week is disabled until the connection returns and the week is read; online,
  the load error with Try again is shown and the outcome banner appears once a read succeeds.
  _(epic §7.2; web pattern 13; D-06-40)_

UI: `docs/design/mockups/epic-08-weekly-reflection/10-reflection-finalize.html` — Concurrent Changes
Conflict, Finalization Server Error. Corrections: README → EPIC-08 (Finalization conflict and server
error), an exception to Foundations → Messages. Strings: `en` + `uk`.

Notes:

- No new endpoint: it handles the refusals of US-08-09-api behind the action of US-08-09-web.
