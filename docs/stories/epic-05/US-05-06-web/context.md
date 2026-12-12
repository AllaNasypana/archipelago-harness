---
artifact_type: context
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:00:16Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-05-06-web — Context

## Story in one line

The Update Progress dialog of US-05-02-web gets its client validation: the percentage error while
typing (slider stays in 0–100), Save Progress `aria-disabled` for an invalid value, the current
value or an invalid Note, a form Zod schema mirroring `progressVectors` (ADR-004, D-05-05), and the
api's `400 validation_failed` field errors under their fields. NestJS stays the authority.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — failure and success

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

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

#### D35 (extends FR-050)

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### D37 (extends FR-051)

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.1 rules 2, 5

> 2. Progress is an **absolute integer percentage**, inclusive range **0–100**.

> 5. Saving the same percentage is disabled and does not create an Event.

#### §2.2 Note row

> | Note | Optional user comment, maximum 500 characters |

#### §3.2 Update Progress Dialog

> - A slider (0–100) and numeric input are synchronized for valid values.
> - Numeric input accepts only whole-number percentages 0–100; invalid, fractional, nonnumeric and out-of-range input produces an inline error.
> - For invalid typed values such as `105`, the numeric field shows the invalid input/error while the slider remains within its valid 0–100 range; do not render the slider beyond 100.
> - Optional Note with a 500-character maximum and visible length feedback.
> - **Save Progress** disabled for invalid or unchanged values.

> - On server error: keep dialog open, preserve entered percentage and Note, show error with retry available.
> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### PRG-AC-02, 04, 05, 08, 09

> - **PRG-AC-02:** Progress accepts only integer values from 0 to 100.

> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.
> - **PRG-AC-05:** Optional Note accepts up to 500 characters.

> - **PRG-AC-08:** Saving an unchanged value is disabled and creates no Event.
> - **PRG-AC-09:** Invalid, fractional, nonnumeric and out-of-range values show inline errors; slider remains in range.

#### PRG-AC-38

> - **PRG-AC-38:** Server errors keep dialog open and preserve Progress and Note inputs.

#### §6 rows 03, 06, 14

> | 03 | Update Progress | Validation Error | Inline error; slider stays within 0–100 |

> | 06 | Update Progress | Same Value — Save Disabled | No Event for unchanged value |

> | 14 | Update Progress | Server Error | Preserve dialog and input; show error |

#### §6 design correction

> - Invalid numeric input must not move the slider outside 0–100.

#### §8 approved constraint

> - NestJS is authoritative for progress validation, authorization, lifecycle restrictions, event timestamps, weekly-finalization checks and concurrency.

#### §9 QA items

> - [ ] 0% and 100% are valid; −1%, 101%, decimals and nonnumbers are invalid.
> - [ ] Slider and numeric input synchronize for valid values.
> - [ ] Invalid typed 105% shows an error without pushing slider beyond 100%.
> - [ ] Note accepts 500 characters; 501 is rejected.
> - [ ] Same-value Save is disabled and creates no Event.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).
>   An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the
>   api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — status and validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 Web: no automatic retry

> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/stories/epic-05/decisions.md

#### D-05-05

> - **Decision:** The Progress Note follows the Contribution Note rules as coded (D-04-22): trimmed
>   at the ends only, inner text and line breaks kept, no NFC, empty after trim = no Note, at most
>   500 UTF-16 units counted after trim, any `\p{Cc}` except tab, LF and CR refused
>   (`control_characters`). Its vectors are a new progress set (percentage + `note`, naming
>   BR-016/BR-017) whose `note` entries equal `contributionVectors.note`.

#### D-05-01 item 5

> 5. Web: the history section (US-05-04-web), the dialog and its save (US-05-02-web), its
>    validation (US-05-06-web), its conflict and refused states (US-05-03-web).

#### D-05-06

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.

### docs/design/README.md

#### EPIC-05 — Update Progress dialog

