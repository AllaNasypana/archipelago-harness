---
artifact_type: clarification
story: US-05-09-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-12-13T00:19:11Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
feedback:
  - { at: 2026-12-13T00:15:44Z, from: SPEC_REVIEW, key: clarification_gap }
---

# US-05-09-web — Clarification

## Questions

### Q1 [design] — The one look of the slider and its means (D-05-13)

- **Status:** answered
- **Question:** Which one look does the slider get, and by which means? (A) the same native range
  input with its track and thumb drawn from the theme tokens (vendor pseudo-elements, as
  `.progress-bar`); (B) a slider component such as `@radix-ui/react-slider`.
- **Why it matters:** B adds a dependency (root `AGENTS.md` §5), changes the approved line "native
  range slider (accent color, no new dependency)", so the mockup changes first, and its
  `span role="slider"` breaks `initialFocus="input[type=range]"`. A keeps the native keys and
  every existing test.
- **Recommended:** A, with: track `--input` (3:1 on white); no filled part (pattern 9 forbids the
  inline style a WebKit fill needs); a `--primary` thumb with the control at least 24 px tall;
  the `focus-ring` of 9a; 9a disabled plus `cursor-not-allowed`; `docs/design/` updated by the
  owner before SPECIFICATION if the look differs from the mockup.
- **Answer:** Means: "A: native input (Recommended)". Filled part from 0 to the value: "No fill
  (Recommended)". Thumb `--primary` with the control at least 24 px tall, the 9a focus ring,
  disabled at 60% opacity with the not-allowed cursor: "Yes, as listed (Recommended)". Design
  files: first "I update them now (Recommended)"; the files were found unchanged in this
  checkout, and the owner then said: "close without them, I'll update docs/design later".
- **Decision:** The native range input stays, drawn from the theme tokens: a uniform `--input`
  track with no fill, a `--primary` circle thumb, the control at least 24 px tall, the 9a
  `focus-ring`, the 9a disabled look plus `cursor-not-allowed`. No new dependency and no
  exception to web pattern 9. D-05-13 wins over the mockup's `accent-primary` slider; the owner
  updates `docs/design/` later, outside the workflow.

### Q2 [a11y] — The ring in default Safari on plain Tab

- **Status:** answered
- **Question:** AC-1 names default Safari with Option+Tab. If plain Tab also reaches the slider
  there, is the ring required on Tab as well as Option+Tab?
- **Why it matters:** the PR-9 Safari-default smoke row and its expected text in US-05-10-ops.
- **Recommended:** yes on both — the ring follows `:focus-visible`, whatever key moved the focus.
- **Answer:** "Yes, on both (Recommended)"
- **Decision:** The ring shows whenever the slider has the keyboard focus, whatever key moved it
  there; in default Safari on plain Tab, if it reaches the slider, as well as Option+Tab.

### Q3 [design] — A filled part of the track (re-entry, spec-review F4)

- **Status:** answered
- **Question:** At HUMAN_ACCEPTANCE the owner asked for the part of the slider that shows the
  progress to be orange. Does the track get a filled part from 0 to the value, reversing "No
  fill" of Q1 and D-05-13?
- **Why it matters:** story AC-2, Q1, Out of scope and D-05-13 all say "no filled part"; the
  spec cannot draw a fill until they change. US-05-10-ops AC-1 checks the D-05-13 look.
- **Recommended:** yes — the owner's own request.
- **Answer:** "слайдера (який показує прогрес) повинен бути помаранчевим" (HUMAN_ACCEPTANCE,
  2026-12-13); "помаранчеве заповнення від 0 до поточного значення, далі — світло сіра смуга"
  (2026-12-13).
- **Decision:** The track has a `--primary` (orange) filled part from 0 to the value and a light
  grey rest after it. This replaces "no filled part" of Q1 and D-05-13.

### Q4 [design] — How the fill is drawn in Chrome and Safari (re-entry, spec-review F4)

- **Status:** answered
- **Question:** Firefox has `::-moz-range-progress`; WebKit/Blink have no fill part. Which means:
  (a) a per-value CSS variable or gradient through `style={{}}` — an exception to web pattern 9,
  which Q1 ruled out; (b) the existing `ProgressBar` (`.progress-bar`: `--primary` value on a
  `--pressed` rest) as a decorative layer under a transparent slider track — no exception, no
  new dependency; (c) back to the native `accent-primary` slider — brings back the uneven look
  and defect D-2?
- **Why it matters:** (a) changes a project pattern; (b) adds a layered structure the spec must
  keep hidden from assistive technology and aligned with the thumb; (c) undoes D-05-12.
- **Recommended:** (b) — keeps "no exception to web pattern 9" of Q1 and the D-05-12 fix, and
  the slider looks like the Progress bar of the Goal page.
- **Answer:** "Смуга прогресу під слайдером (Recommended)"
- **Decision:** The fill is the existing `ProgressBar` (`.progress-bar`) as a decorative layer
  under a transparent slider track. No `style={{}}`, no exception to web pattern 9, no new
  dependency; the input stays the native `<input type="range">`.

### Q5 [a11y] — Contrast of the light grey rest (re-entry, spec-review F4)

- **Status:** answered
- **Question:** The owner asked for a light grey rest. `--pressed` `#e5e7eb` (the `.progress-bar`
  rest) is 1.24:1 on the white dialog; story AC-2 asks for the track at 3:1 (`--input`
  `#868e96`). Is the 1.24:1 rest accepted, or does the rest get another colour?
- **Why it matters:** AC-2 ties the 3:1 to NFR-005 / WCAG 1.4.11; the value stays readable from
  the fill (5.18:1), the thumb, the numeric field and the "Current progress" line.
