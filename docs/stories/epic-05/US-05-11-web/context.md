---
artifact_type: context
story: US-05-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-13T20:47:57Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-05-11-web — Context

## Story in one line

Fix the two defects the US-05-10-ops pass found on the **disabled** New progress slider of the
Update Progress dialog (stale after `409 stale_write`, and locked): D-4, the keyboard focus leaves
Reload Current Progress when the pointer is over or presses on the disabled slider; D-5, the 60%
opacity of the whole input lets the fill show through the thumb as a strip. The disabled look is
the open D-05-14; the enabled slider of US-05-09-web (D-05-13) must not change.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 — Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### FR-050 (cross-cutting: an edit form in a dialog)

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051 (cross-cutting: an edit form in a dialog)

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-04

> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.

#### PRG-AC-09

> - **PRG-AC-09:** Invalid, fractional, nonnumeric and out-of-range values show inline errors; slider remains in range.

#### §3.2 — slider

> - A slider (0–100) and numeric input are synchronized for valid values.

#### §3.3 — Concurrent Update Conflict

> - Show the current server percentage and a **Reload Current Progress** action.
> - While stale, **Save Progress** is disabled.

### docs/stories/epic-05/decisions.md

#### D-05-13 — Decision (look, focus, disabled)

> - **Decision:** A. The slider stays the native `<input type="range">`, with its track and thumb
>   drawn from the theme tokens in Chrome, Firefox and Safari; no new dependency. Track: a
>   `--primary` (orange) filled part from 0 to the value, then a light grey `--pressed` rest; the
>   fill is the existing `ProgressBar` (`.progress-bar`) as a decorative layer under a transparent
>   slider track, with no `style={{}}` and no exception to web pattern 9. The filled part and the
>   thumb are 3:1 on the white dialog; the rest is 1.24:1, accepted by the owner. Thumb:
>   a `--primary` circle, the control at least 24 px tall. Focus: the `focus-ring` of web pattern
>   9a on the input, whatever key moved the keyboard focus there (in default Safari on plain Tab
>   as well as Option+Tab). Disabled (stale, locked): 60% opacity and the not-allowed cursor.
>   This decision wins over the mockup's `accent-primary` slider: the spec is written from it.

#### D-05-13 — the owner's waiver of "mockup first"