> - **Update Progress dialog.** The form dialog of EPIC-04: the Goal with its Project and the
>   current percentage, New progress as a native range slider (accent color, no new dependency)
>   beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
>   Save Progress. The error appears while typing — one message, "Enter a whole number from 0 to
>   100." — and the slider keeps the last valid value. Save Progress is disabled (`aria-disabled`)
>   for an invalid value, the current value and a Note over 500 characters; a muted line says so
>   for the current value. A failed save is shown inside the dialog. No success notification (BRD
>   FR-049); Enter and Unsaved Changes follow Foundations → Forms.

#### Foundations — Forms (Enter)

> Enter is left alone on a button and a
> link, and while an input method is composing text; Enter on a closed select opens its list and
> does not submit, in every browser (D-03-37).

## Existing code

Dependency: US-05-02-web (`spec.md` v3, DONE in `d4df4cb`). Its C1 (Save sends what the form
holds, invalid text included) and its Out of scope hand this story: validation messages, Save
disabled, the current-value line, the form Zod schema and the Note mirror.

| What                   | Where                                                                                                                                                                                                  | Use                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Dialog form (UI)       | `features/goals/components/goal-details-gate/update-progress-form.tsx`                                                                                                                                 | change: field error, hint line, `aria-disabled` Save, Note error                                       |
| Form state hook        | `features/goals/hooks/use-update-progress-form.ts` (`sliderValue`, `hasChanges`, `noteLength`, `isNoteOverLimit`, submit lock)                                                                         | change: validity, blocked state, field errors                                                          |
| `parseProgressText`    | `features/goals/utils/parse-progress-text.ts` (`^\d{1,3}$`, ≤ 100; spec iterates `progressVectors.progress`)                                                                                           | reuse as the percent rule                                                                              |
| BFF request schema     | `features/goals/schemas/update-goal-progress-schema.ts` (`note: z.string().nullable()`, no length)                                                                                                     | see Q1                                                                                                 |
| BFF adapter            | `lib/api/update-goal-progress.ts` (`expected` only `401 session_*`, `fields: []`)                                                                                                                      | change for AC-4: `fields: ['progress', 'note']`                                                        |
| Client request         | `features/goals/requests/patch-update-goal-progress.ts` → `UpdateGoalProgressOutcome` (`updated`, `session_ended`, `unexpected`; `types.ts`)                                                           | add a `field_errors` outcome, as `contributions` (`types.ts`: `{ kind: 'field_errors'; fieldErrors }`) |
| BFF route              | `app/api/goals/[id]/progress/route.ts` + `parse-update-goal-progress-body.ts` (own `400 validation_failed`, no `fieldErrors`)                                                                          | unchanged unless Q1                                                                                    |
| Vectors                | `@archipelago/shared/validation-vectors` → `progressVectors` (`progress`: numbers; `note` = `contributionVectors.note`, with `stored`)                                                                 | import only (ADR-004)                                                                                  |
| Note rule              | `lib/utils/form-fields.ts` `boundedTextField(NOTE_MAX)` (trim, `max_length`, `control_characters`, `''` → `null`); `contributions/schemas/contribution-form-schema.ts` uses it in form and BFF schemas | reuse, do not duplicate                                                                                |
| Length                 | `lib/utils/description-length.ts` `NOTE_MAX`, `descriptionLength` (trimmed, UTF-16)                                                                                                                    | reuse                                                                                                  |
| Field primitives       | `components/ui/field`, `input`, `description-field` (`error`, red counter `isOverLimit`), `button` (`keepFocus` + `disabled` → `aria-disabled`)                                                        | reuse                                                                                                  |
| Enter rule             | `lib/utils/form-enter-keydown.ts` (Ctrl/Cmd+Enter → `requestSubmit()`)                                                                                                                                 | unchanged                                                                                              |
| Error copy             | `errors.max_length` ("This value is too long." / exists in `uk`), `errors.control_characters` ("Remove line breaks, tabs and other control characters.")                                               | see Q2                                                                                                 |
| Contribution precedent | `features/contributions/hooks/use-contribution-form.ts` `showFieldErrors` → `form.setError(field, { type: 'server', message: code })`                                                                  | follow for AC-4                                                                                        |

