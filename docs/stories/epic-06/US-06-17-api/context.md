---
artifact_type: context
story: US-06-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T09:51:40Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 10aecf9dfaf3 }
  - { path: docs/architecture/module-map.md, commit: 49a3a34857ae }
---

# US-06-17-api — Context

## Story in one line

The `goals` item of a plan write (`POST` confirm, `PUT` save of `/focus/plans/{week}`) must be a
Goal object. Today an item that is itself an array passes `WeeklyPlanGoalsRequestDto`, so its
`goalId` is `undefined`. The story makes the shared DTO refuse it as `400 validation_failed`
(BR-019, D-06-10, D-06-22) and leaves every other answer, OpenAPI and the client unchanged.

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

#### §4.1 Plan Creation and Validation — server

> - Validate all business rules on the server regardless of client UI state.

#### §9 API validation/server error

> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

### docs/stories/epic-06/decisions.md

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

#### D-06-18

> - **Decision:** A save of a confirmed plan is its own operation, `PUT /focus/plans/{week}`
>   (`saveWeeklyPlan`), with the confirm's body shape (D-06-09) and `version` ≥ 1. It answers `200`
>   with the plan DTO (D-06-13) for a new version and for an order-only save. The first confirm
>   stays `POST /focus/plans/{week}` with `version` 0 and `201`, its tests unchanged.

#### D-06-22

> - **Decision:** One api story, US-06-17-api: the confirm (`POST /focus/plans/{week}`) and the save
>   (`PUT /focus/plans/{week}`) refuse a `goals` item that is itself an array (`[[{…}]]`, `[[]]`)
>   with `400 validation_failed` and `fieldErrors` (BR-019, D-06-10). Today the shared
>   `WeeklyPlanGoalsRequestDto` lets it through and its `goalId` is `undefined`. The cases are added
>   to the tests of both DTOs; the behaviour of valid requests does not change. Found by a code
>   review on 2026-12-16 at the DTO level only (no HTTP request sent); the code came from
>   US-06-02-api and US-06-07-api, both DONE.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — validation

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — shape

> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `WeeklyPlanGoalsRequestDto` (`goals`: `@IsArray`, `@ArrayMinSize(1)`, `@ArrayMaxSize(5)`, `@ArrayUnique(goalIdOf)`, `@MaxPlannedAttentionTotal()`, `@ValidateNested({ each: true })`, `@Type(() => PlanGoalDto)`), `PlanGoalDto`, `ConfirmWeeklyPlanRequestDto` | `apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.ts` | the one place to change; both DTOs extend it |
| `SaveWeeklyPlanRequestDto` | `…/focus/presentation/save-weekly-plan.request.dto.ts` | inherits the fix; no own change expected |
| `goalIdOf` (key of `ArrayUnique`: the item itself when it has no string `goalId`) | same file as the DTO | explains why array items are "unique" |
| `MaxPlannedAttentionTotal` (`max_total`; an item without a valid `plannedAttention` counts 0) | `…/focus/presentation/max-planned-attention-total.validator.ts` | explains why array items skip the total |
| `createValidationPipe()` (`collectFieldErrors` → dot paths, snake_case codes; a non-object body → `400` with no `fieldErrors`) | `apps/api/src/common/validation-pipe.ts` | production pipe used by DTO specs and e2e |
| DTO specs (helpers `bodyOf`, `goalOf`, `fieldErrorsOf`; vectors iterated; null-item, is_uuid, unknown-key cases) | `…/presentation/confirm-weekly-plan.request.dto.spec.ts`, `…/save-weekly-plan.request.dto.spec.ts` | where the new cases go (D-06-22); existing expectations stay (AC-3) |
| `weeklyPlanVectors` (`plannedAttention`, `goals` as placeholder-key lists, `total`) | `packages/shared/src/validation-vectors/weekly-plan.ts` | imported only by the two DTO specs today |
| Controller `confirmWeeklyPlan` / `saveWeeklyPlan` map `body.goals.map(({ goalId, plannedAttention }) => …)` | `…/focus/presentation/focus.controller.ts` (≈ l. 268–330) | where an array item becomes `goalId: undefined` |
| `GoalReferences.refOf` → `findById`: raw SQL `WHERE id = ${id}::uuid` | `apps/api/src/modules/goals/application/goal-references.ts`, `…/goals/infrastructure/prisma-goal-repository.ts:185` | the downstream path of an `undefined` `goalId` |
| e2e of the confirm and the save (400 tables, whitelist, non-object body) | `apps/api/test/focus-plans.e2e-spec.ts`, `apps/api/test/focus-plan-save.e2e-spec.ts` | AC-3 regression; optional home of an HTTP case |
| OpenAPI drift test | `apps/api/test/openapi.e2e-spec.ts` | AC-3 "OpenAPI and client unchanged" |
| Dependency `US-06-07-api` spec | `docs/stories/epic-06/US-06-07-api/spec.md` | `PUT` body = confirm's shape, `version` ≥ 1, codes as the confirm (AC-6, D-06-18); read whole by later stages |

