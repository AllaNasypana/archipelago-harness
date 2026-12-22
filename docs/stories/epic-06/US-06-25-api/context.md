---
artifact_type: context
story: US-06-25-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T16:36:52Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: docs/architecture/module-map.md, commit: 027f6087a3bf }
---

# US-06-25-api — Context

## Story in one line

The BR-019 plan limits (1–5 Goals, total Planned Attention ≤ 100) get one home in
`focus/domain`: one function, built on the existing constants of `domain/weekly-plan.ts`, that
`ConfirmFirstPlan` and `SavePlanChanges` call before they store anything, so a caller that meets
no DTO (a workflow, another module, a test harness) is refused too; over HTTP nothing changes
because the DTO still answers first (D-06-34, `apps/api/AGENTS.md` → Data access and
concurrency).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-04

> - **WF-AC-04:** A confirmed plan must contain 1–5 unique Focus Goals.

#### WF-AC-06

> - **WF-AC-06:** Planned Attention is an integer from 1 to 100 for each Goal.

#### WF-AC-07

> - **WF-AC-07:** Total Planned Attention cannot exceed 100%.

#### WF-AC-08

> - **WF-AC-08:** Confirm and Save are blocked when allocation exceeds 100%.

#### §2.1 decision 8

> 8. Total Planned Attention above 100% blocks confirmation and saving.

#### §4.1 server validation

> - Validate all business rules on the server regardless of client UI state.

#### §9 count and total rows

> | 0 selected Goals | Cannot confirm; require 1–5. |
> | 6+ selected Goals | Cannot confirm/save. |

> | Total >100% | Overallocation error; action disabled. |

### docs/adr/ADR-008-api-error-format.md

#### Decision — Mapping

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/stories/epic-06/decisions.md

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

#### D-06-14

> - **Decision:** A plan write checks, in this order: `404`/`403` (ADR-011) → the D40 range, before
>   any lock: `422 week_in_past` or `422 week_beyond_planning_range` → `assertOpen`:
>   `409 week_finalized` (ADR-014) → under the `goals` lock, each Goal that must be eligible:
>   `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write`.

#### D-06-17

> A save checks `version`
> against the Current version before the eligibility of its Goals: a stale `version` is
> `409 stale_write` even when a Goal of the request is ineligible (story AC-3).

#### D-06-22

> - **Decision:** One api story, US-06-17-api: the confirm (`POST /focus/plans/{week}`) and the save
>   (`PUT /focus/plans/{week}`) refuse a `goals` item that is itself an array (`[[{…}]]`, `[[]]`)
>   with `400 validation_failed` and `fieldErrors` (BR-019, D-06-10).

#### D-06-34

> - **Decision:** One api story, US-06-25-api: the limits of a plan (1–5 Goals, total Planned
>   Attention ≤ 100; BR-019) are checked by one function in `focus/domain`, called by
>   `ConfirmFirstPlan` and `SavePlanChanges`. The request DTO checks stay the first line
>   (D-06-10, D-06-22); the API behaviour and its error texts do not change. Follows
>   `apps/api/AGENTS.md` → Data access and concurrency ("An invariant has one home in `domain/`").

## Existing code

All paths under `apps/api/src/modules/focus/` unless stated.

| What                                                                                                                                                                                                                      | Where                                                                                                                              | Use                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `MIN_FOCUS_GOALS` 1, `MAX_FOCUS_GOALS` 5, `MIN_/MAX_PLANNED_ATTENTION` 1/100, `MAX_TOTAL_PLANNED_ATTENTION` 100; `planTotalsOf(allocations)` → `{ totalPlannedAttention, unallocated }`                                   | `domain/weekly-plan.ts` (+ `weekly-plan.spec.ts`)                                                                                  | reuse: the new function reads these constants and may sum with `planTotalsOf`; no second copy (§5.2) |
| `WeeklyPlanGoalsRequestDto.goals`: `ArrayMinSize`/`ArrayMaxSize` (codes `array_min_size` / `array_max_size`), `ArrayUnique(goalIdOf)`, `MaxPlannedAttentionTotal` (`max_total`), nested-array `@Transform` (US-06-17-api) | `presentation/confirm-weekly-plan.request.dto.ts`, `max-planned-attention-total.validator.ts`; `SaveWeeklyPlanRequestDto` inherits | unchanged: stays the first line (D-06-34, AC-4)                                                      |
| `ConfirmFirstPlan.execute({ userId, week, goals: PlanGoal[] })`                                                                                                                                                           | `application/confirm-first-plan.ts`                                                                                                | calls the new function; today it checks no limit                                                     |
| `SavePlanChanges.execute({ userId, week, version, goals })`                                                                                                                                                               | `application/save-plan-changes.ts`                                                                                                 | calls the new function; today it checks no limit                                                     |
| `PlanGoal` (`{ goalId, plannedAttention }`)                                                                                                                                                                               | `application/weekly-plan-repository.ts`                                                                                            | the input shape both use cases take                                                                  |
| Domain errors: `StalePlanWriteError`, `WeekInPastError`, `WeekBeyondPlanningRangeError` (bare `extends Error {}`), `PlanGoalsNotEligibleError` (carries `goals`)                                                          | `domain/errors.ts`                                                                                                                 | the new refusal joins this file; existing classes are not changed                                    |
| `toApiError(error)`: maps the focus domain errors to `ApiErrorException`; anything else is rethrown → filter → `500 internal_error`                                                                                       | `presentation/focus.controller.ts`                                                                                                 | a mapping of the new error is a SPECIFICATION choice (R4)                                            |
| Use-case unit specs with port fakes and a call `log` (`createFirst`, `addVersion`, `reorder` recorded)                                                                                                                    | `application/confirm-first-plan.spec.ts`, `save-plan-changes.spec.ts`                                                              | AC-2, AC-3 add cases here (story Notes)                                                              |
| Direct construction of both use cases, no DTO                                                                                                                                                                             | `apps/api/test/support/analytics-test-module.ts`                                                                                   | a real caller without the DTO; its plans must stay within limits                                     |
| Second user of the count constants: the Expected read query DTO                                                                                                                                                           | `presentation/expected-attention.query.dto.ts`                                                                                     | a read (D-06-15), not a plan: out of scope                                                           |
| Dependency US-06-17-api (DONE): `fieldErrors` `goals.<i>: ['nested_validation']` for an array item; its AC-3 regression set                                                                                               | `docs/stories/epic-06/US-06-17-api/spec.md`                                                                                        | AC-4 reuses that set (R6)                                                                            |

