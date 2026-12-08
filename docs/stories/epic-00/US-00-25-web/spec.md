---
artifact_type: specification
story: US-00-25-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T12:40:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/context.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-25-web/clarification.md, version: 2 }
feedback:
  - { at: 2026-12-08T12:14:24Z, from: SPEC_REVIEW, key: context_gap }
---

# US-00-25-web — Choose a date in the shared DatePicker

## Summary

One shared `DatePicker` (`components/ui`) replaces the native date input: a field-surface button
that opens a Monday-first calendar in the page language. The Deadline of Create Goal and Edit Goal
uses it; "today" is the api's, read on the server by the Goal pages. The typed-date path
(D-03-19) is removed (D-03-50).

## Acceptance criteria

- **AC-1** Given the Deadline of Create or Edit Goal, then it is a button with the field surface
  showing the chosen date by `formatCalendarDate` ("Nov 28, 2026" / "28 лист. 2026 р.") or the
  placeholder; it opens a calendar whose week starts on Monday in `en` and `uk`, today has a
  ring, the chosen day is filled, the caption has a month and a year Select; an empty Deadline
  opens on the month of today (the api's), a chosen one on its month; the year Select lists the
  year of the chosen date (else today) ± 100, clamped to 1–9999. No browser clock reaches the
  component. _(D-03-50, D-04-08, D-04-16, C1, C2, BR-018, ADR-020, GOAL-AC-06)_
- **AC-2** Given Create or Edit Goal, when `getToday()` fails with `unexpected`, then Create shows
  `CreateGoalLoadError` and Edit shows `GoalLoadError` with no form; a `session_*` code redirects
  as `requireGoal` does. _(C5, D-04-16)_
- **AC-3** Given the open calendar, when I press arrows, Page Up / Page Down, Home / End,
  Enter / Space on a day, or Esc, then focus moves by day / week, by month, to the start / end of
  the week; Enter or Space chooses and closes; Esc and a click outside close with no change; the
  focus returns to the field. On the closed field Enter, Space or Arrow Down open the calendar on
  the chosen day (else today) and never submit the form or move on. _(D-03-50, D-03-37, C4,
  NFR-005)_
- **AC-3a** Given the open calendar (`role="dialog"`, named "Choose a date"), then it is modal as
  NFR-005 → Dialogs and D-03-08 (2) require: focus starts on the chosen day (else today) and stays
  inside (Tab and Shift+Tab wrap in the order Previous month, Month, Year, Next month, the grid's
  one tab stop, Clear); the content outside is `aria-hidden`; closing returns focus to the field.
  _(NFR-005, D-03-08, R11)_
- **AC-4** Given a form with the DatePicker, then it is a form field for FR-051: `nextFormField`
  from the field before it returns the trigger and from the trigger the field after it (else
  none); Ctrl/Cmd+Enter on the trigger submits; plain Enter on it only opens the calendar.
  Tested on a fixture form (Deadline is the last field, so Enter never "leaves" it). _(FR-051, R5)_
- **AC-5** Given `clearable`, when I choose Clear, then the value becomes `''`, the calendar
  closes and focus returns to the field; Clear is shown only with a value. Given first / last
  selectable day, then days outside are dimmed and cannot be chosen (Deadline passes none: past dates are
  allowed). _(D-03-50, BR-008, GOAL-AC-06)_
- **AC-6** Given Create or Edit Goal, then the saved Deadline is the chosen `YYYY-MM-DD` or no
  Deadline (`null`); an unchanged Edit is not "unsaved" (FR-050); the native date input,
  `validity.badInput`, `goalResolver`, `deadlineValue` and their specs are gone; an api
  `calendar_date` error shows "Choose a valid date." / "Оберіть коректну дату.". _(D-03-50
  supersedes D-03-19, D-03-16, C3, GOAL-AC-11, FR-050)_
- **AC-7** Given 320 px width, when the field is closed or the calendar open, in `en` and `uk`,
  then the page has no horizontal scroll and the panel stays inside the viewport. _(NFR-006,
  BR-032)_

Story AC → spec AC: 1 → AC-1, AC-2; 2 → AC-3, AC-3a, AC-4; 3 → AC-5; 4 → AC-6; 5 → AC-7.

## Out of scope

- Runbook rows GF-1, GF-2, GF-6 (US-04-15-ops, D-04-11); the Contributions callers (first/last
  day = today, no Clear, From/To) — later stories use the same props.
- The BFF read of today and its route (US-04-20-web, D-04-16); any api change; the form Zod
  schemas and BFF Deadline validation stay (R3, GOAL-AC-11, `is-calendar-date.ts` stays).
- Promotion of pattern 10a and design README "Not built yet" (HUMAN_ACCEPTANCE, story Notes).
- Quotes met elsewhere: BR-013, ADR-006/014/017 (the api's today, strings on the wire), FR-016,
  FR-018, D-03-16, GOAL-AC-11, ADR-001 (unchanged or kept; tests in the plan).

## Design — web

### Route

No new route. `goals/create/page.tsx` and `goals/[id]/edit/page.tsx` stay unchanged; the gates
(already inside `<Suspense>`, pattern 06) read today. Gates are Server Components; the DatePicker
and the forms are Client Components. No new Next.js file convention.

### Components

Files under `apps/web/src`, by file role (web-patterns §8).

- component `components/ui/date-picker.tsx`: Trigger button + `@radix-ui/react-popover` Root/Trigger/Portal/Content (`modal`, `popoverSurface`, `p-2`, `collisionPadding` 8, max width `--radix-popper-available-width`)
- component `components/ui/date-picker-calendar.tsx`: `DayPicker` (single, `weekStartsOn={1}`), prev/next, Clear
- component `components/ui/date-picker-caption.tsx`: Month and year shared `Select`s (`h-8 w-auto`, `font-medium`)
- hook `hooks/use-date-picker.ts`: open state, shown month, trigger keys, choose / clear, focus return
- util `lib/utils/calendar-date.ts`: `toUtcDate`, `toIsoDate`, `yearRange(year, span)` clamped 1–9999, month clamp into `min`/`max`
- util `lib/utils/date-picker-trigger.ts`: `isDatePickerTrigger(target)`: `button[data-date-picker-trigger]`
- change `lib/utils/next-form-field.ts`: selector adds `button[data-date-picker-trigger]`
- change `lib/utils/form-enter-keydown.ts`: `isFormField` accepts the trigger; Ctrl/Cmd+Enter submits; plain Enter returns, as for `isSelectTrigger`
- util `features/i18n/utils/format-date.ts` (+ `index.ts`): new styles below
- util `features/goals/utils/require-today.ts`: `requireToday(locale): Promise<string | null>`: `cache(getToday)`, `redirectIfSessionEnded`, `null` on failure
- change `features/goals/components/create-goal-gate.tsx`: reads today with the Projects (`Promise.all`); today `null` → `CreateGoalLoadError`; passes `today`
- change `features/goals/components/edit-goal-gate.tsx`: reads Goal and today (`Promise.all`); today `null` → `GoalLoadError`; passes `today`
- change `create-goal-form.tsx`, `edit-goal.tsx`, `edit-goal-form.tsx`, `goal-fields.tsx`: `today` prop passed down; `goal-fields` renders the `Controller` DatePicker
- change `use-create-goal-form.ts`, `use-edit-goal-form.ts`: `zodResolver(schema)`; drop `deadlineInput`, `readDeadline`; return `control`, `handleDeadlineChange`
- delete `utils/goal-resolver.ts`, `deadline-value.ts` + specs: AC-6

- `DatePickerProps` (button props minus `value`/`onChange`/`children`, plus `FieldControlProps`):
  `value: string` (`''` | `YYYY-MM-DD`), `onValueChange(value)`, `today: string`, `min?`, `max?`,
  `clearable?`, `yearSpan?` (default 100), `ref` to the trigger, `onBlur`. `Field` spreads
  `id`, `aria-invalid`, `aria-describedby`, `required` to the trigger as for `Select`.
- Trigger: `fieldSurface` + `field-focus`, `h-10`, `data-date-picker-trigger`,
  `aria-haspopup="dialog"`, `aria-expanded`; text `numeric truncate`, muted placeholder; lucide
  `Calendar` icon (`size-4 text-muted-foreground`). Callers add `sm:max-w-56`.
- Mapping (R4): the form value stays a string. A day crosses the library as a UTC-midnight `Date`
  through `calendar-date.ts`, with the library's UTC time-zone option if its installed docs
  confirm it; never `new Date(iso)` in local time, never a clock. `today`, `selected`, `month`
  and the `disabled` range all come from props. Tests run under `America/Los_Angeles` and
  `Pacific/Kiritimati` and assert the same day (as `format-date.spec.ts`).
- Library text: pass `formatters` (weekday names) and `labels` (day button, previous, next) built
  from `features/i18n`; no `date-fns` locale text, and `apps/web` imports no `date-fns` (C2,
  ADR-017).
- The panel stops `keydown` from reaching the form (`stopPropagation` on content), so Ctrl/Cmd+Enter
  in the panel's `Select`s or days never submits (the React tree bubbles through the portal).
- Open on the day of `value`, else `today`: the shown month resets on each open; focus lands on
  that day (library `autoFocus` or `onOpenAutoFocus`, plan verifies); close returns focus to the
  trigger (Radix default `onCloseAutoFocus`).
- Caption Selects: month options = the 12 months of the shown year; year options =
  `yearRange(year of value || today, yearSpan)`; choosing sets the shown month, clamped into
  `min`/`max`. Both lists exceed 8 options so `Select` adds its search field (pattern 10a).
- Modal (R11, D-03-08): Popover `modal` gives focus trap, `aria-hidden` outside and Esc / outside
  click close; tests follow the pattern 12 dialog bullet (initial focus, Tab wrap, `aria-hidden`
  outside, focus return).
- Dependencies: `react-day-picker` and `@radix-ui/react-popover`, exact versions, no caret
  (D-03-50, R1). Registry latest on 2026-12-08: `10.0.2`, `1.3.4`; plan confirms against React
  19.3.0 peers and installed docs.

### New `features/i18n` styles (ADR-020; UTC, tags `en-US` / `uk-UA`)

| Function                      | Options                 | `2026-11-28` en / uk                                       |
| ----------------------------- | ----------------------- | ---------------------------------------------------------- |
| `formatCalendarDate` (exists) | `dateStyle: 'medium'`   | Nov 28, 2026 / 28 лист. 2026 р.                            |
| `formatMonthName`             | `month: 'long'`         | November / листопад                                        |
| `formatCalendarYear`          | `year: 'numeric'`       | 2026 / 2026                                                |
| `formatMonthYear`             | `year`, `month: 'long'` | November 2026 / листопад 2026 р. (grid name)               |
| `formatWeekdayShort`          | `weekday: 'short'`      | `2026-11-28`: Sat / сб                                     |
| `formatWeekdayLong`           | `weekday: 'long'`       | `2026-11-28`: Saturday / субота                            |
| `formatCalendarDay`           | `dateStyle: 'full'`     | Saturday, November 28, 2026 / субота, 28 листопада 2026 р. |

Each takes `(locale, iso)`; `intl-scan.spec.ts` stays green. Specs compare normalized whitespace
(`uk` may hold no-break spaces). No library default (`date-fns` `enUS`) text renders: every
formatter and label of `DayPicker` (month grid name, weekday, day, previous / next, caption) is
one of these styles or a message key; the plan names the props from the installed docs (C2, R12).

### Form

| Field    | Control      | Form value           | Rules                                                                                                     |
| -------- | ------------ | -------------------- | --------------------------------------------------------------------------------------------------------- |
| Deadline | `Controller` | `''` or `YYYY-MM-DD` | Optional; no `min`/`max`; `clearable`; `yearSpan` default; existing form schema (`''` → `null`) unchanged |

- `register('deadline')` stays called in tab order with its ref unused (pattern 10a: a bare
  `register(name)` keeps the first-error slot); the `Controller` holds the value and `ref`.
- Zod (`createGoalSchema`, `updateGoalSchema`) and `deadlineVectors` (ADR-004) keep their specs;
  only the D-03-19 wording of spec titles changes. The calendar cannot produce an invalid date, so
  `calendar_date` comes from the api only.
- `handleDeadlineChange(value, fieldOnChange)`: `form.clearErrors('deadline')`, then
  `fieldOnChange(value)` (as `handleProjectChange`, pattern 10a). The Controller's `ref`
  (the trigger) takes `setFocus('deadline')`.
- Submit: `deadline: ''` becomes `null` through the existing schema; Edit's dirty check
  (`(deadline ?? '') !== (goal.deadline ?? '')`) is unchanged and already satisfies FR-050.

### UI states

| State        | Shows                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Empty        | Muted placeholder "Select a date" / "Оберіть дату"                                                     |
| Chosen       | Formatted date; filled day in the calendar                                                             |
| Open         | Panel under the field, left-aligned; today ringed; Clear when `clearable` and a value exists           |
| Out of range | Day dimmed (`opacity-50`, `cursor-not-allowed`), `aria-disabled`, not chosen on click                  |
| Error        | Field error text under the field, `aria-invalid` on the trigger (`Field`); cleared on choosing / Clear |
| Disabled     | Trigger `disabled:opacity-60`; cannot open                                                             |
| Today failed | Page load error (AC-2), no loading state of its own: the gate's `<Suspense>` fallback covers the read  |

### Design

- Mockups: `foundations/index.html` → Date picker; `06-create-goal.html` → Deadline calendar
  (the open calendar exists only there; `13-edit-goal.html` draws the field closed). Corrections:
  none; app shell untouched.
- Reuse `fieldSurface`, `popoverSurface`, `Select`, `Button` `ghost`/`iconSm`, `focus-ring`,
  `numeric`. Day cell as the mockup: `size-9 rounded-md text-sm`, chosen `bg-primary
text-primary-foreground`, today `ring-1 ring-inset ring-primary`. No new token or class.

### Strings (`en` / `uk`)

| Key                               | en                   | uk                     |
| --------------------------------- | -------------------- | ---------------------- |
| `fields.datePicker.placeholder`   | Select a date        | Оберіть дату           |
| `fields.datePicker.panel`         | Choose a date        | Вибір дати             |
| `fields.datePicker.previousMonth` | Previous month       | Попередній місяць      |
| `fields.datePicker.nextMonth`     | Next month           | Наступний місяць       |
| `fields.datePicker.month`         | Month                | Місяць                 |
| `fields.datePicker.year`          | Year                 | Рік                    |
| `fields.datePicker.clear`         | Clear                | Очистити               |
| `errors.calendar_date` (reworded) | Choose a valid date. | Оберіть коректну дату. |

The panel `role="dialog"` is named by
`fields.datePicker.panel`. The trigger sets `aria-labelledby` to the form label's id plus its own
id, so the name is "Deadline Nov 28, 2026"; a spec asserts it (a `<label for>` alone would drop
the date). Both locale files change together (`messages` key-parity specs).

### BFF and data

- No route handler, request or api client change. Today: `getToday()` (`lib/api/get-today.ts`,
  server-only) → `requireToday(locale)` → gate → `today` prop; the browser never fetches it.
- A bad Deadline from the api: existing `fieldErrors.deadline` → `errorText('calendar_date')`
  under the field; the form focuses it (Controller ref).
- Session effects: `session_invalid` / `session_expired` from `getToday()` redirect through
  `redirectIfSessionEnded`.

### Accessibility

- Keys per AC-3 / AC-3a / AC-4; visible focus (`field-focus`, `focus-ring`). Chosen day
  `aria-selected`, today `aria-current="date"`, days named by `formatCalendarDay`; state is never
  colour alone (ring, fill, dim differ in shape and weight).
- 320 px: the panel (7 × 36 px + `p-2`) fits `--radix-popper-available-width`; `sm:max-w-56` is the
  desktop width only (NFR-006).

## Feedback addressed

SPEC_REVIEW v1 (`context_gap`): F1 → AC-3a, modal bullet, R11 tests; F2 → `formatMonthYear`,
`formatWeekdayLong`, no-library-text rule; F3 → `p-2`; F4 → dropped "month steps stop"; F5 → AC-4
rewritten; F6 → `aria-labelledby`; F7 → `register` kept; F8 → AC map.

## Open points

- The plan checks library 10.x keys (Page Up / Down, Home / End), focus on open and its UTC option
  in the installed docs; a missing key is added in the hook.
- Manual check (NFR-005): AC-3 / AC-4 keys in Chrome, Safari, Firefox, `en` and `uk`; a `tests.md` row.
- The month and year `Select`s show the search field (more than 8 options): the shared rule.
