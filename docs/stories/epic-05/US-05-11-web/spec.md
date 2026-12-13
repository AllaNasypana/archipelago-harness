---
artifact_type: specification
story: US-05-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-13T20:58:28Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
---

# US-05-11-web — Keep the disabled Progress slider still and its thumb solid

## Summary

In the stale and the locked Update Progress dialog, a press on the disabled New progress slider
or the disabled % field no longer moves the keyboard focus off Reload Current Progress or Close
(defect D-4). The disabled slider draws a solid `--input` grey thumb over the fill dimmed to 60%,
so no strip of the fill shows through the thumb (defect D-5, D-05-14). The enabled slider of
US-05-09-web is unchanged.

## Acceptance criteria

- **AC-1** Given the stale dialog (after `409 stale_write`) with the focus on Reload Current
  Progress, or the locked dialog with it on Close, when the pointer presses on the disabled
  slider or the disabled % field, then the focus stays where it was; both controls stay
  `disabled` (no Tab stop) and show the not-allowed cursor. A pointer moving over them does not
  move the focus either (C2: no hover cause is sought). Testable part: a press on the slider's row
  and on the field's wrapper leaves the focus on Reload / on Close; both wrappers carry
  `in-disabled:cursor-not-allowed`; the slider (`range-slider`) and the field carry
  `disabled:pointer-events-none`; the existing `toBeDisabled()` tests stay green. Real browsers
  (Chrome, Firefox, Safari) are a deferred manual check. _(story AC-1; NFR-005 keyboard operation,
  Dialogs, Browsers; §3.3; README → EPIC-05 → Conflict; C1, C2, C3; defect D-4)_
- **AC-2** Given the stale or the locked dialog, then the slider's thumb is a fully opaque
  `--input` grey circle over the fill dimmed to 60%, and hides the fill under it. Testable part:
  `range-slider` has `&:disabled::-webkit-slider-thumb` and `&:disabled::-moz-range-thumb` blocks
  holding `bg-input`; its input body no longer holds `disabled:opacity-60`; the bar wrapper keeps
  `in-disabled:opacity-60`. The look in three browsers is a deferred manual check. _(story AC-2;
  NFR-005 not by colour alone, NFR-007; D-05-13 Disabled as amended by D-05-14; defect D-5)_
- **AC-3** Given the enabled dialog (open, after a Reload), then the slider keeps US-05-09-web
  AC-1, AC-2 and AC-4: the D-05-13 look (`--primary` thumb, fill, grey rest), the 9a
  `focus-ring`, the native keys and the sync with the field. A press on the enabled slider or
  field is not prevented, so they still take the focus and the slider still drags. Testable part:
  a `mousedown` on the enabled slider and on the enabled field is not default-prevented; a click
  on the field focuses it; the existing tests of Design → Tests → Existing pass unedited. _(story
  AC-3; PRG-AC-04, PRG-AC-09; FR-026; D-05-13; §3.2)_

## Out of scope

- A press on non-focusable text or empty space of the dialog panel (a `FormDialog` matter;
  clarification → Out of scope). The handler sits only on the two controls' wrappers.
- Any cause of D-4 on hover alone (C2): the owner saw it only on a press.
- Default Safari's plain Tab (D-05-15): no web change; runbook §4 by US-05-12-ops.
- README "mockup first" and the README / `progress.js` "accent color" slider: waived by D-05-14
  as by D-05-13; the `docs/design/` update is the owner's, outside the workflow.
- `fieldSurface` (`src/styles/field-surface.ts`) and every other disabled field of the app: they
  keep pointer events and their own not-allowed cursor; only this dialog's % field changes.
- A new token, string, Zod rule, BFF call or Next.js API: none is needed.
- Met unchanged by US-05-02-web, US-05-03-web, US-05-06-web, US-05-09-web and their tests:
  FR-050, FR-051, NFR-005 Forms and Dialogs, README Foundations → Dialogs (focus stays inside,
  page behind inert), FR-026 save and stale behaviour.
- NFR-006 / Foundations → Mobile: the slider row and the field keep their widths (the field's
  `w-full xs:max-w-28` moves to its wrapper, unchanged); no box size changes, so PR-23 is not
  re-run (US-05-12-ops AC-2).

