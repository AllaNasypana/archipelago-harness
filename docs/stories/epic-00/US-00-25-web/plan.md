---
artifact_type: implementation_plan
story: US-00-25-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T13:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/context.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-25-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/spec-review.md, version: 2 }
---

# US-00-25-web — Plan

Paths are under `apps/web/src` unless they start with `apps/` or `pnpm-`.

## Approach

`DatePicker` is `Select`'s sibling: a `fieldSurface` trigger and a modal Radix Popover holding a
controlled `DayPicker` (single mode). The form value stays a `YYYY-MM-DD` string; a day crosses the
library as a UTC-midnight `Date` (`calendar-date.ts`), and the library gets `today`, `timeZone`,
`month`, limits, `formatters` and `labels` from props, so no browser clock or `date-fns` text
reaches the screen. The caption (Previous, Month, Year, Next) is our own header above the grid, so
the Tab order matches the spec and the shared `Select` is reused. One hook owns open state, the
shown month and the trigger keys. Goals: both gates read today with `requireToday` (the
`requireGoal` shape) and pass `today` down to `goal-fields`, which renders a `Controller`; both
form hooks lose the `badInput` path and return to `zodResolver`. No route, BFF or project-wide
convention changes.

## Changes

Signatures and behavior of #5, #10–#13 are in Decisions D2–D6.

| #   | File                                                          | What and why                                                                                                                   | AC      |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------- |
| 1   | `apps/web/package.json`, `pnpm-lock.yaml`                     | Add `react-day-picker` `10.0.2`, `@radix-ui/react-popover` `1.3.4`, exact (D1)                                                 | AC-1    |
| 2   | `features/i18n/messages/en.json`, `uk.json`                   | 7 `fields.datePicker.*` keys; reworded `errors.calendar_date` (spec → Strings)                                                 | AC-1, 6 |
| 3   | `features/i18n/utils/format-date.ts`                          | `formatMonthName`, `…CalendarYear`, `…MonthYear`, `…WeekdayShort`, `…WeekdayLong`, `…CalendarDay`: `(locale, isoDate): string` | AC-1    |
| 4   | `features/i18n/index.ts`                                      | Export the six styles of #3                                                                                                    | AC-1    |
| 5   | `lib/utils/calendar-date.ts`                                  | `toUtcDate`, `toIsoDate`, `yearRange(year, span)`, `clampMonth(iso, min?, max?)`                                               | AC-1, 5 |
| 6   | `lib/utils/date-picker-trigger.ts`                            | `isDatePickerTrigger(target: EventTarget): target is HTMLButtonElement`                                                        | AC-4    |
| 7   | `lib/utils/next-form-field.ts`                                | Selector adds `button[data-date-picker-trigger]`                                                                               | AC-4    |
| 8   | `lib/utils/form-enter-keydown.ts`                             | Trigger is a form field; Ctrl/Cmd+Enter submits; plain Enter returns                                                           | AC-3, 4 |
| 9   | `components/ui/field-label-id.ts`, `field.tsx`                | `fieldLabelId(id: string): string`; `Field` sets it as the `Label` id (F9)                                                     | AC-1    |
| 10  | `hooks/use-date-picker.ts`                                    | `useDatePicker`: open, shown month, trigger keys, choose, clear (D4–D6)                                                        | AC-1, 3 |
| 11  | `components/ui/date-picker-caption.tsx`                       | Previous, month `Select`, year `Select`, Next (`Button ghost iconSm`)                                                          | AC-1    |
| 12  | `components/ui/date-picker-calendar.tsx`                      | `DayPicker` (D3), day-cell classes (one use: §9), Clear only with a value                                                      | AC-1, 5 |
| 13  | `components/ui/date-picker.tsx`                               | `DatePicker(props: DatePickerProps)`: trigger, modal Popover, spec → Components                                                | AC-1, 7 |
| 14  | `features/goals/utils/require-today.ts`                       | `requireToday(locale: Locale): Promise<string \| null>`, `requireGoal` shape                                                   | AC-2    |
| 15  | `features/goals/components/create-goal-gate.tsx`              | Read with Projects; state order Projects, none, then today (F15); pass `today`                                                 | AC-2    |
| 16  | `features/goals/components/edit-goal-gate.tsx`                | Read with Goal; order Goal, redirect, then today (F15); pass `today`                                                           | AC-2    |
| 17  | `create-goal-form.tsx`, `edit-goal.tsx`, `edit-goal-form.tsx` | Carry `today`; give `GoalFields` the hook's `control` and `handleDeadlineChange`                                               | AC-1, 6 |
| 18  | `features/goals/components/goal-fields.tsx`                   | `Controller` + `DatePicker` (`clearable`); `register` slot kept                                                                | AC-1, 6 |
| 19  | `use-create-goal-form.ts`, `use-edit-goal-form.ts`            | `zodResolver`; drop `badInput` path; add `handleDeadlineChange`; return `control`                                              | AC-6    |
| 20  | `goals/utils/goal-resolver.ts`, `deadline-value.ts`, specs    | Delete (D-03-50)                                                                                                               | AC-6    |