> The owner updates `docs/design/` (README → EPIC-05 → Update Progress dialog, `progress.js`)
> to this look later, outside the workflow ("close without them, I'll update docs/design
> later").

#### D-05-14 — Question (OPEN)

> - **Question:** D-05-13 Disabled gives the stale and locked slider 60% opacity. The fill is the
>   `ProgressBar` under a transparent slider track, so at 60% the thumb lets the fill show through
>   as a strip (defect D-5 of the US-05-10-ops pass: PR-17, PR-19, PR-24 (5), (6), Chrome, Firefox,
>   Safari). Which disabled look replaces it? Candidates, for the clarification to put to the owner
>   with their trade-offs: (A) the thumb stays fully opaque and the disabled state is carried by
>   other means (muted token colors for thumb and fill, the not-allowed cursor, the dialog's
>   warning); (B) the 60% opacity stays on the track and fill only, the thumb drawn solid over
>   them; (C) another look the owner names. Every option keeps the not-allowed cursor and no
>   keyboard focus (US-05-09-web AC-3) and stays within NFR-005 (state not by color alone) and
>   NFR-007. The answer amends D-05-13's Disabled sentence; a look that departs from the approved
>   mockup is drawn in `docs/design/` by the owner first (design README).

#### D-05-15 — Question (OPEN)

> - **Question:** In default Safari (the "Press Tab to highlight each item" switch off), plain Tab
>   goes from the field to the Note and stops; it reaches neither the slider nor the buttons.
>   Option+Tab reaches every stop with the ring, and the slider has the ring when the dialog opens
>   (US-05-10-ops Re-run item 5). D-05-13 Focus asks for the ring "whatever key moved the keyboard
>   focus there", which is met. Choose: (a) treat it as Safari's own plain-Tab setting and say so
>   in runbook §4 — PR-8 and PR-9 stay proven with Option+Tab and with the switch on; or (b) make
>   the slider and the buttons reachable by plain Tab in default Safari as web work, a new web story
>   by amend.

### docs/design/README.md

#### Precedence — design change after approval

> - A design change after approval is made in the mockup first, then in the story.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-05 — Update Progress dialog

> - **Update Progress dialog.** The form dialog of EPIC-04: the Goal with its Project and the
>   current percentage, New progress as a native range slider (accent color, no new dependency)
>   beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
>   Save Progress.

#### EPIC-05 — Conflict

> - **Conflict.** After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
>   shows a warning with the current percentage and **Reload Current Progress**; the value it
>   opened with is marked Outdated, the slider and the field are disabled and the Note stays
>   editable. After the reload the current and the new value are the server's, the Note is kept
>   and Save Progress waits for another value. A Goal that was completed or archived meanwhile
>   shows one warning, the fields disabled and Close as the only action.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

## Existing code

| What                    | Where                                                                                                                                                                                                                                                                                         | Use                                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dependency contract     | `docs/stories/epic-05/US-05-09-web/spec.md` (APPROVED v4): AC-1 ring, AC-2 look, AC-3 disabled, AC-4 behavior; Tests and Deferred manual checks                                                                                                                                               | read whole; this story amends its AC-3 only                                                                                                      |
| Slider row              | `features/goals/components/goal-details-gate/update-progress-form.tsx:103-125`: `fieldset disabled={isStale \|\| isLocked}`; row `relative`; bar wrapper `pointer-events-none absolute inset-x-0 top-2 in-disabled:opacity-60` with `ProgressBar`; input `range-slider relative block w-full` | the place of both fixes                                                                                                                          |
| `@utility range-slider` | `apps/web/src/styles/utilities.css:28-47`: input `focus-ring h-6 cursor-pointer appearance-none rounded-full bg-transparent disabled:cursor-not-allowed disabled:opacity-60`; thumb blocks `bg-primary` (webkit, moz); tracks `bg-transparent`                                                | the opacity on the input dims the thumb too: D-5's cause                                                                                         |
| Its tests               | `apps/web/src/styles/theme.spec.ts:290-342` (`range-slider utility`), incl. "dims to 60% with the not-allowed cursor and keeps pointer events (AC-3)" asserting `disabled:opacity-60`, `disabled:cursor-not-allowed`, no `pointer-events-none`                                                | a fix that changes these is a spec-stated test change, never a silent edit                                                                       |
| Dialog tests            | `update-progress-dialog.spec.tsx:1093` ("draws the slider with range-slider…"); `update-progress-states.spec.tsx` (disabled controls in stale and locked, focus to slider after reload)                                                                                                       | AC-3 regression                                                                                                                                  |
| Focus moves             | `features/goals/hooks/use-update-progress-form.ts:129-133`: stale → `reloadRef.focus()`, locked → `closeRef.focus()`, reloaded → `sliderRef.focus()`                                                                                                                                          | AC-1 start state                                                                                                                                 |
| Dialog panel            | `components/ui/form-dialog/index.tsx` (`Dialog.Content`, `onPointerDownOutside` only); `@radix-ui/react-dialog` 1.3.3 → its `react-focus-scope` 1.3.3 renders the panel with `tabIndex: -1` (`dist/index.mjs:176`)                                                                            | a press on a non-focusable spot in the panel (a disabled control) can move the focus to the panel: the probable D-4 mechanism, not yet confirmed |
| `ProgressBar`           | `components/ui/progress-bar/index.tsx`; `.progress-bar` in `styles/components.css:171-185` (`bg-pressed`, value `bg-primary`)                                                                                                                                                                 | the fill; `className` places it only (pattern 9)                                                                                                 |
| Disabled field surface  | `styles/field-surface.ts`: `disabled:cursor-not-allowed disabled:opacity-60`, no `pointer-events-none`                                                                                                                                                                                        | the disabled % field sits in the same `fieldset` (see Q4)                                                                                        |
| Buttons                 | `styles/button-variants.ts`: `disabled:pointer-events-none disabled:opacity-60`                                                                                                                                                                                                               | the 9a Disabled row as coded                                                                                                                     |
| Tokens                  | `styles/theme.css`: `--primary`, `--pressed`, `--muted`, `--muted-foreground`, `--input`, `--card`, `--ring`                                                                                                                                                                                  | any muted look uses these; a new state colour is a new token with its pair in `theme.spec.ts` (9a)                                               |

No Next.js API, file convention or config is involved, so no Next.js doc applies. No BFF, request,
string or Zod change is expected.

## Answered by the repository

| #   | Question                                                                     | Answer                                                                                                        | Source                                                             |
| --- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| R1  | Where does the disabled state come from?                                     | The `fieldset disabled` of stale and locked; the bar wrapper dims by `in-disabled:`, the input by `disabled:` | `update-progress-form.tsx:103,111`; US-05-09-web spec → Components |
| R2  | Why does the fill show through the thumb?                                    | `disabled:opacity-60` is on the input, so its `bg-primary` thumb is 60% opaque over the `ProgressBar`         | `utilities.css:30,37,45`; D-05-14                                  |
| R3  | Where is the focus when stale / locked starts?                               | On Reload Current Progress / on Close                                                                         | `use-update-progress-form.ts:129-130`                              |
| R4  | Is the disabled slider kept out of Tab?                                      | Yes, native `disabled` through the `fieldset`; existing tests assert it                                       | `update-progress-states.spec.tsx`                                  |
| R5  | Must the fix keep the not-allowed cursor?                                    | Yes (story AC-1, D-05-13 Disabled, D-05-14 "Every option keeps the not-allowed cursor")                       | quotes above                                                       |
| R6  | New strings?                                                                 | None expected; any new one `en` + `uk` (pattern 10)                                                           | story UI line                                                      |
| R7  | Who runs the real-browser check?                                             | US-05-12-ops, as deferred manual checks of this story's `tests.md`                                            | story Notes; contract → Manual checks                              |
| R8  | Is jsdom able to show focus under a real pointer or the thumb over the fill? | No; tests cover classes, attributes and handlers; the rest is deferred                                        | US-05-09-web spec → Tests; pattern 12                              |

## Questions for the human

### Q1 [design] — blocking

- **Question:** D-05-14 — which disabled look replaces "60% opacity" so no fill shows through the
  thumb: (A) a fully opaque thumb, disabled carried by muted token colours (e.g. a `--input` or
  `--muted-foreground` thumb and a dimmed fill), the cursor and the warning; (B) 60% on the fill
  only, the thumb solid `--primary` over it; (C) another look?
- **Why it matters:** sets story AC-2's look, the `range-slider` disabled classes and their
  tests; it amends D-05-13 Disabled; (B) leaves a disabled thumb in full orange, which reads as
  enabled (NFR-005 state not by colour alone is then carried by the cursor and warning only).
- **Recommended:** (A) with existing tokens only: thumb `--input` (the field border grey), fill
  at 60%, not-allowed cursor; no new token, so no new contrast pair (disabled controls are exempt,
  9a).

### Q2 [design] — blocking

- **Question:** Does the owner again waive README "mockup first" for the chosen look (as D-05-13
  did: "close without them, I'll update docs/design later"), or must `docs/design/` change before
  the spec?
- **Why it matters:** without a waiver the story waits on the owner's mockup edit (D-05-14 says
  "drawn in `docs/design/` by the owner first").
