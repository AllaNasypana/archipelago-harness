---
artifact_type: context
story: US-05-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-13T00:19:11Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-05-09-web — Context

## Story in one line

Restyle the one `<input type="range">` of the Update Progress dialog so that it shows the
pattern 9a focus ring in Safari (defect D-2 of the US-05-07-ops pass, PR-8/PR-9) and looks the
same in Chrome, Firefox and Safari, as D-05-13 will decide, with the disabled look of 9a in the
stale and locked states and no change to its behavior (D-05-12).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 — Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-04

> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.

#### PRG-AC-09

> - **PRG-AC-09:** Invalid, fractional, nonnumeric and out-of-range values show inline errors; slider remains in range.

#### §3.2 — slider and field

> - A slider (0–100) and numeric input are synchronized for valid values.

#### §3.2 — invalid typed value

> - For invalid typed values such as `105`, the numeric field shows the invalid input/error while the slider remains within its valid 0–100 range; do not render the slider beyond 100.

#### §6 — design correction

> - Invalid numeric input must not move the slider outside 0–100.

#### §6 — rows 02, 03

> | 02 | Update Progress | Dialog — Default | Current value, slider, numeric field, optional Note |
> | 03 | Update Progress | Validation Error | Inline error; slider stays within 0–100 |

#### §6 — row 08

> | 08 | Update Progress | Concurrent Update Conflict | Stale Save blocked; Reload Current Progress |

### docs/stories/epic-05/decisions.md

#### D-05-12

> - **Decision:** Defect D-2 of the US-05-07-ops pass (PR-8, PR-9: no focus ring on the Update
>   Progress slider in Safari with the Tab switch on and in default Safari; Cancel, Save Progress
>   and X show theirs) and the owner's request for one slider look in Chrome, Firefox and Safari
>   are delivered by one web story, US-05-09-web, then re-run in real browsers by US-05-10-ops
>   (`track: manual`). Defect D-3 of the same pass (Firefox Ctrl+Enter) is not part of it: it is
>   the known F-6 miss, handed to the EPIC-11 accessibility gate by D-03-47.

#### D-05-13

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
>   The owner updates `docs/design/` (README → EPIC-05 → Update Progress dialog, `progress.js`)
>   to this look later, outside the workflow ("close without them, I'll update docs/design
>   later").
>   Amended 2026-12-13 at the owner's rejection of HUMAN_ACCEPTANCE ("слайдера (який показує
>   прогрес) повинен бути помаранчевим"; "помаранчеве заповнення від 0 до поточного значення,
>   далі — світло сіра смуга"): the Track sentences above replace "one uniform `--input` track
>   (3:1 on the white dialog), with no filled part up to the value".

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/design/README.md

#### Light theme

> Mockups for the MVP, grouped by epic: PNG boards (EPIC-01 and, until redrawn, EPIC-04…08) and HTML mockups (EPIC-02 onwards). Light theme, white/gray surfaces with an
> orange accent, Grafana-inspired compact layout.

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Design change after approval

> - A design change after approval is made in the mockup first, then in the story.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### EPIC-05 — Update Progress dialog

> - **Update Progress dialog.** The form dialog of EPIC-04: the Goal with its Project and the
>   current percentage, New progress as a native range slider (accent color, no new dependency)
>   beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
>   Save Progress. The error appears while typing — one message, "Enter a whole number from 0 to
>   100." — and the slider keeps the last valid value.

#### EPIC-05 — Conflict

> - **Conflict.** After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
>   shows a warning with the current percentage and **Reload Current Progress**; the value it
>   opened with is marked Outdated, the slider and the field are disabled and the Note stays
>   editable. After the reload the current and the new value are the server's, the Note is kept
>   and Save Progress waits for another value. A Goal that was completed or archived meanwhile
>   shows one warning, the fields disabled and Close as the only action.

## Existing code