## Impact

- Existing tests with a changed **expectation** are `update` rows of the matrix. Setup only:
  gate specs mock `../utils/require-today`; `goal-fields`, form and `edit-goal` specs pass `today`
  and `control`; `src/test/setup.ts` gets a jsdom stub only if Popover or `DayPicker` needs one.
- Unchanged: BFF routes and request mappers, `isCalendarDate`, `calendarDate` Zod and
  `deadlineVectors` (ADR-004), `Select`, `useSelect`, `intl-scan.spec.ts`, `getToday` and its route,
  Edit's dirty check, the `register('deadline')` tab slot, `''` → `null` on submit.
- `errors.calendar_date` text changes; specs that use the code only are untouched.
- Risk: a searchable month/year `Select` opens inside a modal Popover (two Radix layers). A test
  proves Esc closes only the Select and a choice keeps the panel open.
- `date-fns` and `@date-fns/tz` arrive transitively and are never imported (ADR-017).
- Pattern 10a and the design README "Not built yet" change at HUMAN_ACCEPTANCE, not here.

## Patterns

| §   | Topic        | How the plan follows it (Changes #)                                                |
| --- | ------------ | ---------------------------------------------------------------------------------- |
| 1   | Compiler     | No `useMemo` / `useCallback` / `memo`; derived values in render: 10–13             |
| 6   | Suspense     | Today read in the gates, already in `<Suspense>`; no new fallback: 14–16           |
| 7   | BFF errors   | `session_*` redirects, `unexpected` → page load error; no route change: 14         |
| 8   | File roles   | Hook in `src/hooks`, helpers in `lib/utils`, `ui` imports i18n index only: 5–18    |
| 9   | Styles       | One-use classes stay in the calendar; shared surfaces reused; no new class: 12, 13 |
| 9a  | Interactive  | 60% disabled look (F12); today also `font-semibold text-primary` (F13): 11–13      |
| 10  | Localization | Keys in both files; calendar text from i18n styles or messages: 2–4, 12            |
| 10a | Form fields  | `Controller`, `register` slot; held Enter ignored (F10): 7–10, 18, 19              |
| 12  | Tests        | Dialog and `Select` bullets; browsers by the manual row                            |

## Migration

None (no Prisma or `bff` change).

## Decisions

No new Next.js API, file convention or config flag: the gates are existing Server Components and
`cache` is React's, as in `require-goal.ts`.

- **D1 Versions (R1, D-03-50):** `react-day-picker` `10.0.2`, `@radix-ui/react-popover` `1.3.4`
  (registry latest 2026-12-08; peers React `>=16.8` / `^19` include 19.3.0), exact. No library
  stylesheet; `classNames` carry Tailwind.
- **D2 UTC mapping (R4):** the installed 10.0.2 types document `timeZone` (since 9.1.1), `today`,
  `month`, `onMonthChange`, `startMonth`, `endMonth`, `weekStartsOn`, `disabled`, `formatters`,
  `labels`. Pass `timeZone="UTC"`; a day is `toUtcDate(iso)` and back `toIsoDate(date)`. Tests run
  under `America/Los_Angeles` and `Pacific/Kiritimati`.
- **D3 Props (C2, R12):** `mode="single"`, `weekStartsOn={1}`, `selected`, `today`, `month`,
  `startMonth` / `endMonth` (1–9999 or `min` / `max`, so Page Up / Down stop at the ends),
  `hideNavigation`, `components={{ MonthCaption: () => null }}`, `disabled` (before `min`, after
  `max`). `formatters`: `formatWeekdayName` → `formatWeekdayShort`, `formatCaption` →
  `formatMonthYear`; `formatDay` stays the library's (digits). `labels`: `labelGrid` →
  `formatMonthYear`, `labelDayButton` → `formatCalendarDay`, `labelWeekday` → `formatWeekdayLong`,
  `labelNav` → panel name, `labelPrevious` / `labelNext` → message keys. A test asserts no English
  library text ("Go to", "Today") under `uk`. The library's key map already has arrows, Page
  Up / Down (month), Home / End (week edges): no key is added (spec → Open points). Its Shift+
  variants (year) stay, untested.
- **D4 Focus on open:** Radix `FocusScope` focuses Previous month before the library's `autoFocus`,
  so `onOpenAutoFocus` is `preventDefault` plus a `focus()` on the day button of
  `[data-day=<value or today>]` (the library sets `data-day`). `onCloseAutoFocus` stays Radix's
  (focus returns to the trigger). The shown month resets to the value's (else today's) on each open.
