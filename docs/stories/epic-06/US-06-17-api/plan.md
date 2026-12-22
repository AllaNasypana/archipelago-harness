---
artifact_type: implementation_plan
story: US-06-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-17-api — Plan

## Approach

One `@Transform` on `WeeklyPlanGoalsRequestDto.goals` swaps each array item for a distinct `Symbol`.
The existing `@ValidateNested({ each: true })` then reports it as `nested_validation` at `goals.<i>`,
as it already does for a `null` item (spec → The rule). `SaveWeeklyPlanRequestDto` inherits it, so
confirm and save change together. Nothing else moves: no controller, application, domain, Prisma,
OpenAPI or client change. Tests go beside the existing DTO and e2e cases (D-06-22); the DTO cases
run through `createValidationPipe()`, which proves the mechanism and the `@Type`/`@Transform` order.

## Changes

| # | File (create / modify) | What and why | AC |
| - | --- | --- | --- |
| 1 | `apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.ts` (modify) | On `goals`, add `@Transform(({ value }: { value: unknown }) => unknown, { toClassOnly: true })`: an array value → `value.map(item => Array.isArray(item) ? Symbol('nested-array') : item)`, else the value as is (a non-array stays for `@IsArray`). `Transform` is already imported. Order against `@Type`: keep the one the production-pipe unit case proves (spec Open points). One-line comment: the substitute is distinct, not `null`, so `goalIdOf` adds no `array_unique` and the total counts 0. `@ApiProperty` untouched, so OpenAPI is unchanged. | AC-1, AC-2, AC-3 |
| 2 | `apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts` (modify) | In `describe('goals: …')` after the null-item test: `it.each` of the 8 AC-1 bodies (below); asserts `Object.keys(fieldErrors)` equals the expected `goals.<i>` list and each value equals `['nested_validation']`. Uses the file's `fieldErrorsOf`, `bodyOf`, `goalOf`. | AC-1 |
| 3 | `apps/api/src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts` (modify) | Same table after its null-item test (`bodyOf` defaults `version` 1). | AC-2 |
| 4 | `apps/api/test/focus-plans.e2e-spec.ts` (modify) | New row `an array item` in the `validation (AC-2, AC-6)` table: `{ version: 0, goals: [[goalOf(10)]] }` (raw body, not `plan()`, which types items as objects) → key `goals`.`0`, code `nested_validation`. The existing assertions give 400, the exact key and `NOTHING` stored. | AC-1 |
| 5 | `apps/api/test/focus-plan-save.e2e-spec.ts` (modify) | New row `an array item` in the `validation and session (AC-6)` table: `(u) => ({ version: 1, goals: [[entry(u.a, 10)]] })` → `goals.0`, `nested_validation`; existing assertions compare `planRowsOf` with `before`. | AC-2 |

The 8 bodies (`g` = `goalOf(1)`; expected keys after `→`): `[[g]]`→`goals.0`; `[[]]`→`goals.0`;
`[g,[g]]`→`goals.1`; `[[g,g]]`→`goals.0`; `[[1]]`→`goals.0`; `[[null]]`→`goals.0`; `[[{}]]`→`goals.0`;
`[[g],[g]]`→`goals.0`,`goals.1`.

## Impact

- Existing tests: none changes an expectation. Rows 2-5 add cases or table rows; no existing case
  is edited, so no `update` row. Setup needs nothing new.
- `weeklyPlanVectors` (`@archipelago/shared/validation-vectors`) is not touched (ADR-004; spec Out
  of scope). A non-array `goals`, `null`/number/string items and all bounds answer as before.
- The save DTO is unchanged; it extends the shared class. OpenAPI and `packages/api-client` do
  not change (`openapi.e2e-spec.ts` runs unchanged).
- Risk: if the pipe's `whitelist`/`forbidNonWhitelisted` changes the keys, the first unit run shows
  it (spec "The rule"); report as `specification_gap`.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | --- | --- |
| 03 | Tests | DTO cases at unit level through the production pipe, one e2e row per endpoint, fixtures reused from the spec files; no new `test/support` helper: #2-#5 |
| 07 | HTTP errors | `400 validation_failed` with `fieldErrors` keyed by path and the existing `nested_validation` code (ADR-008); no new error code or mapping: #1, #4, #5 |
| index | Request validation | Rule stays in `presentation/` DTO (D-06-10), one decorator, no new validator file: #1 |

## Migration

None.

## Decisions

No new library or pattern. `@Transform` is already used in this file (`PlanGoalDto.goalId`).
`@IsObject({ each: true })` is rejected: it adds `goals: ['is_object']` and breaks AC-3 (spec R4).

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit | apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts | `[[g]]`, `[[]]`, `[g,[g]]` (only `goals.1`), `[[g,g]]` (one key), `[[1]]`, `[[null]]`, `[[{}]]`, `[[g],[g]]` (two keys, no `array_unique`, no `max_total`) |
| AC-1 | e2e | apps/api/test/focus-plans.e2e-spec.ts | `an array item` → 400, key `goals.0`, `nested_validation`, nothing stored |
| AC-2 | unit | apps/api/src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts | same 8 bodies, `version` 1 |
| AC-2 | e2e | apps/api/test/focus-plan-save.e2e-spec.ts | `an array item` → 400, key `goals.0`, `nested_validation`, plan rows equal `before` |
| AC-3 | unit | both DTO specs, existing cases | run unchanged (null item stays `goals.0` `nested_validation`) |
| AC-3 | integration | apps/api/src/modules/focus/application/confirm-first-plan.int-spec.ts, confirm-first-plan.race.int-spec.ts, save-plan-changes.int-spec.ts, save-plan-changes.race.int-spec.ts | run unchanged |
| AC-3 | e2e | apps/api/test/focus-plans.e2e-spec.ts, focus-plan-save.e2e-spec.ts, openapi.e2e-spec.ts | existing cases run unchanged; `git diff packages/api-client` empty |

## Checks

- `pnpm --filter @archipelago/api test:int` and `test:e2e` (the specs above need the database).
- `git diff --stat packages/api-client` is empty after `pnpm build`.
- `node scripts/pattern-check.mjs --gate`.