## Answered by the repository

| #   | Question                                             | Answer                                                                                                                                                                                                                                                                                                                                                                                                  | Source                                                                     |
| --- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| R1  | Which limits does the function check?                | The count (1–5) and the total (≤ 100), as D-06-34 states; whether the other BR-019 rules join is Q1                                                                                                                                                                                                                                                                                                     | D-06-34, story Notes                                                       |
| R2  | Is there a database line under count and total?      | No. Migration `20261215150647_add_weekly_plans` has `planned_attention BETWEEN 1 AND 100` (CHECK) and unique `(version_id, goal_id)`, `(plan_id, goal_id)`; nothing bounds the number of Goals or their total                                                                                                                                                                                           | `apps/api/prisma/migrations/20261215150647_add_weekly_plans/migration.sql` |
| R3  | Where in each use case?                              | Before anything is stored, so AC-2 "nothing is stored" and AC-3 "no new version, no new order" hold. Over HTTP the DTO answers before any of the D-06-14 / D-06-17 chain, so a check ahead of that chain (a pure function needs no `tx`) keeps the HTTP order; exact placement is the spec's                                                                                                            | D-06-14, D-06-17, pattern §1                                               |
| R4  | The refusal's class, its `code` and any HTTP mapping | Set at SPECIFICATION (story Notes), within ADR-008 Mapping and D-06-10 (shape rules are `400 validation_failed` with `fieldErrors` on `goals`). Over HTTP it is unreachable (AC-4); an unmapped domain error would be `500 internal_error`                                                                                                                                                              | story Notes, ADR-008, `toApiError`                                         |
| R5  | Do the boundary values exist already?                | Yes: 1, 5, 100 from the constants; refused 0, 6 Goals and a total of 101 (AC-1)                                                                                                                                                                                                                                                                                                                         | `domain/weekly-plan.ts`                                                    |
| R6  | AC-4 regression set                                  | The two DTO specs (`confirm-weekly-plan.request.dto.spec.ts`, `save-weekly-plan.request.dto.spec.ts`); `confirm-first-plan.int-spec.ts`, `confirm-first-plan.race.int-spec.ts`, `save-plan-changes.int-spec.ts`, `save-plan-changes.race.int-spec.ts`; `test/focus-plans.e2e-spec.ts`, `test/focus-plan-save.e2e-spec.ts`, `test/openapi.e2e-spec.ts` — run unchanged; `packages/api-client` diff empty | US-06-17-api spec AC-3                                                     |
| R7  | Authorization, Workspace, concurrency                | Unchanged: no new read, lock or write; NFR-002 / NFR-003 hold as today                                                                                                                                                                                                                                                                                                                                  | use cases, module map `focus` row                                          |
| R8  | Regression risk in existing fixtures                 | Any existing unit, int or analytics test that calls a use case with 0 or 6+ Goals, or a total over 100, would now be refused; the planner checks the fixtures of the two use-case specs, their int-specs and `analytics-test-module` callers                                                                                                                                                            | AC-4, `test/support/analytics-test-module.ts`                              |
| R9  | Test levels                                          | AC-1: unit, `domain/` spec; AC-2, AC-3: unit, the use-case specs with fakes (nothing passed to `createFirst` / `addVersion` / `reorder`); AC-4: existing suites run unchanged                                                                                                                                                                                                                           | pattern §3, §5.2 Tests                                                     |

## Questions for the human

### Q1 [rules] — non-blocking

- **Question:** BR-019 and D-06-10 list four shape rules (1–5 Goals, no Goal twice, each Planned
  Attention an integer 1–100, total ≤ 100); D-06-34 and the owner's words name only the count and
  the total. Do "no Goal twice" and "each Planned Attention an integer 1–100" join the same
  domain function?
- **Why it matters:** the function's inputs, its refusal cases, AC-1's boundaries and the unit
  cases of AC-1…AC-3 grow by two rules if yes.
- **Recommended:** No — count and total only, as D-06-34 decided. Below the DTO the other two
  already have a database line (R2: CHECK `planned_attention BETWEEN 1 AND 100`, unique Goal per
  version and per plan), while count and total have none; adding them is a scope the owner did
  not ask for.

## Needs an ADR

None.

## Drift

None.
