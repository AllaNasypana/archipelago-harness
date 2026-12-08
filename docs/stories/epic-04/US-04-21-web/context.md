---
artifact_type: context
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T20:10:06Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 53b0c78985bc }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: b9bd3cfd90e2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-21-web — Context

## Story in one line

The Deadline `DatePicker` of Create Goal and Edit Goal gets the api's today as its first day that
can be chosen. An unchanged past Deadline on Edit is kept, and Clear stays. The api's new
`422 goal_deadline_before_today` is shown under the Deadline field in `en`/`uk`, with no toast
(BR-008, GOAL-AC-06, D-04-18). There is no Zod mirror and no vector set.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (profile timezone) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-018

> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### FR-049 — field errors

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-050 — unchanged values

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Deadline

> | Deadline | Optional calendar date; today or later (profile timezone) when set or changed. |

#### §2.5 Deadline

> - Deadline is optional; a new or changed Deadline is not before today (profile timezone). An unchanged Deadline that has since passed stays on edit.

#### GOAL-AC-06

> - **GOAL-AC-06:** Deadline is optional and accepts today and future dates; a date before today is rejected when the Deadline is set or changed, and an unchanged past Deadline is kept on edit.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-20

> - **GOAL-AC-20:** Eligible Active and Completed Goals allow metadata edits to Name, Description, Priority and Deadline.

#### §7 Frontend forms

> - **Frontend forms:** React Hook Form and Zod may mirror server-side constraints; server validation is authoritative.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/epics/EPIC-04_Contributions_Management.md

#### Revision 2026-12-07

> | 2026-12-07: `from` later than `to` is a validation error (§13 question 2); a Contribution has a `version` and a stale edit is `409 stale_write` (§11); every date field is the shared DatePicker | owner (design session), ADR-012, design README → Foundations → Dates |

### docs/stories/epic-04/decisions.md

#### D-04-18

> - **Decision:** A Goal Deadline that is set (Create Goal) or changed (Update Goal) is today or
>   later; a date before today is refused. An unchanged Deadline that has since passed stays on
>   edit, and clearing it is always allowed. Overdue (FR-021) is unchanged. The server refuses it
>   in US-04-21-api; the Deadline DatePicker of Create and Edit Goal starts at today and the form
>   shows the api's error in US-04-21-web (`depends_on: US-04-21-api`). The owner scoped the web
>   side to the picker's first day and the api's error, so there is no Zod mirror and no vector set
>   (ADR-004); a Zod mirror later takes a backlog amend. "Today" is read as the
>   api's today (US-04-02-api), the same today Overdue uses (D-04-14 reading; placement by
>   backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL). Supersedes "past, today and future
>   are all valid" of D-03-16 (its format rule and `deadlineVectors` stay) and "no limits for
>   Deadline" of US-00-25-web AC-3.

#### D-04-16

> - **Decision:** The shared `DatePicker` marks today and opens an empty date on today's month only
>   from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and
>   the limit of "not in the future") and the current week are the date and the week in the
>   timezone of the current week, as ADR-014 and the delivered US-03-11-api already do.

### docs/stories/epic-03/decisions.md

#### D-03-50

> The Deadline of Create Goal and Edit Goal is reworked to it by a `US-00` web story at
> the start of EPIC-04, before the Contributions forms and filters, which use the same
> component: the date is chosen in the calendar and not typed, the caption has a month and a
> year Select, and Clear removes the optional date.

#### D-03-16 — format (kept)

> Anything
> else (`2026-02-30`, `2026-1-1`, a time part, `""`, `0000-01-01`) is `400 validation_failed` on
> `deadline`. The rule has a shared vector set `deadlineVectors` (ADR-004): US-03-01-api writes
> it, the web stories import it.

### docs/stories/epic-02/decisions.md

#### D-02-22

> - **Decision:** A toast is shown only when an action fails (form-level, server or unexpected
>   error); field errors stay under their fields.

### docs/design/README.md

#### Foundations → Dates — calendar marks