## Design — web

### Route

No change: the local `FormDialog` on `/[locale]/goals/[id]` (US-05-02-web). No Next.js API, file
convention or config is used, so no Next.js doc is cited.

### Components (pattern 08)

| File                                                                   | Change                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `src/styles/utilities.css`                                             | `@utility range-slider`: disabled classes (Where the styles live)             |
| `features/goals/hooks/use-update-progress-form.ts`                     | returns `handleDisabledMouseDown`                                             |
| `features/goals/components/goal-details-gate/update-progress-form.tsx` | the slider's row and a wrapper around the % field take the cursor and handler |

No util, type, request, schema, `components/ui` or `ProgressBar` change.

Hook addition (the form's hook, clarification Spec checklist; a handler with a side effect
lives in a hook, pattern 08):

- `handleDisabledMouseDown(event: MouseEvent<HTMLDivElement>): void` (React `MouseEvent`) —
  calls `event.preventDefault()` only while the `fieldset` is disabled (`isStale || isLocked`, the
  same expression as the `fieldset`'s `disabled`); otherwise does nothing.
- `mousedown`, not `pointerdown`: the focus move is the default action of `mousedown`; cancelling
  `pointerdown` does not stop it.
- The guard is required: when enabled, a press on the slider bubbles to its row, and an
  unconditional `preventDefault` would stop the slider from taking the focus and dragging (AC-3).

The `fieldset` content, changed parts only (DOM order kept):

| Element                  | Attributes and classes                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| slider row `div`         | `className="relative in-disabled:cursor-not-allowed"`, `onMouseDown={handleDisabledMouseDown}`                        |
| └ bar wrapper `div`      | unchanged: `pointer-events-none absolute inset-x-0 top-2 in-disabled:opacity-60`                                      |
| └ `<input type="range">` | unchanged: `className="range-slider relative block w-full"` (its disabled classes come from the utility)              |
| field row `div`          | unchanged (`relative flex items-center gap-2`, padding for the hint)                                                  |
| └ field wrapper `div`    | new: `className="w-full min-w-0 xs:max-w-28 in-disabled:cursor-not-allowed"`, `onMouseDown={handleDisabledMouseDown}` |
| &nbsp;&nbsp;└ `Input`    | every prop unchanged except `className="numeric disabled:pointer-events-none"` (`xs:max-w-28` moves to the wrapper)   |
| └ `%` `span`, hint `p`   | unchanged; the hint stays positioned against the field row                                                            |

- Why a wrapper per control (C1, C3): with `pointer-events-none` on the disabled control, the
  press lands on its wrapper, an ordinary `div`, which every engine dispatches to; whether a
  press on a disabled form control reaches a listener differs between engines (context Q3). The
  wrapper is the control's own box, so the not-allowed cursor shows exactly over the control and
  a press elsewhere in the panel is unchanged.
- The slider row already is the slider's box (24 px, full width; the bar is absolute inside it).
  The field wrapper takes the field's width classes, so the field keeps its size at every width.
- `in-disabled:cursor-not-allowed` compiles to `:where(:disabled) .…` (checked with
  `tailwindcss` 4.3.5): the disabled `fieldset` sets it on both wrappers, as it dims the bar.
- The wrappers are not actions: no role, no click, no key handling; the handler only keeps the
  focus where it is. 9a "never a clickable `div`" does not apply.
- `in-disabled:cursor-not-allowed` appears on two wrappers in this one component: a single
  utility, not a set (pattern 9 is about repeated sets).

### Where the styles live (pattern 9)

`@utility range-slider` in `src/styles/utilities.css` keeps its home (US-05-09-web → Where the
styles live). New content (tokens only; no hex, `style={{}}`, `!important`):

| Target                             | Classes                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| the input                          | `focus-ring h-6 cursor-pointer appearance-none rounded-full bg-transparent disabled:pointer-events-none` |
| `&::-webkit-slider-runnable-track` | unchanged: `h-2 rounded-full bg-transparent`                                                             |
| `&::-webkit-slider-thumb`          | unchanged: `-mt-1.5 size-5 appearance-none rounded-full border-0 bg-primary`                             |
| `&:disabled::-webkit-slider-thumb` | new: `bg-input`                                                                                          |
| `&::-moz-range-track`              | unchanged: `h-2 rounded-full bg-transparent`                                                             |
| `&::-moz-range-thumb`              | unchanged: `size-5 rounded-full border-0 bg-primary`                                                     |
| `&:disabled::-moz-range-thumb`     | new: `bg-input`                                                                                          |

- Removed from the input: `disabled:opacity-60` (it made the thumb 60% opaque: D-5) and
  `disabled:cursor-not-allowed` (dead under `pointer-events-none`; the row draws the cursor).
- `disabled:pointer-events-none` matches 9a Disabled on the control itself and amends
  US-05-09-web AC-3 "no `pointer-events-none`" (C1).
- The nested `&:disabled::…-thumb` blocks compile to `.range-slider:disabled::-webkit-slider-thumb`
  and `.range-slider:disabled::-moz-range-thumb` (checked with `tailwindcss` 4.3.5); they follow
  and outrank the enabled thumb blocks. `:disabled` matches a control inside a disabled `fieldset`.
- The utility's comment line adds: disabled, a grey `--input` thumb with no pointer events; the
  row draws the cursor (D-05-14).
- No `transition` (9a Motion).

### Form

No new field, no Zod rule, no vector set; `register('progress')`, the field's other props and
the Note are unchanged.

### UI states (mockup states; README → EPIC-05)

| State                                      | Slider, fill, field                                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Default (02), Changed, Validation (03)     | unchanged (US-05-09-web): `--primary` thumb over the fill; a press focuses and drags                                                  |
| Concurrent update conflict (08), Reloading | `fieldset` disabled: grey `--input` thumb, fill at 60%, field at 60%; not-allowed cursor over both; a press keeps the focus on Reload |
| Reloaded                                   | enabled; focus to the slider (US-05-03-web AC-4); D-05-13 look                                                                        |
| Goal no longer updatable (locked)          | as conflict; a press keeps the focus on Close                                                                                         |
| Saving / re-reading                        | unchanged (the `fieldset` is not disabled)                                                                                            |

The field's own disabled look is unchanged (`fieldSurface` `disabled:opacity-60`).

### Design

- Mockup `epic-05-progress/02-update-progress.html`, states Concurrent update conflict,
  Reloading, Goal no longer updatable (disabled), Default and Changed (AC-3).
- D-05-13 as amended by D-05-14 sets the disabled look and wins over the mockup's
  `accent-primary disabled:opacity-60` slider; README → EPIC-05 → Conflict (slider and field
  disabled, Note editable) is kept.
- Tokens: `--input` (disabled thumb), `--primary`, `--pressed`, `--ring`, `--card`. No new token
  or class; disabled controls are exempt from contrast (9a), so no new `theme.spec.ts` contrast
  row. State is not by colour alone: the not-allowed cursor, the skipped Tab stop and the
  dialog's warning also carry it (NFR-005).

### Strings

None new; BR-032 and pattern 10 untouched.

### BFF and data

None: no route handler, request, api client call or session effect changes.

### Accessibility

- Keyboard: unchanged; the disabled slider and field stay out of Tab (native `disabled` via the
  `fieldset`); the focus moves of stale → Reload, locked → Close, reloaded → slider are unchanged.
- Pointer: a press on a disabled control no longer pulls the focus to the dialog panel, so a
  keyboard user who also uses the pointer keeps their place (NFR-005 keyboard operation).
- Focus: the 9a `focus-ring` of the enabled slider is unchanged; no `tabindex` added.
- Target size and 320 px: unchanged (Out of scope → NFR-006).

### Tests

Elements are found by role (`slider()`, `field()`, `reloadButton()`, `closeButtons()`; ADR-001
Decision 2); a wrapper is the control's `parentElement`, as the existing bar test reaches the bar
wrapper. The press is `harness.user.pointer({ keys: '[MouseLeft]', target: <wrapper> })`:
user-event 14.6.8 focuses the closest focusable ancestor on an unprevented `mousedown` (the
Radix panel, `tabIndex=-1`), so these tests fail before the fix.

Changed (`src/styles/theme.spec.ts`, `range-slider utility` describe; amends US-05-09-web AC-3):

- "dims to 60% with the not-allowed cursor and keeps pointer events (AC-3)" → retitled to name
  the new rule (no pointer events, no 60% on the input; US-05-11-web AC-1, AC-2): the utility body
  contains `disabled:pointer-events-none` and not `disabled:opacity-60`.

New (`src/styles/theme.spec.ts`, same describe):

- for `:disabled::-webkit-slider-thumb` and `:disabled::-moz-range-thumb`: the block holds
  `bg-input` (AC-2). The existing `block('::-webkit-slider-thumb')` cases do not match these
  blocks and keep asserting `bg-primary`.

New (`update-progress-states.spec.tsx`):

- stale, focus on Reload: a press on `slider().parentElement`, then on `field().parentElement`,
  leaves the focus on Reload; both wrappers have class `in-disabled:cursor-not-allowed`; `field()`
  has class `disabled:pointer-events-none`; `slider()` has `range-slider` (AC-1).
- locked, focus on Close: the same presses leave the focus on Close (AC-1).

New (`update-progress-dialog.spec.tsx`, enabled dialog):

- `fireEvent.mouseDown(slider())` and `fireEvent.mouseDown(field())` return `true` (not
  prevented); a `user.click(field())` focuses the field (AC-3).

Existing, unedited (AC-1, AC-3):

- `update-progress-dialog.spec.tsx`: "draws the slider with range-slider, not the browser accent
  color (AC-1, AC-2)"; "draws a decorative progress bar in the slider fieldset, dimmed with it
  (AC-2, AC-3)"; "shows 40 at open and follows a slider change (AC-2, AC-4)"; "follows a valid
  typed value and keeps the last valid one for invalid text (AC-2, AC-4)"; "puts the first focus
  on the slider"; "wraps Tab and Shift+Tab around slider, field, Note, Cancel, Save Progress and
  Close"; "moves from the slider to the field and from the field to the Note and never saves".
- `update-progress-states.spec.tsx`: "shows the warning with the re-read percentage, the outdated
  value and disabled controls"; "puts the focus on Reload Current Progress"; "shows one warning,
  disabled fields, a read-only Note and Close only for %s"; "puts the focus on the Close action";
  "puts the focus on the slider after the reload".
- `src/styles/theme.spec.ts`: "replaces the native drawing, shows the focus ring and is 24 px tall
  (AC-1, AC-2)"; "draws the %s as a transparent track over the ProgressBar fill (AC-2)"; "draws the
  %s as a --primary circle (AC-2)"; "has no ::-moz-range-progress fill, no hex colour and no
  !important (AC-2)".

### Deferred manual checks (for `tests.md`; run by US-05-12-ops as runbook rows, its AC-1)

They replace US-05-09-web's AC-3 row ("slider and fill at 60% opacity").

| AC   | Browsers                                | Runbook row                              | Steps                                                                                                                         | Expected                                                                                                         |
| ---- | --------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| AC-1 | Chrome, Firefox, Safari (Tab switch on) | PR-17 (stale)                            | focus on Reload; move the pointer over the slider and the % field; press and release on the thumb, on the track, on the field | the focus and its ring stay on Reload after each; not-allowed cursor over slider and field; Tab still skips both |
| AC-1 | Chrome, Firefox, Safari (Tab switch on) | PR-19 (locked)                           | focus on Close; the same moves and presses                                                                                    | the focus and its ring stay on Close; not-allowed cursor over both; Tab still skips both                         |
| AC-2 | Chrome, Firefox, Safari                 | PR-24 (5) during PR-17, (6) during PR-19 | look at the slider at the stale / locked value                                                                                | solid grey thumb, no orange strip through it; fill to the thumb at 60%; grey rest; field at 60%                  |
| AC-3 | Chrome, Firefox, Safari                 | PR-17, after Reload                      | Reload; press and drag the slider; Tab away and back                                                                          | focus on the slider with the ring; orange thumb and fill (D-05-13), dragging moves field and fill                |

## Open points

- Promote point at acceptance: whether "a disabled control takes no pointer events; its wrapper
  draws the not-allowed cursor and cancels `mousedown`" goes to pattern 9a (only if another
  feature needs a disabled control that must not move the focus).
- `docs/design/` still shows the old slider: the owner's follow-up (D-05-13, D-05-14).
