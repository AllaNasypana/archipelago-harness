---
artifact_type: specification
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T20:55:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
---

# US-04-21-web — Limit the Goal Deadline to today or later

## Summary

The Deadline calendar of Create Goal and Edit Goal starts at the api's today: earlier days are
dimmed and cannot be chosen. A stored Deadline that has since passed is kept, shown and never lost
by an unrelated save; the shared `DatePicker` learns to show a value before its first day (C1).
The api's `422 goal_deadline_before_today` reaches the form as a field error under Deadline, in
`en` and `uk`, with no toast.

## Acceptance criteria

- **AC-1** Given Create Goal or Edit Goal, when the Deadline calendar opens, then its first
  choosable day is `today` as `requireToday` read it on the server; earlier days are dimmed and
  cannot be chosen by click or by keyboard (arrows, Enter, Space). Today and later days are
  chosen as before. _(BR-008, GOAL-AC-06, D-03-50, D-04-16, D-04-18)_
- **AC-2** Given Edit Goal with a stored Deadline before today, then the field shows that date,
  the form is not "unsaved" (no leave question), and saving other changes without touching the
  Deadline succeeds (the unchanged date is sent, the api keeps it). When the calendar opens it
  shows today's month with the focus on today; Previous and the month/year Selects reach the
  stored day's month and no earlier month; there the stored day is shown chosen and dimmed and a
  click or Enter/Space on it changes nothing. _(BR-008, GOAL-AC-06, FR-050, NFR-005, C1,
  US-04-21-api AC-5)_
- **AC-3** Given an optional Deadline that is set, when I choose Clear, then the field is empty and
  the Goal saves with no Deadline, in Create and in Edit, also when the stored Deadline is past.
  _(GOAL-AC-06, D-03-50, D-04-18)_
- **AC-4** Given the api answers `422 goal_deadline_before_today` on Create or on Edit, then the
  form stays open with every entered value, the message of C2 shows under the Deadline field in the
  page language, the field is marked invalid and takes the focus, and no toast shows. Today is not
  re-read: the calendar keeps its first day until the next page load (C3). On Edit, `409
stale_write` still wins over this refusal (api AC-4): the existing stale flow, not the field
  error. _(FR-049, BR-032, D-02-22, GOAL-AC-11, C2, C3, ADR-008)_
- **AC-5** Given 320 px width, in `en` and `uk`, then the Deadline field, the open calendar with
  dimmed days and the error text fit with no horizontal page scroll. _(NFR-006, BR-032, BR-008)_
- **AC-6** Given a `DatePicker` whose value is within its `min`/`max` (or empty), as in the
  Contributions pickers, then it behaves as before: same open month, same focus target, same
  reachable months. _(C1, D-04-16)_

## Out of scope

- A Zod rule or vector set for "before today"; `deadlineVectors` (format only) is unchanged
  (D-04-18, ADR-004, D-03-16). GOAL-AC-11 is met by the api staying authoritative and the first
  day, as the owner scoped it.
- Re-reading today after a refusal (C3); Overdue (FR-021); the api contract (US-04-21-api).
- A value after `max` (no picker passes one); only the lower side of the range gets the new rule.
- Toast on a field error (FR-049, D-02-22): not used. FR-016/FR-018, BR-018, ADR-014, ADR-020:
  met by existing code (api today, display formatting); this story adds no week or today logic.
- US-04-15-ops re-runs the Deadline keyboard rows afterwards; not done here.

## Design — web

### Route

No new route or file convention. Create Goal and Edit Goal pages, their gates
(`create-goal-gate.tsx`, `edit-goal-gate.tsx`) and `requireToday(locale)` stay: `today` already
reaches `GoalFields` from the server (D-04-16). No Next.js API is used or named by this story.

### Components

By file role (pattern 08). Existing files changed, no new file except where noted.

