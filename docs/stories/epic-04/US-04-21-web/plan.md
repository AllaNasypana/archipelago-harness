---
artifact_type: implementation_plan
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T21:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
---

# US-04-21-web — Plan

## Approach

`GoalFields` passes `min={today}` to the Deadline `DatePicker` (AC-1). Because react-day-picker
clamps its grid to `startMonth`, a stored past Deadline needs one new notion in the shared primitive:
`earliest`, the first month the calendar can reach (the stored value's month when it is before `min`,
else `lowest`). The hook opens on `lowest` (focus on an enabled day) when the value is before it, and
the calendar and caption use `earliest` for `startMonth`, Previous and the Select clamps (AC-2,
AC-6). The api's `422 goal_deadline_before_today` is made a field error by the two BFF adapters and
the two outcome mappers (existing hooks already set it under Deadline with focus), plus one `errors`
key in `en` and `uk` (AC-4). No new file, class, route handler, library or Zod rule (D-04-18).

## Changes

Order: strings and mappers, hook, components, BFF. All files are modified; none is created.
Paths are under `apps/web/src/`.

| #   | File                                            | What and why                                                                                                                                  | AC         |
| --- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `features/i18n/messages/en.json`                | `errors.goal_deadline_before_today` (spec Strings), alphabetical after `equals`.                                                              | AC-4       |
| 2   | `features/i18n/messages/uk.json`                | Same key, `uk` text.                                                                                                                          | AC-4       |
| 3   | `features/goals/utils/to-create-goal-outcome.ts` | `case 'goal_deadline_before_today'` joins the `goal_name_taken` `field_errors` branch (`deadline` is already in `CREATE_GOAL_FIELDS`).       | AC-4       |
| 4   | `features/goals/utils/to-update-goal-outcome.ts` | Same case; `stale_write` stays `stale` (mapping by `code`, ADR-008).                                                                          | AC-4       |
| 5   | `hooks/use-date-picker.ts`                      | Adds `earliest` (value if `value && min && value < min`, else `lowest`) and internal `openDay`. See below.                                    | AC-2, AC-6 |
| 6   | `components/ui/date-picker.tsx`                 | Passes `earliest={picker.earliest}` to the calendar; `anchorYear` stays the value's year (the year list covers the stored year).              | AC-2, AC-6 |
| 7   | `components/ui/date-picker-calendar.tsx`        | Prop `earliest: string`; `startMonth={toUtcDate(earliest)}`; `disabled` keeps `before lowest`; passes `earliest` to the caption.              | AC-1, AC-2 |
| 8   | `components/ui/date-picker-caption.tsx`         | Prop `earliest` replaces `lowest`: Previous disabled at its month, both Selects use `clampMonth(..., earliest, highest)`.                     | AC-2, AC-6 |
| 9   | `features/goals/components/goal-fields.tsx`     | Deadline `DatePicker` gets `min={today}`: one place for Create and Edit.                                                                      | AC-1       |
| 10  | `lib/api/create-goal.ts`                        | `expected` gains `[422, 'goal_deadline_before_today']`; that failure gets `fieldErrors: { deadline: [code] }` in the existing by-code `if`.   | AC-4       |
| 11  | `lib/api/update-goal.ts`                        | Same two changes.                                                                                                                             | AC-4       |

Row 5: `handleOpenChange(true)` sets `month = openDay` (`value && value < lowest ? lowest : anchor`);
`handleMonthChange` clamps with `earliest`; `handleOpenAutoFocus` focuses `[data-day="${openDay}"] button`.
The return gains `earliest`; `anchor`, `lowest`, `highest` are unchanged and `openDay` stays internal (spec F2).
Row 6 also updates the `min` doc comment: a chosen value before it stays shown, dimmed.

No change: both form hooks (they set server field errors in order and focus the first; `handleDeadlineChange`
clears), `Field`, `require-today.ts`, route handlers, `post-*`/`patch-*` requests. These pass any other status to
the mapper and `bffErrorResponse` keeps `failure.status`, so a 422 has no whitelist to drop it (closes spec
Open point 2; the route specs prove it).

## Impact

- Shared `DatePicker` is used by the Contributions forms and filters: their values are empty or in
  range, so `earliest === lowest` and `openDay === anchor` (AC-6); their specs must stay green unchanged.
- `date-picker.spec.tsx` "allows a past date when no limit is given" (l.392) passes no `min`: unchanged.
- Existing Create/Edit form specs choose June days ≥ the 10th with `TODAY = 2026-06-10`, and Edit
  uses stored 2026-06-15/20: all ≥ today, only new setup is not needed. `goal-fields.spec.tsx` l.199
  is the one superseded expectation (matrix, `update`).
- Edit dirty check, `deadlineVectors`, Zod schemas, api-client: unchanged. `TODAY` read on the server
  is never re-read after a refusal (C3): no `router.refresh()`.
