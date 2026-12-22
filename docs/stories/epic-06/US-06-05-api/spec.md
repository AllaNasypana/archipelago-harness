---
artifact_type: specification
story: US-06-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T19:37:52Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T19:37:02Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-05-api — Recommend Expected Attention for chosen Goals

## Summary

One protected read in `focus`, no write, no migration: `GET /focus/expected-attention?goalId=…`
takes the selected Goals in order (1–5) and answers each Goal's Expected Attention from the
**current** Goal and Project priorities (BR-023). Nothing is stored, so no plan version can
change (D-06-15). The web form shows the answer and never computes it (D-06-07).

## Acceptance criteria

- **AC-1** Given Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2) in that order,
  when I read Expected, then `items` are `50, 23, 27` in request order, each
  `{ goalId, expectedAttention }`. _(FR-031, BR-023 example, WF-AC-33; R2, R3)_
- **AC-2** Given 1–5 Goals, then weights use P1 = 3, P2 = 2, P3 = 1 with 40% Project and 60% Goal,
  `expectedAttention` is a whole percent, the items sum to exactly 100 by the largest remainder,
  an equal remainder goes to the Goal earlier in the order, and one Goal gets `100`. A Goal that is
  Completed, archived or of an archived Project counts like any other and is never refused.
  _(BR-023, WF-AC-33, epic §3 baseline, decision 31, D41; D-06-15, R10)_
- **AC-3** Given a plan confirmed earlier, when a Project or Goal priority changes and I read
  Expected, then the answer uses the new priorities and the plan's rows, versions and Planned
  Attention are unchanged; the read writes nothing. _(WF-AC-35, FR-014, FR-031, PRJ-AC-021,
  decisions 10 and 25; D-02-03, D-06-03)_
- **AC-4** Given no `goalId` key, more than 5, a repeated Goal (equal UUIDs whatever their case)
  or a malformed ID, then `400 validation_failed` with `fieldErrors` only on `goalId`, containing
  the confirm DTO's code for that case: no key → `is_array` (as the confirm's missing `goals`), 6 →
  `array_max_size`, a repeat → `array_unique`, a bad ID → `is_uuid`; an empty list (reachable in
  the DTO only, a query cannot send one) → `array_min_size`. No answer is given. _(NFR-002,
  ADR-008; D-06-10, D-06-15)_
- **AC-5** Given a `goalId` that does not exist, then `404 goal_not_found`; given one of another
  Workspace, then `403 forbidden` with no detail, logged once at `warn` (ADR-011); no
  recommendation is given. _(NFR-002, ADR-011; D-06-15, R4)_
- **AC-6** Given no or an invalid session, then `401` (`session_invalid` / `session_expired`).
  Every answer carries `Cache-Control: no-store`. _(NFR-002; pattern 08; R6)_

## Out of scope

Each Sources quote not met here, and why:

- Showing Expected in the form, the confirmed view without an Expected column (README Plan form,
  Confirmed view; BR-021, BR-022 carried Goals): web stories. This read only answers for the IDs it
  is given.
- Lifecycle refusals for a Goal (BR-022 "newly added must be Active"): plan writes (US-06-04-api).
- That Project, Goal, progress and Contribution operations never rewrite a version, across modules
  (D-06-03, EPIC-05 §7): US-06-12-api. AC-3 here shows only that the read uses current priorities.
- Auto-filling Planned Attention (decision 10, WF-AC-34): this read stores and fills nothing.
- Shared validation vectors (ADR-004): none, the web never computes Expected (R7).
- `module-map.md`, `api-patterns.md`: updated at acceptance.

## Design — api

### Endpoints

| Method | Path                               | Auth                                  | Success                              |
| ------ | ---------------------------------- | ------------------------------------- | ------------------------------------ |
| GET    | `/api/v1/focus/expected-attention` | `SessionGuard`, `@CurrentPrincipal()` | `200` `ExpectedAttentionResponseDto` |

- In `FocusController`, `operationId` `getExpectedAttention`; `@Header('Cache-Control', 'no-store')`
  and the `NO_STORE` response header as the other reads; `@ApiOkResponse`, `@ApiBadRequestResponse`,
  `@ApiUnauthorizedResponse` (`SESSION_CODES`), `@ApiForbiddenResponse`, `@ApiNotFoundResponse`
  with `type: ApiErrorBody`. Errors go through the existing `toApiError`.