> The week starts on Monday in both languages
> (BRD BR-018); today has a ring, the chosen day is filled, a day outside the allowed range is
> dimmed.

#### Foundations → Dates — keyboard

> Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
> on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
> Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.

#### Foundations → Dates — options

> Options of the one component: the first and last day that can be chosen ("today" is the
> date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date; a
> month and a year Select in the caption for a date that may be far away (Deadline).

#### Foundations → Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-03 → Create and Edit — errors

> Errors appear on submit and the button is not disabled.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

## Existing code

The dependency is `docs/stories/epic-04/US-04-21-api/spec.md` (APPROVED, delivered in 53b0c78).
Later stages read it whole. This story uses: Create `POST /api/v1/goals` and Update
`PATCH /api/v1/goals/:id` → `422 goal_deadline_before_today` with
`fieldErrors.deadline: ['goal_deadline_before_today']` (its AC-1, AC-3, AC-5), and the order
`stale_write` before the refusal (its AC-4). The code and the 422 are already in the regenerated
client (`packages/api-client/src/generated/types.gen.ts`, `CreateGoalErrors`/`UpdateGoalErrors`
`422`). `deadlineVectors` values are unchanged (only comments reworded). There is no new vector set.

| What                                                                                                                                                     | Where                                                                                                                    | Use / gap                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DatePicker` (`today`, `min`, `max`, `clearable`, `yearSpan`)                                                                                            | `apps/web/src/components/ui/date-picker.tsx`                                                                             | Shared primitive (US-00-25-web); `min` exists. **Change likely, see Q1**                                                                                                                           |
| `useDatePicker`: on open `month = anchor = value \|\| today` (not clamped); focus on open → `[data-day="${anchor}"] button`                              | `apps/web/src/hooks/use-date-picker.ts`                                                                                  | With `value < min` the caption's month and the grid disagree, and focus finds no enabled day (Q1)                                                                                                  |
| `DatePickerCalendar` → `DayPicker` `startMonth={lowest}`, `disabled before lowest`, `selected=value`                                                     | `apps/web/src/components/ui/date-picker-calendar.tsx`                                                                    | react-day-picker 10.0.2 clamps the shown month to `startMonth` (`node_modules/react-day-picker/dist/esm/helpers/getInitialMonth.js`), so with `min=today` a past stored day's month is never shown |
| `DatePickerCaption`: Previous disabled at `lowest` month; year list `yearRange(anchorYear, yearSpan)`; `clampMonth`                                      | `apps/web/src/components/ui/date-picker-caption.tsx`, `lib/utils/calendar-date.ts`                                       | Navigation stops at `min`'s month                                                                                                                                                                  |
| `GoalFields` Deadline: `DatePicker today clearable`, **no `min`**                                                                                        | `apps/web/src/features/goals/components/goal-fields.tsx`                                                                 | Add `min={today}` (AC-1), shared by Create and Edit                                                                                                                                                |
| `requireToday(locale)` → api `GET /weeks/today` via `getToday()`                                                                                         | `features/goals/utils/require-today.ts`, `lib/api/get-today.ts`; gates `create-goal-gate.tsx`, `edit-goal-gate.tsx`      | `today` already reaches both forms (D-04-16); a failed read shows the load error                                                                                                                   |
| `apiFailure(response, { expected, fields })` keeps `fieldErrors` only for `400 validation_failed`; other pairs → `{ code }` only; unknown → `unexpected` | `apps/web/src/lib/api/errors.ts`                                                                                         | A 422 is dropped as `unexpected` today                                                                                                                                                             |
| `createGoal`, `updateGoal` adapters: `expected` has no 422; `goal_name_taken` gets `fieldErrors: { name: [...] }` added                                  | `apps/web/src/lib/api/create-goal.ts`, `update-goal.ts`                                                                  | Add `[422, 'goal_deadline_before_today']` and attach `fieldErrors: { deadline: [code] }` (pattern 07: "A BFF code that a form must tell apart … is produced by the adapter")                       |
| `toCreateGoalOutcome`, `toUpdateGoalOutcome`: `validation_failed`/`goal_name_taken` → `field_errors`; others → `unexpected` (toast)                      | `features/goals/utils/to-create-goal-outcome.ts`, `to-update-goal-outcome.ts`                                            | The new code joins the `field_errors` case, otherwise AC-4 becomes a toast                                                                                                                         |
| Hooks set server field errors in `CREATE_GOAL_FIELDS` order with `shouldFocus: index === 0`; `handleDeadlineChange` clears the Deadline error            | `features/goals/hooks/use-create-goal-form.ts`, `use-edit-goal-form.ts`, `constants.ts`                                  | Reuse as is                                                                                                                                                                                        |
| Edit dirty check `(deadline ?? '') !== (goal.deadline ?? '')`                                                                                            | `features/goals/hooks/use-edit-goal-form.ts:78`                                                                          | AC-2 "not unsaved" holds when untouched                                                                                                                                                            |
| `messages.errors.<code>` lookup (`errorText`); no `goal_deadline_before_today` key                                                                       | `features/i18n/messages/en.json`, `uk.json` (`errors`)                                                                   | Add the key in both; the parity spec checks it (copy: Q2)                                                                                                                                          |
| Popover `max-w-[var(--radix-popper-available-width)]`, `collisionPadding={8}`; trigger `sm:max-w-56`                                                     | `date-picker.tsx`, `goal-fields.tsx`                                                                                     | AC-5 at 320 px is the delivered layout                                                                                                                                                             |
| Test that picks a past day (Nov 12 with `today="2026-11-28"`) under US-00-25-web AC-3 "no limits"                                                        | `features/goals/components/goal-fields.spec.tsx:199`                                                                     | Superseded by D-04-18: move it to a day ≥ today. This is not hiding a defect                                                                                                                       |
| `deadlineVectors` iterated by web specs (format only)                                                                                                    | `create-goal-schema.spec.ts`, `update-goal-schema.spec.ts`, `is-calendar-date.spec.ts`, `parse-create-goal-body.spec.ts` | Unchanged; no Zod rule for the day (D-04-18)                                                                                                                                                       |

## Answered by the repository

| #   | Question                                           | Answer                                                                                                  | Source                                             |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| R1  | Is there a client-side check of "before today"?    | No. Only the picker's first day and the api's error; no Zod mirror, no vector set                       | D-04-18                                            |
| R2  | Where does "today" come from?                      | The api's today read on the server (`requireToday`), never the browser                                  | D-04-16, ADR-014 Web, ADR-020                      |
| R3  | Which status and shape is the refusal?             | `422 goal_deadline_before_today`, `fieldErrors.deadline`                                                | US-04-21-api spec, ADR-008                         |
| R4  | Where does the focus go on the refusal?            | To Deadline, the first (only) failing field, through the existing `setError(..., { shouldFocus })` loop | `use-create-goal-form.ts`, `use-edit-goal-form.ts` |
| R5  | Is Edit "unsaved" with an untouched past Deadline? | No: the dirty check compares with the stored value                                                      | `use-edit-goal-form.ts:78`, FR-050                 |
| R6  | Stale version plus past Deadline on Edit?          | `stale_write` wins (api AC-4): the existing banner flow, not the field error                            | US-04-21-api spec AC-4, pattern 07                 |
| R7  | Is Clear kept?                                     | Yes, `clearable` stays in Create and Edit; clearing is always allowed                                   | D-04-18, D-03-50                                   |
| R8  | Does the calendar fit at 320 px?                   | Yes, the delivered popover is bounded by the available width                                            | `date-picker.tsx`, NFR-006                         |
| R9  | Toast or field error?                              | A field error under Deadline, no toast                                                                  | FR-049, D-02-22, pattern 07                        |

## Questions for the human

### Q1 [states] — blocking

- **Question:** On Edit Goal with a stored Deadline before today and `min=today`, what does the
  open calendar show, and where is the focus? AC-2 says "the stored day stays visible as chosen
  in the calendar". In the delivered primitive (see Existing code), react-day-picker clamps the
  grid to today's month while the caption shows the stored month. The open-focus target is
  missing or disabled. Some change to `use-date-picker.ts` and `date-picker*` is therefore needed
  in every variant.
- **Why it matters:** This widens the story from `features/goals` into the shared
  `components/ui/date-picker*` and `hooks/use-date-picker.ts`, whose specs change. The
  Contributions filters and dialogs use the same primitive. The story note "no change to the
  primitive is expected" does not hold.
- **Options:**
  - **A:** Open on the stored day's month. The past day is filled and dimmed, Previous goes no
    further back, and the focus goes to the first day that can be chosen (today, possibly in a
    later month) or to Next month.
  - **B:** Open on today's month with the focus on today. Previous and the month/year Selects can
    go back as far as the stored day's month, where the stored day shows filled and dimmed.
    Nothing earlier.
  - **C:** Open on today's month with the focus on today. The navigation stops at today's month,
    so the stored past day shows only in the field text. AC-2's last clause becomes "the field
    shows the stored date". This needs the smallest primitive fix: clamp the month on open, and
    fall back to the first day that can be chosen for focus.
- **Recommended:** B. It keeps AC-2 as written and keeps the focus on an enabled day (NFR-005).
  The general rule is "a chosen value outside [min, max] stays reachable and shown, never
  choosable", which does not change the Contributions pickers, whose values are always in range.

### Q2 [copy] — blocking

- **Question:** What is the `en`/`uk` text of `errors.goal_deadline_before_today` under Deadline?
  No source gives it.
- **Why it matters:** The message keys and the strings spec. AC-4 checks it in both languages.
- **Recommended:** `en` "The deadline can't be earlier than today." / `uk` "Дедлайн не може
  бути раніше за сьогодні." This is the tone of "Future dates are not allowed" (EPIC-04 §4) and
  "From can't be later than To." (D-04-02).

### Q3 [states] — non-blocking

- **Question:** After the refusal, does the page re-read today so that the calendar's first day
  moves? Example: the form was opened before midnight and submitted after it.
- **Why it matters:** Without a re-read, the calendar still offers the day the api just refused.
  A `router.refresh()` re-reads the gate. It must keep the entered values; the Edit form is keyed
  by `version`, which does not change.
- **Recommended:** No re-read. The error under the field says why, and the next page load moves
  the first day. This stays inside the owner's scope (D-04-18: first day plus api error).

## Needs an ADR

None.

## Drift

- `BR-008`, EPIC-03 §2.1 and §2.5 say "today (profile timezone)". D-04-18 reads it as the api's
  today (timezone of the current week, D-04-14), and the delivered api uses that. The two differ
  only between a timezone change and the end of that week. The web takes whatever today the api
  gives, so the story is not affected. The BRD wording stays the higher source, and D-04-18
  records the reading as "to be confirmed at HUMAN_BACKLOG_APPROVAL".
- `GOAL-AC-11` ("Frontend validation and backend validation enforce the same field constraints")
  vs D-04-18 (no Zod mirror). The owner scoped the web side to the picker's first day, and
  GOAL-AC-11 itself keeps the server authoritative. Recorded, not a question.
- Mockup `docs/design/mockups/epic-03-goals/06-create-goal.html`, state Deadline calendar, note
  "any day can be chosen, a past one too (no rule limits a Deadline)" is superseded by BR-008 /
  D-04-18, as the story says. Likewise US-00-25-web AC-3 "no limits for Deadline".
- Story Notes "no change to the primitive is expected" do not hold (Q1). Expect
  `components/ui/date-picker*.tsx`, `hooks/use-date-picker.ts` and their specs in the plan.

## Mockups (web)

- `docs/design/mockups/foundations/index.html` → Date picker: today's ring, the chosen day
  filled, dimmed days outside the range, Clear.
- `docs/design/mockups/epic-03-goals/06-create-goal.html` → state Deadline calendar: the field,
  the open panel with the month and year Selects, Clear. It draws no earliest day (superseded).
- `docs/design/mockups/epic-03-goals/13-edit-goal.html` → Default, Validation: the Deadline field
  closed and an error under a field; no calendar drawn.