## Answered by the repository

Probe: the production `createValidationPipe()` run on both DTOs from a scratch spec outside the
repository (2026-12-16; nothing in the tree changed). `g` = a valid Goal item.

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What do both DTOs answer today for array items? | Accepted: `[[g]]`, `[[]]`, `[g, [g]]`, `[[g, g]]` (the last is two Goals inside one item, past the 1–5 count). Same for the confirm and the save. | probe; story Notes |
| R2 | Do other non-object items (`null`, a number, a string, `true`) need the same fix? | No: each is refused today with exactly `goals.<i>: ['nested_validation']` (`null` already has a test asserting the key alone). `[{}]` is refused by its field rules (`goals.0.goalId`, `goals.0.plannedAttention`). This answers the story's third left-open point and gives the existing analogue for the new code/key. | probe; DTO specs "reports a null item as nested_validation" |
| R3 | Why do array items pass every `goals` rule? | `ValidateNested({ each: true })` recurses into an array item's own elements instead of refusing it; `ArrayUnique(goalIdOf)` keys an array item by itself; `MaxPlannedAttentionTotal` counts it 0. | DTO and validator files; probe |
| R4 | Does `@IsObject({ each: true })` on `goals` fit? | Not as is: it reports `goals: ['is_object']` (the array, not the item), and it adds `goals: ['is_object']` to `[null]`, which breaks the existing exact-key test for a null item (AC-3). A fact for SPECIFICATION/PLANNING, not a design. | probe |
| R5 | Do the cases join `weeklyPlanVectors`? | No: the set's header says non-UUIDs, `null`, absent values and other transport cases "are tested beside the DTO"; the `goals` set is `ListVectorSet<string>` of placeholder keys and cannot carry a nested array; the web form builds objects. D-06-22 places the cases in the two DTO specs. | `packages/shared/src/validation-vectors/weekly-plan.ts`; ADR-004 Shape; D-06-22 |
| R6 | Can an `undefined` `goalId` reach another Workspace's row? | No: `findById` is raw SQL `WHERE id = ${id}::uuid`; a NULL/undefined never matches a row, so no wrong-row or authorization risk (NFR-002). The client sees `404 goal_not_found` or `500` — not observed, as the story says. | `prisma-goal-repository.ts:185` |
| R7 | Is OpenAPI touched? | A validation-only change of the DTO need not change the emitted schema (items are already `$ref PlanGoalDto`, an object); `openapi.e2e-spec.ts` fails on any drift. | pattern 07; story AC-3 |
| R8 | Transaction, migration, module boundary? | None: refusal happens in the pipe, before the controller and any Unit of Work; module `focus` only; no `goals`/`weeks` contract change. | D-06-22; story Notes |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** `[[1]]` (an array item holding a non-object) is refused today with
  `goals.0.0: ['nested_validation']`. AC-1 says an array item is refused with `fieldErrors`
  naming that item (`goals.0`); AC-3 says a request refused today keeps its answer. Which wins
  for an array item that is already refused through a deeper path (`[[1]]`, `[[null]]`,
  `[[{}]]`)?
- **Why it matters:** decides whether the fix refuses every array item at `goals.<i>` (one rule,
  the deeper errors gone) or only the ones that pass today (keeping the old deep paths), and which
  cases the DTO specs assert.
- **Recommended:** AC-1 wins: every array item is refused at `goals.<i>` alone, whatever it
  holds; AC-3 reads as "requests whose items are not arrays answer as today". One rule is simpler
  to state, test and mirror, and no client sends such a body.

### Q2 [errors] — non-blocking

- **Question:** Which `fieldErrors` key and code for an array item?
- **Why it matters:** D-06-10 leaves codes to the spec; the web maps codes.
- **Recommended:** `goals.<i>: ['nested_validation']`, the code the same DTO already gives a
  `null`, number or string item (R2), and nothing on `goals` itself, so the existing exact-key
  tests stay true (R4). The spec settles it.

### Q3 [scope] — non-blocking

- **Question:** Besides the two DTO specs (D-06-22), add one HTTP case per endpoint
  (`POST` and `PUT` with `[[g]]` → `400`, nothing stored / plan unchanged)?
- **Why it matters:** AC-1 and AC-2 say "nothing is stored" / "the plan is unchanged", which only
  an e2e can observe; pattern 03 puts DTO validation over HTTP in e2e.
- **Recommended:** yes, one row in each existing 400 table of `focus-plans.e2e-spec.ts` and
  `focus-plan-save.e2e-spec.ts`, asserting `planRowsOf` as those rows do.

## Needs an ADR

None.

## Drift

None.