- The client is regenerated (`pnpm --filter @archipelago/api openapi:generate`), never edited.

### Request DTO (`focus/presentation/expected-attention.query.dto.ts`)

`ExpectedAttentionQueryDto.goalId: string[]`, repeated query parameter, order kept (the tie-break).

- `@Transform` (runs only when the key is present): a lone string becomes `[value.toLowerCase()]`;
  an array is lower-cased item by item (a non-string item is kept, so `is_uuid` rejects it);
  anything else is kept, so `is_array` rejects it. An absent key stays `undefined` and fails
  `is_array` (with the other array codes, `stopAtFirstError: false`).
- `@IsArray() @ArrayMinSize(MIN_FOCUS_GOALS) @ArrayMaxSize(MAX_FOCUS_GOALS) @ArrayUnique()
@IsUUID(undefined, { each: true })`, limits from `focus/domain/weekly-plan.ts`.
- `@ApiProperty({ type: [String], format: 'uuid', minItems: 1, maxItems: 5, explode: true,
description: 'In plan order; distinct Goals.' })`; `required`. If the plan finds `explode` is not
  emitted from a DTO property, `@ApiQuery({ name: 'goalId', isArray: true, … })` on the handler
  is the alternative; either way the form is repeated, not comma-joined. Global pipe unchanged.

### Response DTO (`focus/presentation/expected-attention.response.dto.ts`)

| Field                       | Type / note                                            |
| --------------------------- | ------------------------------------------------------ |
| `items`                     | `ExpectedAttentionItemResponseDto[]`, in request order |
| `items[].goalId`            | uuid, as sent (lower-cased)                            |
| `items[].expectedAttention` | integer 1–100 (whole percent)                          |

No priority, no name, no Prisma types; no cursor (a bounded aggregate, pattern 10).

### Errors

