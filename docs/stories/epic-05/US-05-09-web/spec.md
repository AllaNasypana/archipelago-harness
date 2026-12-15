---
artifact_type: specification
story: US-05-09-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-13T00:21:42Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-09-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-12T23:50:44Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-13T00:02:27Z, from: IMPLEMENTATION, key: specification_gap }
  - {
      at: 2026-12-13T00:07:46Z,
      from: HUMAN_INPUT,
      comment: 'owner: orange fill from 0 to the current value, then a light grey track; orchestrator reading of the delegated answers: R1 reverses D-05-13 and story AC-2 "no fill"; R2 = A; R3 = b (native <progress> with .progress-bar under a transparent slider track, no style={{}})',
    }
---

# US-05-09-web — Give the Progress slider one look and a visible focus ring

## Summary

The New progress slider of the Update Progress dialog stops relying on each browser's native
drawing: it stays the native `<input type="range">` with a token-drawn thumb over a transparent
track, and under it a decorative `ProgressBar` shows an orange fill from 0 to the value and a
light grey rest, the same in Chrome, Firefox and Safari. It shows the 9a `focus-ring` in Safari
(defect D-2, D-05-12). Behavior and keys stay as they are.

## Acceptance criteria

- **AC-1** Given the Update Progress dialog, when the slider has the keyboard focus, then it
  shows the 9a `focus-ring` (2px `--ring`, 1px offset) on `:focus-visible`, whatever key moved
  the focus there. Testable part: the slider carries `range-slider`, whose body applies
  `focus-ring` and `appearance-none`, and it no longer carries `accent-primary`. Real browsers
  (Chrome, Firefox, Safari with the Tab switch on, default Safari on Tab and Option+Tab) are a
  deferred manual check. _(story AC-1; NFR-005 visible focus, Browsers; D-05-12, D-05-13 Focus;
  clarification Q2 / C1; defect D-2)_
- **AC-2** Given the dialog, then the slider has one look in the three browsers: a `--primary`
  fill from 0 to the slider's value, then a light grey `--pressed` rest, both 8 px tall; a
  `--primary` circle thumb (20 px) over them; the control box 24 px tall; tokens only, no
  `style={{}}`. Testable part: the slider's own track is transparent (`range-slider` track
  blocks `bg-transparent`, thumb blocks `bg-primary rounded-full`); a decorative `ProgressBar`
  (`.progress-bar`, `aria-hidden`) in the slider's row has the slider's value (40 at open, the
  typed valid value, unchanged for invalid text); `primary` on `card` reaches 3:1 (fill and
  thumb). The same look and the fill ending under the thumb are a deferred manual check.
  _(story AC-2; D-05-13 Track, Thumb; clarification Q3, Q4, Q5; NFR-005, NFR-007)_
- **AC-3** Given the stale or the locked dialog, then the slider (inside the disabled
  `fieldset`) and its fill show 60% opacity, the slider the not-allowed cursor, and it takes no
  keyboard focus. Testable part: `range-slider` applies `disabled:opacity-60` and
  `disabled:cursor-not-allowed` and no `pointer-events-none`; the bar's wrapper carries
  `in-disabled:opacity-60` and sits in the slider's `fieldset`; the existing `toBeDisabled()`
  tests stay green. The look in three browsers is a deferred manual check. _(story AC-3;
  NFR-005; D-05-13 Disabled; clarification Q1, R2, R3; README → EPIC-05 → Conflict;
  US-05-03-web AC-1, AC-3)_
- **AC-4** Given the slider, then its behavior is unchanged: still
  `<input type="range" min=0 max=100 step=1>` named by the New progress legend, the first focus
  of the dialog (`initialFocus="input[type=range]"` matches), synced with the field for valid
  values, kept at the last valid value for invalid text, native keys (arrows ±1, Page Up/Down
  ±10, Home/End 0/100), Enter moves to the field; the bar adds no Tab stop and no name; the
  existing tests (Design → Tests) pass unedited. _(story AC-4; PRG-AC-04, PRG-AC-09; FR-026,
  BR-016, FR-051; §3.2; §6 rows 02, 03, §6 design correction; README → EPIC-05 → Update
  Progress dialog; R7, R8)_

## Out of scope

- A slider component or any new dependency (clarification Q1; D-05-13).
- A fill through a per-value custom property, gradient or `style={{}}`, or any exception to
  web pattern 9 (Q4); the native `accent-primary` (Q4 option c, brings back D-2).