- **Recommended:** the same waiver, recorded in D-05-14's Decision.

### Q3 [a11y] — blocking

- **Question:** How is D-4 fixed while the not-allowed cursor stays? Pattern 9a Disabled says
  "no pointer events", yet US-05-09-web AC-3 kept pointer events on the slider for the cursor, and
  `theme.spec.ts` asserts no `pointer-events-none`. Options: (a) keep pointer events on the
  disabled input and stop the focus move with a `pointerdown` / `mousedown` handler (in the
  form's hook) that calls `preventDefault` while stale or locked; (b) `pointer-events-none` on the
  disabled input, the not-allowed cursor drawn by its row wrapper
  (`has-disabled:cursor-not-allowed`), and the same handler on the row, an ordinary `div`.
- **Why it matters:** whether a pointer event on a **disabled** form control reaches any listener
  is unverified for Chrome, Firefox and Safari (engines have differed); D-4 shows the focus moves
  either way. Under (a) a handler may never run; under (b) the target is the row `div`, which
  always dispatches, but the existing "keeps pointer events (AC-3)" assertion in `theme.spec.ts`
  changes (a spec-stated test change). A jsdom test proves neither; only the deferred manual
  check of US-05-12-ops does.
- **Recommended:** (b): it works however each browser treats a disabled input, keeps the cursor
  and the no-focus rule (R5), and matches 9a "no pointer events" on the control itself; D-05-13 /
  US-05-09-web AC-3's "no `pointer-events-none`" is amended with D-05-14.

### Q4 [scope]

- **Question:** The disabled % field in the same `fieldset` (and any non-focusable text of the
  dialog) likely moves the focus the same way on a press. Fix the whole disabled `fieldset`, or
  only the slider as story AC-1 says?
- **Why it matters:** widening the handler to the `fieldset` is the same code; widening to any
  text in the panel is a `FormDialog` change outside this story.
- **Recommended:** the disabled `fieldset` (slider and field), since both are "disabled controls"
  of the Conflict correction; the rest of the panel stays as it is.

### Q5 [acceptance]

- **Question:** Does D-4 happen on hover alone, or only on a press? Runbook PR-17 says "point at
  the slider without clicking"; the owner's report says the focus "follows the mouse"; story AC-1
  says "moves over … or presses on it".
- **Why it matters:** a press is explained by the `tabIndex=-1` panel; hover alone has no known
  cause in the code and would need a reproduction before a spec can name a fix.
- **Recommended:** keep both in AC-1's deferred manual check; the automated test covers only the handler and the classes.

### Q6 [scope] — not blocking this story

- **Question:** D-05-15 — (a) Safari's own plain-Tab setting, stated in runbook §4, or (b) a new
  web story by amend?
- **Recommended:** (a): Option+Tab and the Tab switch already reach every stop with the ring; the
  outcome goes to US-05-12-ops (runbook §4), not to this story.

## Needs an ADR

None.

## Drift

- README → EPIC-05 → Update Progress dialog ("native range slider (accent color …)") and
  `progress.js:438` (`accent-primary … disabled:opacity-60`) vs D-05-13: the owner's epic decision
  wins and waived the mockup update; `docs/design/` is still unchanged (git status).
- Pattern 9a Disabled ("no pointer events") vs D-05-13 / US-05-09-web AC-3 (pointer events kept
  for the not-allowed cursor): the epic decision governs this slider; see Q3.

## Mockups (web)

- `docs/design/mockups/epic-05-progress/02-update-progress.html` (built by `progress.js`
  `form()`, slider at line 438): states Concurrent update conflict (`conflict`), Reloading
  (`reloading`), Goal no longer updatable (`goal-locked`) draw the disabled slider as
  `accent-primary disabled:cursor-not-allowed disabled:opacity-60`; Default and Changed for AC-3.
  The look comes from D-05-13 as amended by D-05-14, not from the mockup.
