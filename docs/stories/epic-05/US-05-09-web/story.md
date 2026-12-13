---
id: US-05-09-web
epic: EPIC-05
layer: web
title: Give the Progress slider one look and a visible focus ring
risk: normal
depends_on: US-05-03-web
brd_refs: [FR-026, NFR-005, NFR-007]
epic_refs: [PRG-AC-04, PRG-AC-09, D-05-12, D-05-13]
version: 3
---

# US-05-09-web — Give the Progress slider one look and a visible focus ring

**As** a signed-in user **I want** the New progress slider to look the same in every browser and
to show where the keyboard focus is **so that** I can set my Goal's progress by keyboard in
Safari as in Chrome and Firefox.

- **AC-1** Given the Update Progress dialog, when the slider gets the keyboard focus, then it
  shows the focus ring of web pattern 9a (the ring of the other controls) in Chrome, Firefox,
  Safari with "Press Tab to highlight each item on a webpage" on, and default Safari, whatever
  key moved the focus there (Option+Tab, and plain Tab if it reaches the slider).
  _(NFR-005 visible focus; D-05-12, D-05-13, defect D-2)_
- **AC-2** Given the dialog in Chrome, Firefox and Safari, then the slider has the one look of
  D-05-13: a track with a `--primary` filled part from 0 to the slider's value and a light grey
  `--pressed` rest after it, and a `--primary` circle thumb, the control at least 24 px tall,
  drawn from the theme tokens, with the filled part and the thumb at 3:1 against the dialog's
  background (the rest of the track is the owner's accepted exception, D-05-13).
  _(NFR-005, NFR-007; D-05-12, D-05-13)_
- **AC-3** Given the stale or the locked dialog, then the disabled slider has the disabled look of
  web pattern 9a with the not-allowed cursor in the three browsers and takes no keyboard focus.
  _(NFR-005; D-05-13)_
- **AC-4** Given the slider, then its behavior is unchanged: it and the numeric field follow each
  other for valid values, an invalid typed value leaves it at the last valid value within 0–100,
  arrows change it by 1, Page Up / Page Down by 10, Home / End go to 0 and 100, and it stays the
  dialog's first focus. _(PRG-AC-04, PRG-AC-09; design README → EPIC-05 → Update Progress
  dialog)_

UI: `docs/design/mockups/epic-05-progress/02-update-progress.html` — states Default, Changed,
Validation, Concurrent update conflict, Goal no longer updatable. Corrections: design README →
EPIC-05 → Update Progress dialog (native range slider, no new dependency), with the look as
D-05-13 decides (an orange fill up to the value, a light grey rest, a token-drawn thumb);
Foundations → Dialogs. Strings: none new expected; any new one `en` + `uk`.

Notes: feature `goals` (`update-progress-form.tsx`); styles in their home (web pattern 9). The
focus ring and the look are one story: both change how the same element is drawn, and drawing
the track and thumb is likely what gives Safari its ring. The look is D-05-13 (DECIDED) and
wins over the mockup's `accent-primary` slider; the owner updates `docs/design/` to it later,
outside the workflow. What only a real browser shows (the ring in
Safari, the same look in three browsers) is a deferred manual check run by US-05-10-ops; the
automated tests cover the classes and states the spec names and AC-4. D-3 (Firefox Ctrl+Enter)
is not here (D-03-47).