- A `::-moz-range-progress` fill: the `ProgressBar` draws the fill in all three browsers; a
  second fill would draw twice.
- A new grey token for the rest of the track (Q5).
- A hover or pressed look of the thumb: none was decided.
- The mockup's layout of the slider beside the field (`progress.js` `form()`).
- README "Design change after approval … in the mockup first": waived by the owner for this
  look (D-05-13: "close without them, I'll update docs/design later"; C2); the `docs/design/`
  update is the owner's, outside the workflow.
- Defect D-3, Firefox Ctrl+Enter (D-05-12, D-03-47).
- The real-browser pass (ring, look, disabled look, 320 px): US-05-10-ops AC-1 to AC-3
  (D-05-12; R10).
- Met unchanged by US-05-02-web / US-05-03-web / US-05-06-web and their tests: FR-050, FR-051,
  NFR-005 Forms and Dialogs, README Foundations → Dialogs, the stale and locked states (README →
  EPIC-05 → Conflict, §6 row 08), BR-032 (no new string).
- NFR-006 / Foundations → Mobile: slider and bar stay full width of their row, no fixed width;
  re-checked by runbook PR-23 in US-05-10-ops AC-3.

## Design — web

### Route

No change: the local `FormDialog` on `/[locale]/goals/[id]` (US-05-02-web). No Next.js API,
file convention or config is used, so no Next.js doc is cited.

### Components (pattern 08)

| File                                                                   | Change                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `src/styles/utilities.css`                                             | `@utility range-slider` (below): the two track blocks become `bg-transparent` |
| `features/goals/components/goal-details-gate/update-progress-form.tsx` | the slider's row (below)                                                      |

No hook, util, type, request or `components/ui` change. `ProgressBar` (`components/ui/progress-bar`)
is reused as is. `use-update-progress-form.ts` (`sliderValue`, `handleSliderChange`, `sliderRef`)
is unchanged; the bar reads the same `sliderValue`.

The slider's row in the `fieldset`, in DOM order (the later positioned element paints on top):

| Element                | Attributes and classes                                                      |
| ---------------------- | --------------------------------------------------------------------------- |
| row `div`              | `relative`                                                                  |
| bar wrapper `div`      | `pointer-events-none absolute inset-x-0 top-2 in-disabled:opacity-60`       |
| └ `ProgressBar`        | `value={sliderValue}`; `className="block max-w-none"`                       |
| `<input type="range">` | every attribute unchanged; `className="range-slider relative block w-full"` |

- Pattern 9 holds without an exception (D-05-13, Q4): placement and the disabled dim are a
  one-component style in the form's JSX, on the wrapper; the `ProgressBar` `className` only
  places it in the wrapper (`block`, full width of the row: `max-w-none` lifts the `max-w-md`
  of `.progress-bar`, as the dialog row is up to 462 px wide). No `ProgressBar` prop is added.