**Existing tests this story makes wrong** (Save no longer sends an unchanged or invalid value):

- `update-progress-dialog.spec.tsx`: "sends an unchanged value and invalid text as the form holds them".
- `use-update-progress-form.spec.tsx`: "sends the Note as typed and the unchanged value as well (C1, C4)"; "sends invalid text as typed, for the BFF to refuse (C1)".
- If Q1 is answered "mirror Contribution": `update-progress-dialog.spec.tsx` "saves a slider move with a Note exactly as typed, spaces and line breaks kept"; `route.spec.ts` "sends an absent note as null and a note as typed, without trimming"; `update-goal-progress-schema.spec.ts` the accept of `'x'.repeat(501)` (and `'  spaced \n'`, `''` as typed).

Api contract (US-05-02-api, `UpdateGoalProgressRequestDto`): `progress` `@IsInt @Min(0) @Max(100)` → codes
`is_int`, `min`, `max`; `note` trimmed to `null`, `control_characters`, `max_length`; `400
validation_failed` + `fieldErrors`; `422 goal_progress_unchanged` with `fieldErrors.progress`.

## Answered by the repository

| #   | Question                            | Answer                                                                                                                                                                                                                                  | Source                                                                    |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| R1  | When is the percent invalid?        | `parseProgressText(text) === null`: empty, `-1`, `7.5`, `abc`, `105`, `1e2`, `' 5'`; `040` is 40, valid                                                                                                                                 | `parse-progress-text.ts`; PRG-AC-02, 09                                   |
| R2  | When does the error show?           | While typing, from the first change (empty included), not on submit: the README correction overrides pattern 10a's "on submit" for this dialog only; it clears as soon as the text is valid or the slider moves                         | README → Update Progress dialog; mockup state Validation · empty          |
| R3  | The one message                     | "Enter a whole number from 0 to 100." / "Введіть ціле число від 0 до 100." for every invalid text                                                                                                                                       | README; `progress.js` `text().invalid`                                    |
| R4  | Current-value line                  | "This is the current progress. Choose another value to save." / "Це поточний прогрес. Оберіть інше значення, щоб зберегти."; muted `hint-line`, shown when the parsed value equals the opening one, and it is Save's `aria-describedby` | `progress.js` `form()`; mockup state 06                                   |
| R5  | "Same" with a Note typed?           | Still disabled: the percentage decides, a Note alone saves nothing                                                                                                                                                                      | PRG-AC-08; mockup 06 note                                                 |
| R6  | "Same" by text or number?           | By number (`Number(value) === current`), as US-05-02-web's `hasChanges`                                                                                                                                                                 | `progress.js` `sync()`; US-05-02-web spec AC-5                            |
| R7  | Note length counted how?            | Trimmed, UTF-16 units (`descriptionLength`); the mockup's raw `note.length` loses to D-05-05                                                                                                                                            | D-05-05; `description-length.ts`                                          |
| R8  | Note over 500 error text            | `errors.max_length` "This value is too long." / "Значення задовге." under the Note plus the red counter, so the state is not shown by color alone                                                                                       | mockup `copy.tooLong`; NFR-005                                            |
| R9  | Does `aria-disabled` stop a submit? | No: `Button keepFocus` drops native `disabled`, so a click, Enter on the button and Ctrl/Cmd+Enter (`requestSubmit`) still reach `onSubmit`; the hook ignores the submit while blocked and sends nothing                                | pattern 9a "its handler ignores the click"; `button/index.tsx`            |
| R10 | Slider on invalid text              | Keeps the last valid value; moving it replaces the text (already built)                                                                                                                                                                 | US-05-02-web AC-2; §6 correction                                          |
| R11 | Api field codes → one message       | A client code for the percent (as `duration_range`) produced by the Zod schema and by the adapter for the api's `400` on `progress` (`is_int`/`min`/`max`); `note` codes pass through (`max_length`, `control_characters`)              | pattern 10a ("Client-only codes … also produced by the adapter"); ADR-008 |
| R12 | After an api `400`                  | Field errors under their fields, values kept, no banner, focus to the first failing field; nothing retried                                                                                                                              | FR-049; PRG-AC-38; pattern 07; ADR-016 §6                                 |
| R13 | Error markup                        | Text under the field via `Field` (`aria-invalid`, `aria-describedby`), no per-field `role="alert"`                                                                                                                                      | pattern 10a; see Q3 for the mockup's `role="alert"`                       |
| R14 | Manual checks                       | None made in the story; browser and keyboard rows deferred to US-05-07-ops                                                                                                                                                              | D-05-06; stage contract → Manual checks                                   |
| R15 | New dependency or token?            | None                                                                                                                                                                                                                                    | README ("no new dependency"); pattern 09                                  |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** D-05-05 says the Progress Note follows the Contribution Note rules, whose web
  mirror (`boundedTextField(NOTE_MAX)`) trims and turns blank into `null` in the form schema
  and in the BFF request schema. US-05-02-web C4 instead sends the Note as typed, untrimmed, and
  its BFF schema has no Note rule. Should this story mirror Contribution in both schemas, or
  only check the Note in the dialog and keep sending it as typed?
