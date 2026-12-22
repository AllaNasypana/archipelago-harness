---
artifact_type: implementation_plan
story: US-06-18-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T12:55:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-18-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
---

# US-06-18-api — Plan

## Approach

`weeks` gets one synchronous calendar operation, `WeekCalendar.weekEndOf`, delegating to the
existing domain `weekEndOf` (as `weekAfter` does), and the lower bound `FIRST_WEEK_START` beside
`LAST_WEEK_START`. `focus` extends `GetWeekPlanningState` with the three fields: neighbours from
`weekAfter(week, ∓1)`, made `null` by a pure string-compare function in `focus/domain`, and
`lastPlannableWeekEnd` from `weekEndOf(range.lastPlannableWeekStart)`. The DTO gains three fields;
OpenAPI and the client are regenerated. No query, write, migration or error changes: the smallest
way to meet AC-1…AC-4 (spec) with date arithmetic left in `weeks/domain` (ADR-017, D-06-08).
Spec-review F2 (bound placement) is kept as specified; F1 is answered in the OpenAPI row below.

## Changes

| #   | File (create / modify)                                                                                 | What and why                                                                                                                                                                                                                                                         | AC         |
| --- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | modify `apps/api/src/modules/weeks/application/week-calendar.ts`                                       | add `weekEndOf(weekStart: string): string` delegating to the domain `weekEndOf` (already imported); `RangeError` on a non-Monday; no history read                                                                                                                    | AC-3       |
| 2   | modify `apps/api/src/modules/weeks/presentation/monday.validator.ts`                                   | add `export const FIRST_WEEK_START = '0001-01-01'` with a one-line comment (first Monday of year 1), beside `LAST_WEEK_START`                                                                                                                                        | AC-2       |
| 3   | modify `apps/api/src/modules/weeks/contracts/index.ts`                                                 | export `FIRST_WEEK_START` with `LAST_WEEK_START`                                                                                                                                                                                                                     | AC-2       |
| 4   | modify `apps/api/src/modules/focus/domain/planning-range.ts`                                           | add `withinReadableWeeks(weekStart: string, bounds: { first: string; last: string }): string \| null`: the Monday when `first <= it <= last` (string compare, as `isPlannable`), else `null`; no `weeks` import                                                      | AC-1, AC-2 |
| 5   | modify `apps/api/src/modules/focus/application/get-week-planning-state.ts`                             | `WeekPlanningState` gains `previousWeekStart: string \| null`, `nextWeekStart: string \| null`, `lastPlannableWeekEnd: string` after `lastPlannableWeekStart`; `execute` fills them (Approach); imports `FIRST_WEEK_START`, `LAST_WEEK_START` from `weeks/contracts` | AC-1..AC-4 |
| 6   | modify `apps/api/src/modules/focus/presentation/week-planning-state.response.dto.ts`                   | three `@ApiProperty` fields after `lastPlannableWeekStart`: neighbours `{ ...date('2026-03-09'), nullable: true }` (`string \| null`), `lastPlannableWeekEnd` `date('2026-04-19')`; `from` unchanged                                                                 | AC-1..AC-3 |
| 7   | regenerate `packages/api-client/src/generated/*` via `pnpm --filter @archipelago/api openapi:generate` | never edited by hand; commit the regenerated types (`previousWeekStart: string \| null`)                                                                                                                                                                             | AC-1..AC-3 |

No change to `focus.module.ts` (no new provider), `PlanningRange`, the controller or the query DTO.
`docs/architecture/module-map.md` is updated at acceptance (spec → Open points), not by this plan.

## Impact

- `GetWeekPlanningState` has one caller, the controller; `WeekCalendar` gains a method, so fakes
  built as `new WeekCalendar(...)` (`test/support/week-use-case-fakes.ts`) need no setup change.
  Partial mocks of `WeekCalendar` (`analytics/.../week-attention.spec.ts`) are untouched: they do
  not use the new method.
- Existing expectations extended with the three fields (R3, rows `update` below): the unit spec
  "answers exactly the eight fields" and "moves both Mondays…"; the e2e "answers 200 with exactly
  the eight fields…" and "moves currentWeekStart…"; `KEYS`; the OpenAPI `required` list.
- Existing int-spec `get-week-planning-state.int-spec.ts` stays green unchanged (no query/write
  change); the read's other fields, refusals, `no-store`, no-row behaviour must not change.
