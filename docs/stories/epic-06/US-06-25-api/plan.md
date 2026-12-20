---
artifact_type: implementation_plan
story: US-06-25-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T16:45:11Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
---

# US-06-25-api — Plan

## Approach

One pure function `planLimitsRefusalOf` joins the constants and `planTotalsOf` in `domain/weekly-plan.ts`; one error class joins `domain/errors.ts`. Both use cases call it as the first statement of `execute`, before `unitOfWork.run`, and become `async` so the throw is a rejected promise. No DTO, controller, mapping, OpenAPI or migration change (spec → Design). It is the simplest way: no new file, no layer, no second copy of a limit (D-06-34, §5.2).

## Changes

| #   | File (create / modify)                                                  | What and why                                                                                                                                                                                                                                                | AC         |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `apps/api/src/modules/focus/domain/errors.ts` (modify)                  | add `class PlanLimitsBrokenError extends Error { constructor(readonly reason: 'goal_count' \| 'total_above_max') }`; existing classes untouched                                                                                                             | AC-2, AC-3 |
| 2   | `apps/api/src/modules/focus/domain/weekly-plan.ts` (modify)             | add `planLimitsRefusalOf(allocations: number[]): 'goal_count' \| 'total_above_max' \| null`: count outside `MIN/MAX_FOCUS_GOALS` first, then `planTotalsOf(...).totalPlannedAttention > MAX_TOTAL_PLANNED_ATTENTION`, else `null`; doc comment cites BR-019 | AC-1       |
| 3   | `apps/api/src/modules/focus/application/confirm-first-plan.ts` (modify) | `execute` becomes `async`; first statement calls #2 on `goals.map(g => g.plannedAttention)` and throws #1 on a reason; `unitOfWork.run` body unchanged (return type stays `Promise<WeeklyPlanRead>`)                                                        | AC-2, AC-4 |
| 4   | `apps/api/src/modules/focus/application/save-plan-changes.ts` (modify)  | same as #3, before `run`, so the D-06-14 / D-06-17 order inside the transaction is unchanged                                                                                                                                                                | AC-3, AC-4 |

Not touched (AC-4): the DTOs, `max-planned-attention-total.validator.ts`, `focus.controller.ts` / `toApiError`, `expected-attention.query.dto.ts`, `packages/api-client`.

## Impact

- Existing tests, setup only: none needs a change. Checked the callers that bypass the DTO: `confirm-first-plan.spec.ts` (3 Goals, 90), `save-plan-changes.spec.ts` (use `caught`/`run` helpers; the new cases reuse them), the `confirm-first-plan.int-spec.ts` `refusal` helper (20 each, called with 1 to 2 Goals), `save-plan-changes.int-spec.ts` (3 Goals, ≤ 100), race specs (≤ 2 Goals, ≤ 70), `get-action-impact.int-spec.ts` (10 each, small `goalIds`). `test/support/analytics-test-module.ts` and `weekly-plan-fixtures.ts` write rows directly or construct the use case; the implementor greps their callers for > 5 Goals or total > 100 before the run. A fixture that breaks a limit is a `test_gap`, not a looser function (spec → Open points).
- Both `execute` methods turn from sync-returning-promise to `async`: a synchronous throw never escapes; callers (`focus.controller.ts`) already `await`.
- Performance: O(n) over at most 5 Goals in memory, no query, no lock; the refusal opens no transaction (`apps/api/AGENTS.md` → Transactions).
- Concurrency: nothing new; a rejected plan reaches no port, so no lock or version is taken.
- Over HTTP the DTO answers first, so the new error is unreachable; a leak would be `500 internal_error` (spec → Errors; review F2 is the owner's choice, plan follows the spec: no mapping). Review F3 (the sign-in.ts analogy) is a wording note, not carried into code.

## Patterns

| §                  | Topic                                                               | How the plan follows it (Changes #)                                                                                                            |
| ------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| apps/api/AGENTS.md | Data access and concurrency: an invariant has one home in `domain/` | the count and total live only in #2, built on the existing constants; DTO keeps its line as first defence (#2, #3, #4)                         |
| apps/api/AGENTS.md | Structure / Backend rules                                           | #1, #2 in `domain/` take plain numbers and import nothing from `application/`; #3, #4 in `application/` import domain only                     |
| 01                 | Unit of Work                                                        | the pure check runs outside `unitOfWork.run`; nothing that needs `tx` moves (#3, #4)                                                           |
| 03                 | Tests                                                               | AC-1 at the domain unit; AC-2, AC-3 at use-case unit with fake ports; the HTTP and DB behaviour stays with the existing suites; each case once |
| 07                 | HTTP errors                                                         | new domain error is not mapped in `toApiError` (unreachable over HTTP, spec → Errors); existing mappings unchanged (#1)                        |

## Migration (api `app`)

None. The database has no line under count and total (context R2) and none is added.

## Decisions

No library, pattern or ADR is introduced. Error carries `reason` instead of ADR-008's `code` because it is never rendered (spec → Errors, accepted at SPEC_REVIEW).

## AC → test matrix

| AC   | Test level                                   | Test file                                                                                                                                                                                                                                                                                                      | Cases (incl. boundaries)                                                                                                                                                                                  |
| ---- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit                                         | apps/api/src/modules/focus/domain/weekly-plan.spec.ts (add `describe('planLimitsRefusalOf')`)                                                                                                                                                                                                                  | 0 Goals → `goal_count`; 1 Goal 1 → null; 5 Goals total 100 → null; 6 Goals → `goal_count`; 1 Goal total 100 → null; total 101 with 2 Goals → `total_above_max`; 6 Goals and total 101 → `goal_count` wins |
| AC-2 | unit                                         | apps/api/src/modules/focus/application/confirm-first-plan.spec.ts                                                                                                                                                                                                                                              | each of 0 Goals, 6 Goals, total 101: `rejects` `PlanLimitsBrokenError` with the `reason`; the shared call log stays empty (no `uow.begin`, no `createFirst`)                                              |
| AC-3 | unit                                         | apps/api/src/modules/focus/application/save-plan-changes.spec.ts                                                                                                                                                                                                                                               | same three cases through the `run` helper; log empty (no `uow.begin`, `addVersion`, `reorder`)                                                                                                            |
| AC-4 | unit, integration, e2e (existing, unchanged) | confirm-weekly-plan.request.dto.spec.ts, save-weekly-plan.request.dto.spec.ts, confirm-first-plan.int-spec.ts, confirm-first-plan.race.int-spec.ts, save-plan-changes.int-spec.ts, save-plan-changes.race.int-spec.ts, apps/api/test/focus-plans.e2e-spec.ts, focus-plan-save.e2e-spec.ts, openapi.e2e-spec.ts | all pass with no expectation changed; `git diff packages/api-client` empty. No new test: the answer is by construction the DTO's, and these suites already pin it                                         |

No `update` rows: no existing expectation changes. No deferred manual checks.

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/api`; `pnpm exec prettier --check` on changed files; `node scripts/pattern-check.mjs --gate`):

- `pnpm --filter @archipelago/api test:int` (needs `pnpm db:up`): the confirm and save int-specs and the analytics, action-impact and carry-forward int-specs that build plans directly.
- `pnpm --filter @archipelago/api test:e2e`: the three e2e files of AC-4.
- `git diff --stat packages/api-client` is empty.