| File                                                                          | Change                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `features/goals/components/goal-fields.tsx`                                   | Deadline `DatePicker` gets `min={today}` (one place serves Create and Edit). UI only.                                                                                                                                                                                                                                                                                                                                       |
| `hooks/use-date-picker.ts`                                                    | Adds `earliest`: the first month the calendar can reach = the value's month when `value && min && value < min`, else `lowest`. `handleMonthChange` clamps with `earliest`. On open: `month = openDay`, where `openDay = value && value < lowest ? lowest : anchor`; the auto-focus selects `[data-day="${openDay}"] button`. Returns `earliest` and `openDay`-free API otherwise unchanged (`anchor` stays value or today). |
| `components/ui/date-picker.tsx`                                               | Passes `earliest` to `DatePickerCalendar`; `anchorYear` unchanged (value's year, else today's), so the year list covers the stored year.                                                                                                                                                                                                                                                                                    |
| `components/ui/date-picker-calendar.tsx`                                      | New prop `earliest`; `DayPicker` `startMonth={toUtcDate(earliest)}`; `disabled` keeps `before lowest`, so a stored past day is `selected` and disabled. Passes `earliest` to the caption.                                                                                                                                                                                                                                   |
| `components/ui/date-picker-caption.tsx`                                       | New prop `earliest` replaces `lowest` for Previous (`disabled` at `earliest`'s month) and for `clampMonth` of both Selects. `highest` unchanged.                                                                                                                                                                                                                                                                            |
| `lib/api/create-goal.ts`, `lib/api/update-goal.ts`                            | BFF adapters, see BFF and data.                                                                                                                                                                                                                                                                                                                                                                                             |
| `features/goals/utils/to-create-goal-outcome.ts`, `to-update-goal-outcome.ts` | Add `case 'goal_deadline_before_today'` to the `validation_failed`/`goal_name_taken` branch (`field_errors`).                                                                                                                                                                                                                                                                                                               |

Reused unchanged: `Field` (error text, `aria-invalid`, id), `use-create-goal-form.ts` and
`use-edit-goal-form.ts` (set server field errors in field order with `shouldFocus` on the first;
`handleDeadlineChange` clears the Deadline error), the edit dirty check
`(deadline ?? '') !== (goal.deadline ?? '')` (AC-2), `requireToday`, `errorText` lookup.

Calendar rules (C1), with `lowest = min ?? 0001-01-01`:

- value empty or `>= lowest`: all behavior as before (AC-6).
- value `< lowest`: opens on `lowest`'s month, focus on `lowest` (an enabled day; in Deadline it is
  today); `earliest` = value's month; value is `selected` and `disabled`, so it renders filled
  and dimmed (disabled style over `group-aria-selected`; the plan checks the two classes combine
  legibly and not by color alone, NFR-005, otherwise adds a ring or text-weight class listed in
  Design). Choosing it does nothing (library ignores disabled days). Clear removes it (AC-3).
- Keyboard (README → Foundations → Dates → keyboard) unchanged: arrows move by day/week, PgUp/PgDn
  by month; moves into a disabled day or before `earliest` are stopped by the library
  (`startMonth`), not by new code.

### Form

No field, schema or submit change. Deadline stays `DatePicker clearable` bound by `Controller`;
Create and Edit schemas keep the D-03-16 format rule only (no mirror, D-04-18). Submit sends the
Deadline as today (`''` becomes `null` as delivered). Errors appear on submit and the button is
not disabled (README → EPIC-03 → Create and Edit errors).

### UI states

| State                                  | Shows                                                                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Calendar open, no value                | Today's month, today ringed and focused, days before today dimmed                                                                                                                             |
| Calendar open, value ≥ today           | Value's month, value filled, focus on it, days before today dimmed                                                                                                                            |
| Edit, stored Deadline before today     | Field text = stored date; calendar per C1; no error, no "unsaved" until the Deadline or another field changes                                                                                 |
| Refused (`goal_deadline_before_today`) | Message under Deadline, field `aria-invalid`, focus on Deadline, entered values kept, form enabled, no toast; picking or clearing a date clears the message (existing `handleDeadlineChange`) |
| `stale_write` with past Deadline       | Existing stale banner/flow of Edit (pattern 07); no Deadline error                                                                                                                            |
| Load or other failures                 | Unchanged (load error of the gate, toast for `unexpected`)                                                                                                                                    |

### Design

- Mockups: `foundations/index.html` → Date picker (ring on today, filled chosen day, dimmed days
  outside the range, Clear); `epic-03-goals/06-create-goal.html` → state Deadline calendar;
  `13-edit-goal.html` draws the field closed only.
- Corrections applied: the Goal mockups draw no earliest day and say "any day can be chosen";
  BR-008 / D-04-18 (owner, 2026-12-08) wins. README → Foundations → Dates: "a day outside the
  allowed range is dimmed".
- No new token or class planned; reuse the delivered `DatePicker` day classes and `Field` error
  style (pattern 09). Any class added to make the stored-past day legible is listed by the plan.