- **D5 Keys:** `handleTriggerKeyDown`: Arrow Down → `preventDefault` + open; held Enter
  (`event.repeat`) → `preventDefault` (F10); Ctrl/Cmd+Enter → `preventDefault`, the form handler
  submits (#8); Enter / Space otherwise open through the native click. `handlePanelKeyDownCapture`
  ignores a held Enter on a day and `stopPropagation`s every panel key, so Ctrl/Cmd+Enter in the
  panel never submits; Esc still closes (Radix listens on the document).
- **D6 Choose / Clear:** `choose(iso)` → `onValueChange(iso)` and close; `clear()` →
  `onValueChange('')` and close; a disabled day is a no-op.
- **D7 Name (F9):** with an `id`, the trigger sets `aria-labelledby` to `fieldLabelId(id)` + `id`.
- **D8 No clock (R9):** `today` is only a prop; a spec greps the new files for `new Date(` and
  `Date.now`.

## AC → test matrix

Specs sit beside their source. `update` = an existing test whose expectation changes.

| AC         | Level     | Test file                                                                 | Cases (incl. boundaries)                                                                                         |
| ---------- | --------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| AC-1       | unit      | `lib/utils/calendar-date.spec.ts`                                         | both zones; `0050-01-01`; `9999-12-31`; `yearRange` ±100, clamp 1 / 9999; `clampMonth`                           |
| AC-1       | unit      | `features/i18n/utils/format-date.spec.ts` (add)                           | six styles, `2026-11-28`, en / uk, normalized spaces                                                             |
| AC-1, 6    | unit      | `features/i18n/messages/edit-goal-strings.spec.ts` (`update`)             | `errors.calendar_date` new text en / uk; `fields.datePicker` keys                                                |
| AC-1       | component | `components/ui/date-picker.spec.tsx`                                      | placeholder; chosen text en / uk; name "Deadline Nov 28, 2026"                                                   |
| AC-1       | component | `components/ui/date-picker.spec.tsx`                                      | Monday first; today `aria-current`; chosen `aria-selected`                                                       |
| AC-1       | component | `components/ui/date-picker.spec.tsx`                                      | opens on today's month, else the chosen one; year list ±100, clamp 1                                             |
| AC-1       | component | `components/ui/date-picker.spec.tsx`                                      | no library English under `uk`; no `new Date(` / `Date.now` in new files                                          |
| AC-1       | component | `components/ui/date-picker-caption.spec.tsx`                              | Prev / Next stop at limits; `Select`s clamp; Esc closes the `Select` only                                        |
| AC-2       | unit      | `features/goals/utils/require-today.spec.ts`                              | ok; `unexpected` → `null`; `session_*` redirect; one read per render                                             |
| AC-2       | component | `create-goal-gate.spec.tsx`, `edit-goal-gate.spec.tsx` (add)              | today fails → load error, no form; Projects / Goal outcome first; `today` passed                                 |
| AC-3       | component | `date-picker.spec.tsx`                                                    | arrows, Page Up / Down, Home / End; Enter, Space choose; Esc, outside click change nothing                       |
| AC-3       | component | `date-picker.spec.tsx`, `hooks/use-date-picker.spec.tsx`                  | closed Enter / Space / Arrow Down open on chosen, else today; no submit; held Enter ignored                      |
| AC-3a      | component | `date-picker.spec.tsx`                                                    | dialog bullet: name, initial focus, Tab wrap, `aria-hidden`, focus back                                          |
| AC-4       | unit      | `next-form-field.spec.ts`, `form-enter-keydown.spec.tsx` (add)            | fixture Input, DatePicker, Input: next both sides; Ctrl/Cmd+Enter submits; Enter opens                           |
| AC-5       | component | `date-picker.spec.tsx`                                                    | Clear needs a value, sets `''`, closes; `min` / `max` days not chosen                                            |
| AC-6       | component | `goal-fields.spec.tsx` (`update`)                                         | "native date input" case (~181) → a button in the card; `deadline()` (~88) takes a button                        |
| AC-6       | component | `create-goal-form.spec.tsx` (`update`)                                    | day sends `YYYY-MM-DD` (~1098); Clear → `null`; typed cases (~293–324) out; Enter (~891)                         |
| AC-6       | component | `edit-goal-form.spec.tsx`, `edit-goal.spec.tsx` (`update`)                | typed cases (~279–319) out; `toHaveValue` (~148, ~180); Enter (~603), Ctrl/Cmd+Enter (~620); api `calendar_date` |
| AC-6       | unit      | `use-create-goal-form.spec.tsx`, `use-edit-goal-form.spec.tsx` (`update`) | `badInput` cases out; `handleDeadlineChange`; dirty check kept                                                   |
| AC-6       | unit      | `create-goal-schema.spec.ts`, `update-goal-schema.spec.ts` (`update`)     | titles lose "D-03-19"; vectors unchanged                                                                         |
| AC-7       | component | `date-picker.spec.tsx`                                                    | class contract (no jsdom layout): popper max width, `truncate`, 7 × `size-9`                                     |
| AC-3, 4, 7 | manual    | `tests.md` row                                                            | Manual: keys in 3 browsers, en / uk; 320 px no scroll. Steps and evidence in `tests.md`                          |

Deleted with their code (#20): `goal-resolver.spec.ts`, `deadline-value.spec.ts`.

## Manual check detail

Row `tests.md` (NFR-005, NFR-006, F11), recorded `not met` until made: Create and Edit Goal in Chrome, Safari, Firefox, `en` and `uk`: Tab order, Enter / Space / Arrow Down, day keys, Esc, focus return, Ctrl/Cmd+Enter; at 320 px closed and open: no horizontal scroll, panel inside the viewport. Evidence: browser versions, a 320 px screenshot per language.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then web `lint`, `typecheck`, `test`, `build`, and `pnpm format:check`.
- `pnpm install --frozen-lockfile` passes; `grep -rn "date-fns" apps/web/src` finds nothing.
- `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`): no BFF regression.
- `grep -rn "badInput\|goalResolver\|deadlineValue" apps/web/src` finds nothing.