- **Why it matters:** It decides the body sent, whether the BFF refuses a 501-character Note
  itself, and which existing tests change (listed under Existing code).
- **Recommended:** Mirror Contribution: `boundedTextField(NOTE_MAX)` in the form schema and in
  `updateGoalProgressRequestSchema` (`z.preprocess(value ?? '', …)`). It gives one Note rule
  checked by `progressVectors.note` with `stored`, and the api trims the same way, so nothing
  stored changes.

### Q2 [states] [copy]

- **Question:** A Note with a control character other than tab, LF or CR (a pasted NUL,
  `\u0085`) is refused by the vectors (`control_characters`). Story AC-2 lists only "over 500".
  Is it shown while typing with Save disabled, like over 500? And which text: the existing
  `errors.control_characters` says "Remove line breaks, tabs and other control characters.",
  which is wrong for a Note that keeps line breaks and tabs.
- **Why it matters:** A Zod schema that refuses the value must show a state. The wording is
  shared with the Contribution Note.
- **Recommended:** Treat it like over 500: error under the Note while typing, Save disabled. Keep
  the existing message, as the Contribution Note does, and log the wording for a copy fix
  outside this story.

### Q3 [a11y]

- **Question:** The mockup gives the percent and Note errors `role="alert"`. Pattern 10a says
  errors are text under the field with no per-field `role="alert"`. Which applies?
- **Why it matters:** An alert that appears and changes while typing is announced on every
  keystroke.
- **Recommended:** Pattern 10a: `aria-invalid` plus `aria-describedby` on the field, no alert.

### Q4 [bff]

- **Question:** The api's `422 goal_progress_unchanged` (with `fieldErrors.progress`) is not in
  this story or US-05-03-web. With Save disabled for the current value it is reachable only by
  tampering. Should it stay the generic banner?
- **Why it matters:** It decides whether the adapter adds `[422, 'goal_progress_unchanged']`.
- **Recommended:** Yes, leave it as `unexpected` (the banner). The BFF's own `400` (no
  `fieldErrors`) stays the banner too.

## Needs an ADR

None.

## Drift

- Mockup `02-update-progress.html` counts the Note raw (`note.length`); D-05-05 counts after trim,
  and D-05-05 wins (R7).
- The mockup's `role="alert"` on the field errors vs pattern 10a (Q3).
- Pattern 10a validates on submit; the design README makes this dialog validate while typing
  (R2). This applies to this dialog only and is not a pattern change.

## Mockups (web)

- `docs/design/mockups/epic-05-progress/02-update-progress.html` — states: Validation · out of
  range (105, slider at 80), · not a whole number, · empty, · note over 500; Same value (06);
  Server error (14); Unsaved changes; Default and Changed for the enabled Save.
- `docs/design/mockups/epic-05-progress/progress.js` — `text()` (copy), `form()` (markup: error
  line, `hint-line`, Save `aria-disabled` + `aria-describedby`), `sync()` (live rules).
