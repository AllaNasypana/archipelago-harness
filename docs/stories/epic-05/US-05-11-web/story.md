---
id: US-05-11-web
epic: EPIC-05
layer: web
title: Keep the disabled Progress slider still and its thumb solid
risk: normal
depends_on: US-05-09-web
brd_refs: [FR-026, NFR-005, NFR-007]
epic_refs: [PRG-AC-04, D-05-13, D-05-14, D-05-15]
version: 2
---

# US-05-11-web — Keep the disabled Progress slider still and its thumb solid

**As** a signed-in user **I want** the disabled New progress slider of a stale or locked Update
Progress dialog to leave my keyboard focus where it is and to look whole **so that** I can reach
Reload Current Progress or Close without the focus jumping and read the slider as one control.

- **AC-1** Given the stale dialog (after `409 stale_write`) with the keyboard focus on Reload
  Current Progress, or the locked dialog with it on Close, when the pointer presses on the
  disabled slider or the disabled % field, or moves over them, then the focus stays where it was,
  and both controls still take no keyboard focus and show the not-allowed cursor, in Chrome,
  Firefox and Safari. _(NFR-005 keyboard operation; EPIC-05 Conflict; defect D-4 of the
  US-05-10-ops pass, PR-17)_
- **AC-2** Given the stale or the locked dialog, then the disabled slider's thumb is a fully
  opaque `--input` grey circle over a fill dimmed to 60% and hides the fill under it — no strip of
  the fill shows through the thumb — in Chrome, Firefox and Safari. _(NFR-005, NFR-007; D-05-13 Disabled as
  amended by D-05-14; defect D-5 of the US-05-10-ops pass, PR-17, PR-19, PR-24 (5), (6))_
- **AC-3** Given the enabled dialog, then the slider keeps what US-05-09-web delivered: the
  D-05-13 look, the focus ring of web pattern 9a and the keyboard behavior of PRG-AC-04 and
  PRG-AC-09. _(PRG-AC-04, PRG-AC-09; D-05-13)_

UI: `docs/design/mockups/epic-05-progress/02-update-progress.html` — states Concurrent update
conflict, Reloading, Goal no longer updatable (the disabled slider); Default and Changed for
AC-3. Corrections: design README → EPIC-05 → Conflict (slider and field disabled) and Update
Progress dialog, with the look of D-05-13 as amended by D-05-14, which win over the mockup's
`accent-primary` slider. Strings: none new expected; any new one `en` + `uk`.

Notes: feature `goals` (`update-progress-form.tsx` and the slider styles in their home, web
pattern 9). Both defects are the disabled slider of the same two states, so they are one story,
as US-05-09-web joined the ring and the look. D-4 and D-5 are the pass-local defect IDs of
US-05-10-ops `implementation.md` → Re-run item 9, not the runbook's group-D rows. D-05-14 and
D-05-15 were decided at this story's CLARIFICATION. D-05-14: the grey `--input` thumb over a fill
at 60%; "mockup first" is waived and the owner updates `docs/design/` later. D-05-15: default
Safari's plain Tab is Safari's own setting, stated in runbook §4 by US-05-12-ops; no new story. What only a real browser shows (focus under
the pointer, the thumb over the fill) is a deferred manual check run by US-05-12-ops; the
automated tests cover the states and attributes the spec names and AC-3.