| What                                                                                                                                                                                                                    | Where                                                                                            | Use                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| The slider: native `<input type="range" min=0 max=100 step=1>`, `aria-labelledby` the New progress legend, classes `focus-ring block h-5 w-full cursor-pointer rounded-full accent-primary`; **no `disabled:` classes** | `apps/web/src/features/goals/components/goal-details-gate/update-progress-form.tsx` (line 118)   | the element this story restyles                                                   |
| Mockup slider classes: the same plus `disabled:cursor-not-allowed disabled:opacity-60`                                                                                                                                  | `docs/design/mockups/epic-05-progress/progress.js` line 438                                      | AC-3 starts from this gap                                                         |
| First focus `initialFocus="input[type=range]"` on `FormDialogContent`                                                                                                                                                   | same file, line 62                                                                               | must keep matching (a non-`input` slider would break it)                          |
| Stale and locked disable the slider through `<fieldset disabled={isStale \|\| isLocked}>`                                                                                                                               | same file, line 102; dependency `US-05-03-web/spec.md` → UI states                               | AC-3: a disabled native input already takes no focus                              |
| Slider state: `sliderValue`, `handleSliderChange`, `sliderRef` (focus after Reload)                                                                                                                                     | `features/goals/hooks/use-update-progress-form.ts`                                               | unchanged (AC-4)                                                                  |
| `focus-ring` = `focus-visible:outline-hidden ring-2 ring-ring ring-offset-1` (a box-shadow ring)                                                                                                                        | `apps/web/src/styles/utilities.css` line 10                                                      | the ring AC-1 names; the mechanism to check against Safari's native range drawing |
| `--ring` `#cf6a36`, `--primary` `#c2410c`, `--input` `#868e96` (3:1 on white), `--pressed` `#e5e7eb`, `--card` `#ffffff`                                                                                                | `apps/web/src/styles/theme.css`                                                                  | the tokens of AC-2; a new pair is asserted in `theme.spec.ts` (9a)                |
| `.progress-bar` styles a native control's parts with vendor pseudo-elements (`::-webkit-progress-value`, `::-moz-progress-bar`), track `bg-pressed`, value `bg-primary`                                                 | `apps/web/src/styles/components.css` lines 170–185                                               | precedent for styling native parts by tokens; its track colour is not 3:1 (Q1)    |
| Contrast and token assertions                                                                                                                                                                                           | `apps/web/src/styles/theme.spec.ts`                                                              | add the slider's pairs here (AC-2)                                                |
| The dialog surface `bg-card` (white)                                                                                                                                                                                    | `apps/web/src/components/ui/form-dialog/index.tsx` line 96                                       | the background of AC-2's 3:1                                                      |
| Existing tests of AC-4: type/min/max/step, first focus on the slider, field ↔ slider sync, last valid value kept for invalid text, Tab loop                                                                             | `update-progress-dialog.spec.tsx` (lines 190–265), `use-update-progress-form.spec.tsx` (371–392) | must stay green, unchanged                                                        |
| Stale and locked: `slider()` `toBeDisabled()`                                                                                                                                                                           | `update-progress-states.spec.tsx` lines 236–256, 443                                             | AC-3 behavior already covered                                                     |
| Runbook rows that check the ring and the look in real browsers: PR-8, PR-9, PR-17                                                                                                                                       | `docs/runbooks/keyboard-verification.md`                                                         | re-run by US-05-10-ops (deferred manual checks)                                   |
| Radix packages installed: dialog, dropdown-menu, popover, select, tooltip; no slider                                                                                                                                    | `apps/web/package.json`                                                                          | option B adds a dependency                                                        |

Dependency `US-05-03-web/spec.md` (read it whole): the stale, reloading, reloaded and locked
states, the `fieldset` that disables slider and field, focus on the slider after Reload. No
endpoint, error or vector set is consumed; no BFF change.

## Answered by the repository