- **Recommended:** accept `--pressed`, as the Goal page's Progress bar already uses it; the 3:1
  then applies to the fill and the thumb, not to the rest.
- **Answer:** "Світло-сірий --pressed (Recommended)"
- **Decision:** The rest of the track is `--pressed` at 1.24:1 on the white dialog, accepted by
  the owner knowingly. The 3:1 of AC-2 applies to the filled part and the thumb, not to the rest.

## Decisions

- D-05-13 (Q1, Q2; amended by Q3–Q5): the slider's one look and its means — in the epic's
  `decisions.md`. Q3–Q5 replace "no filled part" and the 3:1 `--input` track of Q1.
- C2 (Q1): `docs/design/README.md` (line 533, "accent color") and `progress.js` (line 438,
  `accent-primary`) still show the old slider; the spec follows D-05-13, not those two lines.
- C1 (Q2): AC-1 is not limited to Option+Tab in default Safari; US-05-10-ops expects the ring on
  either key.

## Assumptions

- None.

## Out of scope

- A fill drawn through `style={{}}` or any exception to web pattern 9 (Q4).
- A new grey token for the rest of the track (Q5).
- A slider component or any new dependency (Q1).
- Defect D-3, Firefox Ctrl+Enter (D-05-12, D-03-47).
- The real-browser pass of the ring and the look: deferred manual checks, run by US-05-10-ops.

## Needs an ADR

- None.

## Spec checklist

- The element stays `<input type="range" min=0 max=100 step=1>` named by the New progress legend;
  `initialFocus="input[type=range]"` keeps matching.
- The look of D-05-13 (amended) part by part: the filled part (`--primary`, 0 to the value) and
  the rest (`--pressed`) drawn by a decorative `ProgressBar` under a transparent slider track;
  thumb (`--primary` circle); the control's box at least 24 px tall; the vendor pseudo-elements
  for Chrome and Safari (`::-webkit-slider-*`) and Firefox (`::-moz-range-*`).
- The fill layer: follows the slider's value (the last valid value while the typed one is
  invalid), is hidden from assistive technology, takes no pointer or focus, stays aligned with
  the thumb at 0, 100 and between, and dims with the disabled slider.
- Where the styles live under web pattern 9 (R5), with no hex, `style={{}}`, `!important` or
  arbitrary colour.
- The focus ring: `focus-ring` of 9a on the input, and how it is kept visible once the native
  drawing is replaced (the Safari defect D-2).
- The disabled look: 60% opacity and `cursor-not-allowed` in the stale and locked dialog; no
  keyboard focus (R3).
- Contrast: the fill on `--card` and the thumb on `--card` at 3:1, the thumb on the rest if the
  spec relies on it, asserted in `theme.spec.ts`; the `--pressed` rest (1.24:1) is the owner's
  accepted exception (Q5), stated, not asserted at 3:1.
- Mockups: where the mockup's slider differs from D-05-13 (accent colour, native drawing), D-05-13 wins;
  the spec says so and lists the design-file update as the owner's open follow-up.
- UI states: Default, Changed, Validation, Concurrent update conflict, Goal no longer updatable.
- Behavior unchanged (AC-4): the existing tests stay green and unedited.
- Strings: none new.
- Deferred manual checks for US-05-10-ops: the ring in Safari (Tab switch on; default Safari on
  Tab and Option+Tab), Chrome and Firefox; the same look in the three browsers, with the fill
  ending under the thumb; the disabled look. 320 px without horizontal scroll.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given the Update Progress dialog, when the slider gets the keyboard focus,
  then it shows the focus ring of web pattern 9a (the ring of the other controls) in Chrome,
  Firefox, Safari with "Press Tab to highlight each item on a webpage" on, and default Safari,
  whatever key moved the focus there (Option+Tab, and plain Tab if it reaches the slider).
  _(NFR-005 visible focus; D-05-12, D-05-13, defect D-2)_
- AC-2 changed to: Given the dialog in Chrome, Firefox and Safari, then the slider has the one
  look of D-05-13: a uniform `--input` track with no filled part and a `--primary` circle thumb,
  the control at least 24 px tall, drawn from the theme tokens, with the track and the thumb at
  3:1 against the dialog's background. _(NFR-005, NFR-007; D-05-12, D-05-13)_
- AC-3 changed to: Given the stale or the locked dialog, then the disabled slider has the
  disabled look of web pattern 9a with the not-allowed cursor in the three browsers and takes no
  keyboard focus. _(NFR-005; D-05-13)_
- UI line: "(native range slider, accent color, no new dependency) unless D-05-13 changes it"
  replaced by "(native range slider, no new dependency), with the look as D-05-13 decides (no
  fill, token-drawn track and thumb)".
- Notes: "The look itself is D-05-13 (OPEN), asked at this story's CLARIFICATION; if the owner's
  answer differs from the mockup, the owner updates `docs/design/` first, outside the workflow."
  replaced by "The look is D-05-13 (DECIDED) and wins over the mockup's `accent-primary` slider;
  the owner updates `docs/design/` to it later, outside the workflow."

Re-entry (version 2), edits to story.md v2, applied after confirmation:

- AC-2 changed to: Given the dialog in Chrome, Firefox and Safari, then the slider has the one
  look of D-05-13: a track with a `--primary` filled part from 0 to the slider's value and a
  light grey `--pressed` rest after it, and a `--primary` circle thumb, the control at least
  24 px tall, drawn from the theme tokens, with the filled part and the thumb at 3:1 against the
  dialog's background (the rest of the track is the owner's accepted exception, D-05-13).
  _(NFR-005, NFR-007; D-05-12, D-05-13)_
- UI line: "(no fill, token-drawn track and thumb)" replaced by "(an orange fill up to the
  value, a light grey rest, a token-drawn thumb)".