- The `422` adapter change must not widen `apiFailure`: only the listed pair is accepted, any other 422 stays `unexpected` (toast).

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                              |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler       | Plain consts in the hook, no `useMemo`/`useCallback`/`memo` (#5).                                                |
| 07  | BFF errors           | The adapter makes the field errors of a non-400 code; mapping by `code`; no toast (#3, #4, #10, #11).            |
| 08  | File roles           | Mapping in `utils/`, adapters in `lib/api/`, primitive in `components/ui` + `hooks`; no new file (#3-#11).       |
| 09  | Styles               | No new class set: day classes and `Field` error style reused (#7, #9).                                           |
| 09a | Interactive elements | Disabled is exempt from contrast and also carried by `aria-disabled`/`aria-selected`: no ring class (F3); manual M1 checks it (#7). |
| 10  | Localization         | One key in both files, looked up as `errors.<code>`, not interpolated (#1, #2).                                  |
| 10a | Form primitives      | `DatePicker` stays the control; its error clears via the existing `handleDeadlineChange` (#9).                   |
| 12  | Tests                | Specs next to files, behavior through the public surface; format vectors unchanged.                              |

## Migration

None (no Prisma, no `bff` change).

## Decisions

- **Primitive rule (C1):** a value before `min` stays shown and dimmed, never choosable. Chosen over
  clamping it away (loses AC-2) or opening on its month (focus on a hidden day). Only a derived
  `earliest`; no new prop, option or component.
- **Library:** react-day-picker 10 hides days before `startMonth` and skips disabled days on keys
  (spec F4): the keyboard clause of AC-1 needs a test, not code.
- No Next.js API, no new library, no ADR needed.

## AC → test matrix

`update` marks an existing expectation that changes. Files are under `apps/web/src/`.

| AC   | Level     | Test file                                                      | Cases                                                                                                                                             |
| ---- | --------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | component | `features/goals/components/goal-fields.spec.tsx`               | `update` l.199: choose a day >= today, not Nov 12; a day before today is disabled, click does not call `onDeadlineChange`; today is chosen        |
| AC-1 | component | `components/ui/date-picker.spec.tsx`                           | min = today: ArrowLeft and PageUp from today never focus a past day (F4); Enter/Space on a dimmed day changes nothing                             |
| AC-2 | unit      | `hooks/use-date-picker.spec.tsx`                               | value < min: `earliest` = value, opens on min, focus on min's day; value = min, > min, empty: as before; month change clamps at `earliest`        |
| AC-2 | component | `components/ui/date-picker.spec.tsx`                           | past value: text shows it; opens on min's month, focus on enabled min; Previous reaches the value's month then disables; stored day selected, disabled, unchoosable; Clear shown |
| AC-2 | component | `components/ui/date-picker-caption.spec.tsx`                   | `earliest` before `lowest`: Previous enabled to its month; Selects clamp to it; `earliest = lowest` as before                                     |
| AC-2 | component | `features/goals/components/edit-goal-form.spec.tsx`            | past stored Deadline: shown, no leave question untouched, saving another field sends it unchanged and succeeds                                   |
| AC-3 | component | `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx` (goals) | choose then Clear: submit sends `deadline: null`; Edit with past stored Deadline: Clear, save sends none                                          |
| AC-4 | unit      | `features/goals/utils/to-create-goal-outcome.spec.ts`, `to-update-goal-outcome.spec.ts` | new code with `fieldErrors.deadline` -> `field_errors`; without `fieldErrors` -> `unexpected`; `stale_write` still `stale`      |
| AC-4 | unit      | `lib/api/create-goal.spec.ts`, `update-goal.spec.ts`           | 422 with the code -> `fieldErrors.deadline` (also if the api omits it); 422 with another code -> `unexpected`; 409 `stale_write` unchanged       |
| AC-4 | route     | `app/api/goals/route.spec.ts`, `app/api/goals/[id]/route.spec.ts` | api 422 -> BFF 422 `{ code, fieldErrors: { deadline } }`, session kept, nothing logged                                                       |
| AC-4 | unit      | `features/goals/requests/post-create-goal.spec.ts`, `patch-update-goal.spec.ts` | 422 body -> `field_errors`; Update 409 `stale_write` -> `stale`                                                                 |
| AC-4 | component | `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx` (goals) | 422 in `en`/`uk`: message under Deadline, `aria-invalid`, focus, values kept, form enabled, no toast, first day unchanged; Edit stale: stale flow, no Deadline error |
| AC-4 | hook      | `features/goals/hooks/use-create-goal-form.spec.tsx`, `use-edit-goal-form.spec.tsx` | `field_errors` with only `deadline` is set and focused                                                                         |
| AC-4 | unit      | `features/i18n/messages/edit-goal-strings.spec.ts`             | `EXPECTED` gains `errors.goal_deadline_before_today` (en, uk); the parity spec covers both files                                                  |
| AC-5 | component | `features/goals/components/goal-fields.spec.tsx`               | layout classes kept: `sm:max-w-56`, popover `max-w-[var(--radix-popper-available-width)]`, day `size-9`                                           |
| AC-5 | manual M1 | `tests.md` row, evidence: screenshots                          | Create and Edit at 320 px, `en`/`uk`: closed field, open calendar with dimmed days, stored-past day visible chosen and dimmed, refusal message; no horizontal scroll |
| AC-6 | unit      | `hooks/use-date-picker.spec.tsx`, `components/ui/date-picker.spec.tsx` | in-range and empty values: same open month, focus, reachable months and Previous limit; one case with `min` and value >= `min`           |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `typecheck`, `lint`, `test` (all date-picker
  and Contributions form/filter specs stay green, AC-6); `pnpm format:check`.
- `pnpm --filter @archipelago/web test:int` for the goals route int-specs (needs DB and `apps/web/.env`).
- M1 is made at HUMAN_ACCEPTANCE if IMPLEMENTATION cannot (stage-contract, Manual checks).
