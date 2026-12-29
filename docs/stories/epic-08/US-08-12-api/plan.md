---
artifact_type: implementation_plan
story: US-08-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T21:54:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/spec-review.md, version: 2 }
---

# US-08-12-api — Plan

## Approach

`WeekCalendar.positionOf` already reads the timezone history and the `Clock` once, so it also answers
`reviewable` from those two values. The rule is one pure function in the domain of `weeks` (spec
review F3). `GetWeekPlanningState` already spreads the position into its answer, so `focus` only
declares the field in its state type and response DTO. The OpenAPI client is then regenerated.

## Changes

Paths are under `apps/api/` unless they start with `packages/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/modules/weeks/domain/week.ts` (modify) | New `isReviewableWeek(history: readonly TimeZoneEntry[], weekStart: string, currentWeekStart: string): boolean`: before the current Monday and not before `firstWeekOf(history)` (BR-028, D61, A2). The first week itself counts | AC-1, AC-2 |
| 2 | `src/modules/weeks/application/week-calendar.ts` (modify) | `WeekPosition` gets `reviewable: boolean`; `positionOf` fills it through #1 from the `entries` and `currentWeekStart` it already has: no new read. `todayOf` stays ahead of it, so an empty history keeps the "no timezone entry" error. The method comment names the new fact | AC-1, AC-2 |
| 3 | `src/modules/focus/application/get-week-planning-state.ts` (modify) | `WeekPlanningState` gets `reviewable: boolean`; the existing spread carries the value | AC-1..AC-3 |
| 4 | `src/modules/focus/presentation/week-planning-state.response.dto.ts` (modify) | Required `@ApiProperty() reviewable!: boolean` beside `finalized`; the class comment mentions Reflection | AC-3 |
| 5 | `packages/api-client/openapi.json`, `packages/api-client/src/generated` (regenerate) | `pnpm --filter @archipelago/api openapi:generate`, committed with #4 (pattern 07) | AC-3 |

No change in `weeks/contracts/index.ts` (it already exports `WeekPosition`), the controller, the focus
module wiring or `apps/web`.

## Impact

- The other callers of `positionOf` (`WeeklyPlanAssembler`, `GetCarryForward`, `ConfirmFirstPlan`,
  `SavePlanChanges`) read named fields and never spread the position into an answer: no response changes.
- The `positionOf` fakes in the four `focus` specs of those callers are cast
  (`as unknown as WeekCalendar`): no setup change.
- Web: `toState` builds its result field by field and no web file types against the response DTO, so
  the new field is ignored until US-08-12-web.
- Queries: unchanged (one history read per `positionOf`, the finalized read for a past week only).
  `firstWeekOf` scans the entries already in memory. No write, lock, migration or log line.
- `pastWeeksOf` and `pastWeek` are not touched; the agreement case below ties them to `reviewable`.
- Risk stays `normal` as D-08-01 names it, though two modules change (spec review F2, for the human).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | The read stays in its one `UnitOfWork.run`, same `tx`; no lock, no week row (#2, #3) |
| 3 | Test levels | Rule in unit specs next to the code, HTTP and contract in e2e; existing fakes and `weekCaller` reused |
| 4 | ADR-006, ADR-014, ADR-017 | "Now" from `Clock`, dates as `YYYY-MM-DD` strings, the rule inside `weeks`, no `Temporal` type out (#1, #2) |
| 7 | HTTP pipeline | Contract from decorators, client regenerated and committed; no new error (#4, #5) |
| 8 | Authentication | Guard and `CallerWorkspace.of` unchanged; the history is the caller's Workspace (#3) |

## Migration

None.

## Decisions

- `positionOf` computes the fact, rather than a `pastWeek` or `relativeWeek` call beside it: one history
  and one `Clock` read, so `kind` and `reviewable` cannot disagree (spec → Domain rules, context R3).
- `pastWeeksOf` is not reused for #1: it takes `now` and returns a page. A second expression of the
  BR-028 bounds is cheaper to read, and a test holds the two together.
- No library, convention or ADR.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-2 | unit | `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | through `positionOf`, with a recent first week of use (not `2000-01-03`): week before current → `true`; first week of use, past → `true`; week before the first week of use → `false`; current → `false`; first week of use while current → `false`; future → `false` |
| AC-2 | unit | same | the clock moves into the next week: the same Monday turns `false` → `true` with `kind` `past` |
| AC-1, AC-2 | unit | same | more than one timezone entry, the earliest not listed first: its week is the boundary |
| AC-1, AC-2 | unit | same | agreement with Reflection: for the weeks above, the expected literal equals both `reviewable` and `pastWeek(...) !== null` |
| AC-1 | unit | update `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | "answers a %s week with its Sunday, zone and the current Monday": the `toEqual` gains `reviewable`: past `true`, current and future `false` |
| AC-1 | unit | `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts` | finalized past week → `finalized: true`, `reviewable: true` |
| AC-1 | unit | same | past week from the first week of use → `kind: past`, `reviewable: true`, exactly one history read and one `Clock` read (spy on `clock.now`) in the whole call |
| AC-3 | unit | update `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts` | "answers exactly the eleven fields": twelve, `reviewable: false` for the current week, in the `toEqual` and the key list |
| AC-1, AC-2 | e2e | `apps/api/test/focus-planning-state.e2e-spec.ts` | `weekCaller` with first entry `UTC` / `2026-03-09`: that week → `true`; `2026-03-02` → `200`, `false`; current `2026-03-16` → `false` |
| AC-3 | e2e | update `apps/api/test/focus-planning-state.e2e-spec.ts` | `KEYS` gains `reviewable` (also used by the neighbour cases); current-week `toEqual` gains `reviewable: false`; "eleven" in the title becomes twelve |
| AC-3 | e2e | update `apps/api/test/openapi.e2e-spec.ts` | planning state case: `required` includes `reviewable`; its type is `boolean`, not nullable; "eleven" in the title becomes twelve |

The failure without a timezone entry is already covered (spec → Tests) and does not change.

## Checks

Beyond the baseline:

- `pnpm --filter @archipelago/shared build`, `pnpm db:up`, `pnpm --filter @archipelago/api test:e2e`
  (includes the OpenAPI drift check).
- `pnpm turbo run typecheck test --filter=@archipelago/web`, because the generated client changes.
- `test:int` is not needed: no adapter or persistence change.
