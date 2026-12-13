---
artifact_type: clarification
story: US-05-11-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-13T20:54:30Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
---

# US-05-11-web — Clarification

## Questions

### Q1 [design] — The disabled look of the slider (D-05-14)

- **Status:** answered
- **Question:** Which disabled look replaces "60% opacity" so no fill shows through the thumb:
  (A) a fully opaque thumb, disabled carried by muted token colours, the cursor and the warning;
  (B) 60% on the fill only, the thumb solid `--primary` over it; (C) another look?
- **Why it matters:** Sets AC-2's look, the `range-slider` disabled classes and their tests; it
  amends D-05-13 Disabled. (B) leaves a disabled thumb in full orange, which reads as enabled.
- **Recommended:** (A) with existing tokens only: thumb `--input`, fill at 60%, not-allowed
  cursor; no new token, so no new contrast pair.
- **Answer:** "A: grey solid thumb (Recommended)"
- **Decision:** The disabled thumb is fully opaque `--input` grey, the fill dimmed to 60%, the
  not-allowed cursor stays; no new token. Recorded as D-05-14.

### Q2 [design] — "Mockup first" for the chosen look

- **Status:** answered
- **Question:** Does the owner again waive README "mockup first" for the chosen look, as D-05-13
  did, or must `docs/design/` change before the spec?
- **Why it matters:** Without a waiver the story waits on the owner's mockup edit.
- **Recommended:** The same waiver, recorded in D-05-14's Decision.
- **Answer:** "Waive, update later (Recommended)"
- **Decision:** The spec is written from D-05-14 without waiting for `docs/design/`; the owner
  updates the mockup later, outside the workflow. Recorded in D-05-14.

### Q3 [a11y] — How D-4 is fixed while the not-allowed cursor stays

- **Status:** answered
- **Question:** (a) keep pointer events on the disabled input and stop the focus move with a
  `pointerdown` / `mousedown` handler that calls `preventDefault` while stale or locked; or (b)
  `pointer-events-none` on the disabled input, the not-allowed cursor drawn by its row wrapper,
  and the same handler on the row?
- **Why it matters:** Whether a pointer event on a disabled form control reaches a listener is
  unverified across Chrome, Firefox and Safari; under (b) the existing "keeps pointer events
  (AC-3)" assertion in `theme.spec.ts` changes, a spec-stated test change. Pattern 9a Disabled
  says "no pointer events"; US-05-09-web AC-3 kept them for the cursor.
- **Recommended:** (b): it works however each browser treats a disabled input, keeps the cursor
  and the no-focus rule, and matches 9a on the control itself.
- **Answer:** "b: row takes the pointer (Recommended)"
- **Decision:** The disabled slider gets `pointer-events-none`; its row wrapper draws the
  not-allowed cursor and stops a press from moving the focus. The "keeps pointer events (AC-3)"
  assertion of `theme.spec.ts` changes as a spec-stated test change (amends US-05-09-web AC-3).

### Q5 [acceptance] — Hover alone or a press

- **Status:** answered
- **Question:** Does D-4 happen on hover alone, or only on a press?
- **Why it matters:** A press is explained by the `tabIndex=-1` dialog panel; hover alone has no
  known cause in the code and would need a reproduction before a spec can name a fix.
- **Recommended:** Keep both in AC-1's deferred manual check; the automated test covers only the
  handler and the classes.
- **Answer:** "Only on a press"
- **Decision:** D-4 is a press defect: the fix targets the press. Hover stays in AC-1 only as a
  check that the focus does not move; no hover cause is looked for.

### Q4 [scope] — The disabled % field

- **Status:** answered
- **Question:** Fix the whole disabled `fieldset` (slider and % field), or only the slider as
  AC-1 says?
- **Why it matters:** Widening the handler to the `fieldset` is the same code; widening to any
  text in the panel is a `FormDialog` change outside this story.
- **Recommended:** The disabled `fieldset`; the rest of the panel stays as it is.
- **Answer:** "Slider and % field (Recommended)"
- **Decision:** A press on either disabled control of the stale or locked dialog (the slider, the
  % field) leaves the focus where it is; AC-1 names both. Presses elsewhere in the panel are not
  changed.

### Q6 [scope] — Default Safari's plain Tab (D-05-15)

- **Status:** answered
- **Question:** (a) Safari's own plain-Tab setting, stated in runbook §4, or (b) a new web story
  by amend?
- **Why it matters:** (b) adds a story to the epic; (a) goes to US-05-12-ops.
- **Recommended:** (a): Option+Tab and the Tab switch already reach every stop with the ring.
- **Answer:** "a: Safari's own setting (Recommended)"
- **Decision:** No web work and no new story; runbook §4 states it, by US-05-12-ops. Recorded as
  D-05-15.

## Decisions

- D-05-14 (Q1): the disabled slider has an opaque `--input` grey thumb over a fill at 60%, with
  the not-allowed cursor; recorded in the epic's decisions.md.
- D-05-14 (Q2): "mockup first" is waived for this look; the owner updates `docs/design/` later.

- C1 (Q3): the disabled slider takes no pointer events; the row wrapper carries the not-allowed
  cursor and stops the press from moving the focus; the `theme.spec.ts` assertion is changed by
  the spec.
- C2 (Q5): D-4 happens only on a press; the fix targets the press.
- C3 (Q4): the fix covers the disabled slider and the disabled % field.
- D-05-15 (Q6): default Safari's plain Tab is Safari's own setting; runbook §4 says so
  (US-05-12-ops); recorded in the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- Plain Tab in default Safari (D-05-15): no web change.
- The mockup update in `docs/design/`: the owner's, outside the workflow (D-05-14).
- A press on non-focusable text or empty space of the dialog panel (a `FormDialog` matter).

## Needs an ADR

- None.

## Spec checklist

- The disabled look of D-05-14 in `@utility range-slider`: an opaque `--input` thumb (webkit and
  moz), the 60% on the fill only (the bar wrapper), not on the input; existing tokens only.
- D-4 (C1–C3): `pointer-events-none` on the disabled slider; the not-allowed cursor on its row
  wrapper; how a press on the row and on the disabled % field is kept from moving the focus, and
  where that handler lives (the form's hook); the % field keeps its not-allowed cursor.
- The stale start (focus on Reload Current Progress) and the locked start (focus on Close).
- Every changed assertion named: `theme.spec.ts` "dims to 60% … keeps pointer events (AC-3)" and
  any other test of the disabled classes; this amends US-05-09-web AC-3.
- AC-3 regression: the enabled look, the 9a focus ring, PRG-AC-04 and PRG-AC-09 unchanged.
- Deferred manual checks for US-05-12-ops in Chrome, Firefox and Safari: a press and a hover on
  each disabled control leave the focus; the cursor; no fill through the thumb.
- No new string, token, BFF call or Zod change; say so.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given the stale dialog (after `409 stale_write`) with the keyboard focus on
  Reload Current Progress, or the locked dialog with it on Close, when the pointer presses on the
  disabled slider or the disabled % field, or moves over them, then the focus stays where it was,
  and both controls still take no keyboard focus and show the not-allowed cursor, in Chrome,
  Firefox and Safari.
- AC-2 changed to: Given the stale or the locked dialog, then the disabled slider's thumb is a
  fully opaque `--input` grey circle over a fill dimmed to 60% and hides the fill under it — no
  strip of the fill shows through the thumb — in Chrome, Firefox and Safari. (D-05-14)
- Notes: D-05-14 and D-05-15 are decided (D-05-14: the grey thumb, "mockup first" waived;
  D-05-15: Safari's own setting, runbook §4 by US-05-12-ops, no new story).