| Status | Code                                 | When                                                                                                  |
| ------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`                  | AC-4, `fieldErrors.goalId`: `is_array`, `array_min_size`, `array_max_size`, `array_unique`, `is_uuid` |
| 401    | `session_invalid`, `session_expired` | AC-6, `SessionGuard`                                                                                  |
| 403    | `forbidden`                          | AC-5, a Goal of another Workspace                                                                     |
| 404    | `goal_not_found`                     | AC-5, an unknown Goal                                                                                 |

The first failing Goal in request order decides `403` / `404` (`refOf` loop, as the confirm). A
Goal or Project row missing after `refOf` is an invariant breach: plain `Error`, `500`.

### Authorization

`principal.userId` → `CallerWorkspace.of(userId, tx)` (ADR-011, pattern 08); no Workspace ID in
path, query or body. Each ID goes through `GoalReferences.refOf` first (`404`/`403`, `403` logged
by `assertWorkspaceResource`), before any priority is read. No week is involved: no `week`
parameter, no `weeks` call, no lock (R5).

### Domain rules and module ownership

**`focus`** owns BR-023 and the read:

- `domain/expected-attention.ts`: pure `expectedAttentionOf(goals: { projectPriority: Priority;
goalPriority: Priority }[]): number[]` (no NestJS, no Prisma). Exact integer arithmetic, no
  floating point (R10, A1): `w = 4·PW(project) + 6·PW(goal)` with `PW` P1 = 3, P2 = 2, P3 = 1
  (weights ×10, range 10–30); `S = Σ w`; `base = floor(100·w / S)`; `rem = (100·w) mod S`; the
  `100 − Σ base` missing percents go one each to the Goals with the largest `rem`, an equal `rem`
  to the earlier index. An empty list returns `[]` (the DTO makes it unreachable). The weight
  mapping is a `focus` rule, not `priorityFromColumn`.
- `application/get-expected-attention.ts`: `GetExpectedAttention.execute({ userId, goalIds })`,
  one `UnitOfWork.run`: `CallerWorkspace.of`; `refOf` per Goal in order; `prioritiesOf`; map in
  request order through `expectedAttentionOf`; returns `{ goalId, expectedAttention }[]`.
- `focus.module.ts`: `provide(GetExpectedAttention, [UnitOfWork, CallerWorkspace, GoalReferences])`.

**`goals`** adds one contract method, exported through `goals/contracts` (type `GoalPriorities`):

- `GoalReferences.prioritiesOf({ goalIds, caller }, tx): Promise<ReadonlyMap<string, {
goalPriority: Priority; projectPriority: Priority }>>`: no lock, any Goal state or archive
  state (Q1), `new Map()` for no IDs; a missing or foreign ID is a plain `Error` (as
  `summariesOf`; the caller ran `refOf`). It reads `GoalRepository.prioritiesOf(goalIds,
workspaceId, tx)` → `{ id, priority, projectId }[]`, then `ProjectReferences.prioritiesOf` for
  the distinct Projects.
- `GoalRepository.prioritiesOf`: `$queryRaw`, `WHERE id = ANY(…::uuid[]) AND workspace_id = …`,
  `priority` through `priorityFromColumn`; no status or archive filter.

**`projects`** adds one contract method: `ProjectReferences.prioritiesOf({ projectIds, caller },
tx): Promise<ReadonlyMap<string, Priority>>` over `ProjectRepository.findPriorities(ids,
workspaceId, tx)` → `{ id, priority }[]` (no archive filter); `[]` ids → empty map; a missing ID
is a plain `Error`.

Dependency direction unchanged: `focus` → `goals` → `projects`; `focus` touches no `projects`
contract. `weeks`, `workspaces`: unchanged.

### Persistence

None: no model, migration or index change; priorities are read from `app.goals` and `app.projects`
(`WHERE` on the primary key and `workspace_id`). No plan table is read or written.

### Side effects

None.

### Shared vectors

None (R7): Expected is computed only by the api; the 1–5 and no-repeat checks are transport rules
of a read, tested in the DTO spec.

## Tests (for plan and test stages)

Helpers: `createUserWithWorkspace`, `insertProject` (`project-fixtures.ts`), `insertGoal`
(`goal-fixtures.ts`), `seedGoals`, `weekly-plan-fixtures.ts`, `goal-references-fakes.ts`,
`ConfirmFirstPlan` (to seed a confirmed plan).

- **unit** `focus/domain/expected-attention.spec.ts`: the BR-023 example `[(P1,P1),(P2,P3),
(P3,P2)]` → `50, 23, 27`; one Goal of any priority → `100`; three equal Goals → `34, 33, 33`
  (tie to the earlier); `[(P1,P1),(P1,P1),(P3,P3)]` → `43, 43, 14` (a leftover of 2 to the two largest remainders); five equal → `20` each;
  every case of 1–5 Goals sums to 100 (all-priority sweep, 9 kinds of Goal) and is integer, no
  entry below 1; the order of the input only moves ties. _AC-1, AC-2_
- **unit** `focus/application/get-expected-attention.spec.ts` (fakes): the Workspace of
  `CallerWorkspace` reaches `refOf` and `prioritiesOf`; `refOf` runs per ID in order before
  `prioritiesOf`; a `404` / `403` from `refOf` stops the read (`prioritiesOf` not called, first
  failing ID wins); items in request order; no write call. _AC-1, AC-5_
- **unit** `focus/presentation/expected-attention.query.dto.spec.ts`: one UUID (a lone string)
  passes as a one-item array; one upper-case UUID as a lone string → `['<lower-case>']`; 5 pass;
  upper-case UUIDs in an array are lower-cased and a repeat in different case fails
  `array_unique`; no `goalId` key → `goalId` contains `is_array`; `[]` → `array_min_size`; 6 →
  `array_max_size`; `not-a-uuid` → `is_uuid`; an object value fails `is_array`. Codes asserted
  with `toContain` through `createValidationPipe`, `fieldErrors` keys equal to `['goalId']`. _AC-4_
- **unit** `goals/application/goal-references.spec.ts` (existing, extended): `prioritiesOf`
  returns both priorities per Goal, asks `ProjectReferences.prioritiesOf` once for the distinct
  Projects, returns `new Map()` for no IDs with no repository call, throws on a missing Goal.
  _AC-2_
- **unit** `projects/application/project-references.spec.ts` (existing, extended): `prioritiesOf`
  passes the caller's Workspace, maps by ID, empty IDs → no repository call, throws on a missing
  Project. _AC-2_
- **int** `goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts`: priorities of a
  Completed, an archived and an Active Goal are returned; a foreign Workspace's Goal is absent.
  _AC-2, AC-5_
- **int** `projects/infrastructure/prisma-project-repository.priorities.int-spec.ts`: an archived
  Project's priority is returned; a foreign Project is absent. _AC-2_
- **int** `focus/application/get-expected-attention.int-spec.ts`: Goals of an archived Project, an
  archived Goal and a Completed Goal are counted with their priorities; a plan is confirmed with
  `ConfirmFirstPlan`, then a Project and a Goal priority are changed by SQL: Expected changes and
  the four plan tables (`weekly_plans`, `weekly_plan_versions`, `weekly_plan_version_goals`,
  `weekly_plan_goal_positions`) are unchanged after the read; `404` for an unknown Goal and `403`
  for another Workspace's Goal (`warn` logged once). _AC-2, AC-3, AC-5_
- **e2e** `test/focus-expected-attention.e2e-spec.ts`: `200` with exact keys (`items`,
  `goalId`, `expectedAttention`) and `Cache-Control: no-store` for the BR-023 example in request
  order, and in reverse order `27, 23, 50`; one `goalId` → `100`; one upper-case `goalId` →
  `200` with `goalId` lower-cased; a
  priority change after a confirmed plan moves Expected and the plan read (`GET