### Strings

One key per language; the field error is looked up as `messages.errors.<code>`.

| Key                                 | en                                        | uk                                       |
| ----------------------------------- | ----------------------------------------- | ---------------------------------------- |
| `errors.goal_deadline_before_today` | The deadline can't be earlier than today. | Дедлайн не може бути раніше за сьогодні. |

The `en`/`uk` parity spec (`edit-goal-strings.spec.ts` and the messages parity check) covers the
key; the string is not interpolated (pattern 10).

### BFF and data

No new route handler: `POST /api/goals` and `PATCH /api/goals/[id]` already forward the adapter
failure through `sessionFailureResponse`/`bffErrorResponse`; the plan verifies (route specs) that a
`422` with `fieldErrors` passes through unchanged and no status whitelist drops it.

| Adapter                  | Change                                                                                                                                                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/api/create-goal.ts` | `expected` gains `[422, 'goal_deadline_before_today']`; on that failure the result gets `error.fieldErrors = { deadline: [code] }` (pattern 07: the adapter produces the field errors of a non-400 code, as for `goal_name_taken`). |
| `lib/api/update-goal.ts` | Same two changes.                                                                                                                                                                                                                   |

Api contract (US-04-21-api spec, Errors; already in the regenerated client `CreateGoalErrors` /
`UpdateGoalErrors`): `422`, code `goal_deadline_before_today`, `fieldErrors.deadline:
['goal_deadline_before_today']`. Request bodies and the success path are unchanged. Order on the
api: `stale_write` before this refusal on Update (api AC-4); `project_archived` / `goal_archived`
before both. The browser-side outcome mapping is by `code`, never by status (ADR-008). No session
effect; no log of the Deadline value beyond what exists.

### Accessibility

- Keyboard: trigger opens with Enter/Space/Arrow Down, focus lands on an enabled day (today when
  the stored value is past, so the focus is never on a disabled day), Esc closes and returns the
  focus; disabled days are skipped or not choosable (NFR-005).
- The field error is tied to the control by `Field` (`aria-invalid`, `aria-describedby`) and is
  text, not color alone; focus moves to Deadline on the refusal.
- Dimmed days stay perceivable by more than color: `aria-disabled` from the library and the
  disabled style; the chosen-and-dimmed stored day also keeps `aria-selected`.
- 320 px: popover stays bounded by `--radix-popper-available-width`, trigger `sm:max-w-56`
  (delivered); the longer `uk` message wraps under the field (AC-5).

## Tests to supersede or add (for plan and TEST_FIRST)

- Supersede `goal-fields.spec.tsx` (~l.199): picks Nov 12 with `today="2026-11-28"` under
  US-00-25-web AC-3 "no limits"; move it to a day ≥ today and add: days before today are disabled
  (AC-1). This follows D-04-18 and hides no defect.
- `use-date-picker.spec.tsx`, `date-picker.spec.tsx`, `date-picker-caption.spec.tsx`: value before
  `min` (open month, focus target, `earliest`, Previous disabled at the value's month, Selects
  clamped, stored day selected + disabled and not choosable); in-range and empty cases unchanged
  (AC-6).
- `create-goal.spec.ts`, `update-goal.spec.ts` (adapters), `to-create-goal-outcome.spec.ts`,
  `to-update-goal-outcome.spec.ts`, route specs, `post-create-goal.spec.ts`,
  `patch-update-goal.spec.ts`: the 422 → `field_errors` on `deadline`; Update `stale_write` still
  `stale` (AC-4).
- `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx` (and hook specs): refusal shows the
  message under Deadline in `en` and `uk`, `aria-invalid`, focus, values kept, no toast, no
  re-read of today; Edit with a past stored Deadline is not dirty and saves other changes
  (AC-2); Clear saves with none (AC-3).
- Strings parity covers the new key; 320 px (AC-5): the delivered layout classes are asserted, and
  a manual check at 320 px in `en`/`uk` is a row of the plan's matrix (no layout engine in jsdom).

## Open points

- Whether disabled + selected renders the stored day legibly with the delivered classes is checked
  by the plan against the mockup's marks (Design lists any added class).
- The plan confirms `post-*`/`patch-*` requests and route handlers pass a 422 body through; if a
  status whitelist exists there, it is a listed change.
- BR-008 says "profile timezone"; the api's today (timezone of the current week) is what the web
  gets, as D-04-18 records; the web is unaffected.