- `top-2` centres the 8 px bar in the 24 px box (8 + 4 = 12 px, the thumb's centre).
- `in-disabled:opacity-60` compiles to `:where(:disabled) .…` (checked with `tailwindcss` 4.3.5),
  so the disabled `fieldset` dims the bar; `:disabled` never matches a `<progress>` itself. The
  wrapper holds only the bar, so the input is not dimmed twice (it has its own
  `disabled:opacity-60`).
- `pointer-events-none` keeps every pointer event on the input; `relative` on the input stacks
  it above the absolute wrapper.
- Fill end vs thumb: the native thumb centre runs from 10 px to W − 10 px, the fill end from 0 to
  W; the gap is at most 10 px, at 0 and 100, and the fill end always lies under the 20 px thumb.
  No correction is designed.

### Where the styles live (pattern 9, R5)

`@utility range-slider` in `src/styles/utilities.css`: the track and thumb sets are written once
per engine, because one selector list cannot mix `::-webkit-*` and `::-moz-*`; `components.css`
is for non-interactive markup; a `components/ui` primitive would wrap one input used once; it
follows `link`. The fill reuses `.progress-bar` / `ProgressBar` (pattern 9 "A progress value …
decorative `ProgressBar` … no inline width").

`range-slider` content (tokens only; no hex, `style={{}}`, `!important` or arbitrary colour):

| Target                             | Classes                                                                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| the input                          | `focus-ring h-6 cursor-pointer appearance-none rounded-full bg-transparent disabled:cursor-not-allowed disabled:opacity-60` |
| `&::-webkit-slider-runnable-track` | `h-2 rounded-full bg-transparent`                                                                                           |
| `&::-webkit-slider-thumb`          | `-mt-1.5 size-5 appearance-none rounded-full border-0 bg-primary` (centres the 20 px thumb on the 8 px track)               |
| `&::-moz-range-track`              | `h-2 rounded-full bg-transparent`                                                                                           |
| `&::-moz-range-thumb`              | `size-5 rounded-full border-0 bg-primary`                                                                                   |

- The comment line of the utility says the track is transparent over a `ProgressBar`.
- No `::-moz-range-progress` rule (Out of scope).
- No `pointer-events-none` on the disabled input: it would hide the not-allowed cursor of AC-3.
  The pair matches `fieldSurface`. `:disabled` matches a control inside a disabled `fieldset`.
- `rounded-full` on the input shapes the ring (a box-shadow) around the 24 px box; with
  `appearance-none` the ring is the only focus drawing, also in Safari (D-2).
- No `transition`; nothing animates (9a Motion).

### Form

No new field, no Zod rule, no vector set; `register('progress')`, the field and the Note are
unchanged.

### UI states (mockup states; README → EPIC-05)

| State                                      | Slider and fill                                                                                       |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Default (02), Changed                      | fill to the value, light grey rest, thumb at the value; enabled                                       |
| Validation (03)                            | thumb and fill stay at the last valid value (unchanged logic); enabled                                |
| Concurrent update conflict (08), Reloading | `fieldset` disabled: slider and fill at 60%, not-allowed cursor, no focus                             |
| Reloaded                                   | enabled; fill and thumb at the server's value; focus to the slider (US-05-03-web AC-4), ring per AC-1 |
| Goal no longer updatable (locked)          | disabled, as conflict                                                                                 |
| Saving / re-reading                        | as today (the `fieldset` is not disabled; the dialog is busy)                                         |

### Design

- Mockup `epic-05-progress/02-update-progress.html` (`progress.js` `form()`), states above.
- D-05-13 (amended; Q3–Q5) sets the look and wins over the mockup's `accent-primary` slider
  and the README "accent color" line (C2). The mockup's `disabled:cursor-not-allowed` and
  `disabled:opacity-60` are kept.
- Light theme only (NFR-007): `--primary` (fill, thumb), `--pressed` (the `.progress-bar` rest,
  the light grey), `--ring`, `--card` (the dialog surface). No new token or class.

### Contrast (WCAG 1.4.11; 9, 9a; story AC-2)

| Pair                      | Ratio  | Asserted by (`theme.spec.ts`)                   |
| ------------------------- | ------ | ----------------------------------------------- |
| fill `primary` on `card`  | 5.18:1 | existing `primary on card reaches 4.5:1 (AC-1)` |
| thumb `primary` on `card` | 5.18:1 | the same row                                    |
| ring `ring` on `card`     | ≥ 3:1  | existing `ring on card reaches 3:1 (AC-1)`      |

- The light grey rest (`pressed` on `card`, 1.24:1) is the owner's accepted exception (Q5,
  D-05-13, story AC-2): stated, not asserted at 3:1.
- Thumb on fill (1:1) is not relied on: the 20 px thumb extends past the 8 px bar onto `--card`.
- Disabled controls are exempt (9a).

### Strings

None new. The slider keeps its name from the New progress legend (`aria-labelledby`); the bar is
`aria-hidden` and has no name. BR-032 and pattern 10 are untouched.

### BFF and data

None: no route handler, request, api client call or session effect changes.

### Accessibility

- Keyboard: unchanged native range keys; the slider stays the first Tab stop and first focus;
  the `<progress>` is not focusable; disabled → skipped by Tab (stale, locked).
- Focus: `focus-ring` on `:focus-visible` via `range-slider`; `outline-hidden` keeps forced
  colours working. No `tabindex` added (9a Keyboard, Safari note).
- Not colour alone: the value is also the field's text and the 0 % / 100 % labels (unchanged).
- Target size: the box is 24 px tall and full width (WCAG 2.5.8).
- 320 px: `w-full` / `inset-x-0`, no fixed width (NFR-006).

### Tests

Elements are found by role (`slider()`, `getByRole('progressbar', { hidden: true })`, ADR-001
Decision 2); the class assertions below are the only part of the look jsdom can observe, the
look itself is the deferred manual check (pattern 12 Keyboard rules).

Changed (`src/styles/theme.spec.ts`, `range-slider utility` describe; written by TEST_FIRST of
v1, now against this spec):

- "draws the %s as a uniform --input track (AC-2)" → the two track blocks hold `bg-transparent`
  and not `bg-input` (AC-2); its title names a transparent track.
- "has no filled part, no hex colour and no !important (AC-2)" keeps its assertions (no
  `::-moz-range-progress`, no hex, no `!important`); its title no longer claims "no filled
  part" (the fill is the `ProgressBar`).
- The input-body and thumb cases stay as they are (AC-1, AC-2, AC-3).

New, in the dialog spec (`update-progress-dialog.spec.tsx`), the bar found inside the dialog by
`getByRole('progressbar', { hidden: true })`:

- it has class `progress-bar` and `aria-hidden="true"`; its parent carries
  `in-disabled:opacity-60`, and its closest `fieldset` is the slider's (AC-2, AC-3);
- its value is 40 at open, follows a valid typed value and a slider change, and stays at the
  last valid value for invalid text (AC-2, AC-4).

The existing "draws the slider with range-slider, not the browser accent color (AC-1, AC-2)"
stays. No new `theme.spec.ts` contrast row: `primary` on `card` is already asserted.

Existing, unedited (AC-3, AC-4):

- `update-progress-dialog.spec.tsx`: "shows New progress as a 0 to 100 slider and a numeric
  field, both at 40, with the Note and its counter in %s"; "puts the first focus on the
  slider"; "moves the slider for a valid typed value and keeps the last valid value for invalid
  text"; "replaces the text when the slider moves"; "wraps Tab and Shift+Tab around slider,
  field, Note, Cancel, Save Progress and Close"; "moves from the slider to the field and from
  the field to the Note and never saves"; "keeps the slider at the last valid value while the
  text is invalid".
- `use-update-progress-form.spec.tsx`: "keeps the slider at the last valid value while the
  text is invalid"; "clears the error for a valid text, 040 included, and for a slider move".
- `update-progress-states.spec.tsx`: "shows the warning with the re-read percentage, the
  outdated value and disabled controls"; "shows one warning, disabled fields, a read-only Note
  and Close only for %s"; "puts the focus on the slider after the reload".

The native keys do not run in jsdom (R7): they stay native because the element stays a native
range input; the keyboard pass proves them.

### Deferred manual checks (for `tests.md`, run by US-05-10-ops AC-1 to AC-3; D-05-12; NFR-005 Browsers)

| AC      | Browsers                                | Steps                                            | Expected                                                                                                                                                    |
| ------- | --------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1    | Chrome, Firefox, Safari (Tab switch on) | runbook PR-8, PR-9                               | focus on the slider with the 2px `--ring` ring, like Cancel and Save Progress                                                                               |
| AC-1    | default Safari                          | PR-8, PR-9 with plain Tab, then with Option+Tab  | the ring on the slider whenever it has the focus (C1)                                                                                                       |
| AC-2    | Chrome, Firefox, Safari                 | dialog at 40; drag or type 0, 26, 50, 67, 100    | orange fill from the left to the thumb, light grey after it, orange circle thumb centred on the bar; the fill end hidden under the thumb; same in all three |
| AC-3    | Chrome, Firefox, Safari                 | PR-17 to stale; PR-19 steps to locked            | slider and fill at 60% opacity, not-allowed cursor on hover, skipped by Tab                                                                                 |
| AC-4    | Chrome, Firefox, Safari                 | focus the slider; arrows, Page Up/Down, Home/End | ±1, ±10, 0, 100; the field and the fill follow                                                                                                              |
| NFR-006 | Chrome                                  | PR-23                                            | no horizontal scroll at 320 px; the bar spans the slider                                                                                                    |

## Open points

- The working tree holds the earlier IMPLEMENTATION's `range-slider` with `bg-input` tracks and
  its `theme.spec.ts` cases; TEST_FIRST and IMPLEMENTATION move them to this spec (Tests →
  Changed).
- `docs/design/` (README "accent color", `progress.js` `accent-primary`) still shows the old
  slider: the owner's follow-up (C2).
- Promote point at acceptance: whether `range-slider` and the fill-under-slider row get a line in
  pattern 9 (only if another feature will use a range input).