/focus/plans/{week}`) stays equal; an archived-Project Goal counts; `400` for no `goalId` key
  (`is_array`), 6 (`array_max_size`), a repeat in different case (`array_unique`) and a bad UUID
  (`is_uuid`), each with `toContain`; `401`; `403`; `404`. _AC-1..AC-6_
- **e2e** `test/openapi.e2e-spec.ts` (existing, extended; drift check stays): `getExpectedAttention`
  GET `/api/v1/focus/expected-attention`, query `goalId` required, array of uuid strings,
  `minItems` 1, `maxItems` 5, `explode` true or absent (OAS default `true` for a `form` query),
  never `false`; `200` → `ExpectedAttentionResponseDto`
  with the `no-store` header; `400`, `401`, `403`, `404` → `ApiError`;
  `ExpectedAttentionResponseDto` required = `items`; `ExpectedAttentionItemResponseDto` required =
  `expectedAttention`, `goalId`. _contract, AC-4_

## Open points

- Express 5 uses the `simple` query parser: one `goalId` arrives as a string, several as an
  array, and the `@Transform` covers both (e2e sends one and several). `goalId[]=…` or
  `goalId[1]=…` arrive as literal keys that the global pipe refuses with `whitelist_validation`;
  no extra handling.
- F4 of the review (separate `prioritiesOf` methods vs `priority` on the summaries) is kept as
  designed: narrow, and US-06-03-api's plan read is untouched.
- No lock: a priority changed between two reads moves Expected by the next read only; the web asks
  again when the selection or order changes (D-06-07), so a stale answer is advisory (decision 10).
- Pattern index entries (the Expected read, the `prioritiesOf` contracts, the query-array DTO) are
  added at acceptance.

## Feedback addressed

- **F1:** the `undefined` → `[]` clause is dropped; an absent key fails `is_array`. AC-4 names
  each case's code (`is_array` added), the Errors row lists all five, the DTO unit and e2e "none"
  cases expect `is_array` with `toContain`; `array_min_size` stays as a DTO-only `[]` case.
- **F2:** the lone string is lower-cased too; DTO unit case (one upper-case UUID →
  `['<lower>']`) and an e2e case (`200`, `goalId` lower-cased) added.
- **F3:** the `qs` note is restated with the `simple` parser behavior (`whitelist_validation`).
- **F4 (non-blocking):** kept; reason under Open points.
- **F5 (non-blocking):** the OpenAPI assertion accepts `explode` true or absent; `@ApiQuery` named
  as the fallback.