- `LAST_WEEK_START` users (query/params DTOs of focus and analytics) are untouched.

## Patterns

| §               | Topic                 | How the plan follows it (Changes #)                                                                                                                       |
| --------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| api AGENTS.md   | Backend rules, layers | Date arithmetic and `Temporal` stay in `weeks/domain` (#1); `focus` imports only `weeks/contracts` (#5); `focus/domain` imports nothing from `weeks` (#4) |
| 01 Unit of Work | one transaction       | read stays in the single `unitOfWork.run` with `CallerWorkspace.of` (#5); no new transaction                                                              |
| 03 Tests        | levels, helpers       | unit with real `WeekCalendar` over fakes, e2e with `weekCaller`/`getWith`/`FakeClock`/`weekRowsOf` from `test/support/`; no new fixture                   |
| 07 HTTP errors  | refusals              | no new error; `400`/`401`/`500` expectations stay as they are (#5, #6)                                                                                    |
| 08 Auth         | session, Workspace    | `SessionGuard` and session-only Workspace unchanged (#5)                                                                                                  |

## Migration (api `app`)

None: no Prisma change, no data effect.

## Decisions

None new: no library, no pattern. `FIRST_WEEK_START` beside `LAST_WEEK_START` follows its precedent
(spec → Domain rules); `null` at the two bounds is C1 (clarification). No ADR needed (D-06-08).

## AC → test matrix

| AC         | Test level | Test file                                                                     | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ---------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-3       | unit       | apps/api/src/modules/weeks/application/week-calendar.spec.ts                  | `weekEndOf` of a Monday gives its Sunday; across a year (`2026-12-28` → `2027-01-03`); across a leap day (`2024-02-26` → `2024-03-03`); reads no history; non-Monday → `RangeError`                                                                                                                                                                                                                                                                  |
| AC-2       | unit       | apps/api/src/modules/focus/domain/planning-range.spec.ts                      | `withinReadableWeeks`: `0000-12-25` → `null`; `9999-12-27` → `null`; `0001-01-01`, `0001-01-08`, `9999-12-13`, `9999-12-20` → returned unchanged                                                                                                                                                                                                                                                                                                     |
| AC-1..AC-4 | unit       | update apps/api/src/modules/focus/application/get-week-planning-state.spec.ts | eleven exact keys and values (replaces "exactly the eight fields", `Object.keys` list); past, current, future, beyond-range neighbours; `0001-01-01` (previous `null`, next `0001-01-08`); `9999-12-20` (next `null`, previous `9999-12-13`); `0001-01-08` and `9999-12-13` both set; clock move moves `lastPlannableWeekEnd` with `currentWeekStart` (extends "moves both Mondays…"); existing finalized/zone/no-write/no-Workspace cases unchanged |
| AC-1..AC-4 | e2e        | update apps/api/test/focus-planning-state.e2e-spec.ts                         | `KEYS` and `toEqual` of the current-week 200 with eleven values; edge weeks `0001-01-01` and `9999-12-20` with `null`; "moves currentWeekStart…" also moves `lastPlannableWeekEnd`; `weekRowsOf` `[]` after the reads; `400` (`calendar_date`/`monday`/`whitelist_validation`), `401`, `500`, `no-store` cases stay green                                                                                                                            |
| AC-1..AC-3 | e2e        | update apps/api/test/openapi.e2e-spec.ts                                      | `WeekPlanningStateResponseDto.required` lists all eleven names; `previousWeekStart` and `nextWeekStart` have `nullable: true` and the date pattern; `lastPlannableWeekEnd` a date string without `nullable` (F1); test title says eleven fields                                                                                                                                                                                                      |

Every `update` row only extends an expectation with the three fields (R3); no existing value is
loosened. No manual or deferred check: no browser or provider is involved. No shared vectors
(ADR-004, no request field).

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client`
  shows only `WeekPlanningStateResponseDto` changes.
- `pnpm --filter @archipelago/api test:e2e -- focus-planning-state openapi`.
- `pnpm --filter @archipelago/api test:int -- get-week-planning-state` (must stay green, unchanged).
- Baseline: `pnpm turbo run lint typecheck test --filter=@archipelago/api` and
  `--filter=@archipelago/api-client`.