| #   | Question                                              | Answer                                                                                                                                                                                                            | Source                                                 |
| --- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| R1  | Which focus ring?                                     | `focus-ring` (2px `--ring`, 1px offset, `outline-hidden` so forced colors still show focus); never `outline-none` without a replacement                                                                           | 9a Focus; story AC-1                                   |
| R2  | Disabled look?                                        | 60% opacity, no pointer events; disabled controls are exempt from contrast; the mockup also has `cursor-not-allowed`                                                                                              | 9a Disabled, Contrast; `progress.js` l. 438            |
| R3  | Does a disabled slider take focus?                    | No: a native input inside a disabled `fieldset` is not focusable; existing tests assert `toBeDisabled()`                                                                                                          | HTML; `update-progress-states.spec.tsx`                |
| R4  | Contrast of the parts?                                | Control borders, icons and focus rings 3:1 in every state (WCAG 1.4.11); new colour = token + pair in `theme.spec.ts`; no hex, `style={{}}`, `!important`, arbitrary colours                                      | 9, 9a                                                  |
| R5  | Where do the styles live?                             | Pattern 9 table, decided at SPECIFICATION: an interactive element's home is `src/components/ui/<name>/`; a one-component style stays in its JSX; the native-part precedent is `.progress-bar` in `components.css` | 9                                                      |
| R6  | Target size?                                          | ≥ 24×24 CSS px (WCAG 2.5.8); today the slider is `h-5` (20 px) tall                                                                                                                                               | 9a Target size                                         |
| R7  | Keyboard keys (arrows ±1, Page Up/Down ±10, Home/End) | Native to `<input type="range">` with `step=1`; not coded, and jsdom does not run them; they stay native while the element stays a native range input (AC-4)                                                      | design README → Update Progress (mockup 02 note); HTML |
| R8  | Enter on the slider                                   | Moves to the field, never saves (`handleFormEnterKeyDown`); unchanged                                                                                                                                             | FR-051; `update-progress-dialog.spec.tsx`              |
| R9  | Strings                                               | None new; the slider's name is the New progress legend (`aria-labelledby`); any new key in `en` and `uk`                                                                                                          | BR-032; pattern 10                                     |
| R10 | Who checks real browsers?                             | US-05-10-ops (`track: manual`) re-runs PR-8, PR-9 and the look; this story leaves them as deferred manual checks in `tests.md`                                                                                    | D-05-12; stage contract → Manual checks                |
| R11 | Mobile                                                | The slider is `w-full`; no fixed width to add; 320 px without horizontal scroll                                                                                                                                   | NFR-006; Foundations → Mobile                          |
| R12 | Firefox Ctrl+Enter (D-3)                              | Out of scope                                                                                                                                                                                                      | D-05-12 (D-03-47)                                      |

## Questions for the human

### Q1 [design] — blocking (D-05-13)

- **Question:** Which one look does the slider get, and by which means? (A) the same native range
  input with its track and thumb drawn from the theme tokens (vendor pseudo-elements, as
  `.progress-bar`); (B) a slider component such as `@radix-ui/react-slider`.
- **Why it matters:** B adds a dependency (root `AGENTS.md` §5), changes the approved line "native
  range slider (accent color, no new dependency)", so the mockup changes first (design README →
  Precedence), and its `span role="slider"` breaks `initialFocus="input[type=range]"`. A keeps the
  native keys (R7) and every existing test.
- **Recommended:** A, with these parts (each a sub-answer the owner may change):
  1. **Track:** `--input` `#868e96`, which reaches 3:1 on the white dialog. Not `--pressed`
     (the `.progress-bar` track), which does not (AC-2).
  2. **Filled part up to the value:** none — one uniform track and the thumb. Firefox has
     `::-moz-range-progress`, but WebKit/Blink have no fill part; drawing one needs a per-value
     CSS variable or inline style, which pattern 9 forbids (`style={{}}`). A fill is possible
     only with an approved exception to pattern 9.
  3. **Thumb:** a `--primary` circle, sized so the control's box is at least 24 px tall (R6).
  4. **Focus:** the `focus-ring` of 9a on the input (R1), unchanged in kind.
  5. **Disabled:** 9a disabled (60% opacity) plus `cursor-not-allowed`, as the mockup (R2).
  6. **Design files:** if the drawn track and thumb differ from the mockup's `accent-primary`
     slider, the owner updates `docs/design/` (README "accent color" line, `progress.js`) before
     SPECIFICATION (story Notes).

### Q2 [a11y] — non-blocking

- **Question:** AC-1 names default Safari with Option+Tab. Pattern 9a says default Safari skips
  only links and buttons on Tab; if plain Tab also reaches the slider there, is the ring
  required on Tab as well as Option+Tab?
- **Why it matters:** the PR-9 Safari-default smoke row and its expected text in US-05-10-ops.
- **Recommended:** yes on both — the ring follows `:focus-visible`, whatever key moved the focus.

## Needs an ADR

None.

## Drift

None. The built slider lacks the mockup's `disabled:` classes (Existing code); the mockup wins
for layout (design README → Precedence), and AC-3 closes the gap.

## Mockups (web)

- `docs/design/mockups/epic-05-progress/02-update-progress.html` (built by `progress.js`
  `form()`, slider at line 438): Default (02), Changed, Validation · out of range (03), Concurrent
  update conflict (08, slider disabled), Goal no longer updatable (slider disabled).
