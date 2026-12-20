---
artifact_type: specification
story: US-06-26-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-20T21:05:36Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T21:05:05Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-26-api — Accept a plan of up to 100 Goals

## Summary

A plan write (confirm `POST`, save `PUT /focus/plans/{week}`) and the Expected Attention read take 1–100 distinct Goals: `MAX_FOCUS_GOALS` becomes 100, and the DTOs, OpenAPI, the client and the shared vectors follow (BR-019, D46, D-06-37). Because the bound rises twentyfold, the per-Goal reads and locks become one statement per kind (C1). Error codes, authorization, lock order and refusal order do not change.

## Acceptance criteria

- **AC-1** Given the Goal counts and totals of a plan, when `planLimitsRefusalOf` runs, then 0 or 101 Goals are refused as `goal_count`, 1, 6 and 100 Goals with a total ≤ 100 are accepted, and a total of 101 is still refused as `total_above_max`. _(BR-019; WF-AC-04, WF-AC-07; D-06-34, D-06-37)_
- **AC-2** Given a current or future week, when I confirm a first plan or save a new version with 100 distinct eligible Goals (each Planned Attention 1), then `201` / `200` and the plan is stored with 100 Goals; with 0 or 101 Goals the answer is `400 validation_failed` (`fieldErrors.goals`: `array_min_size` / `array_max_size`) and nothing is stored or changed. _(BR-019; FR-028, FR-030; WF-AC-04; D-06-10; C2)_
- **AC-3** Given a plan write (confirm or save), when it names N Goals, then the Goals are read in one query and the Projects and Goals are locked in one statement each, so the number of queries does not depend on N; the first unknown Goal `404 goal_not_found` or foreign Goal `403 forbidden` in request order is the answer, before any lock; the lock order stays Projects, then Goals, ascending ID. _(FR-028, FR-030; NFR-002, NFR-003; ADR-011; D-06-14; C1)_
- **AC-4** Given a request for Expected Attention, when it names N Goals, then the Goals are read in one query with no lock, and the first unknown Goal `404 goal_not_found` or foreign Goal `403 forbidden` in request order is the answer (as today, D-06-15); when it names 100 distinct Goal IDs (100 repeated `goalId` keys), then `200` with 100 items in request order; with 0 or 101 IDs the answer is `400 validation_failed` (`fieldErrors.goalId`: `array_min_size` / `array_max_size`). _(FR-031; WF-AC-33; NFR-002; ADR-011; D-06-15; C1, C2)_
- **AC-5** Given the OpenAPI document and the generated client, then the confirm and save bodies (`goals`) and the Expected Attention query (`goalId`) state `minItems: 1` and `maxItems: 100`, and `packages/api-client` is regenerated from it. _(BR-019; AGENTS.md §3 rule 11)_
- **AC-6** Given `weeklyPlanVectors.goals`, then it accepts 1, 6 and 100 distinct Goals and refuses 0, 101 and a repeated Goal; both request DTO specs run it; `plannedAttention` and `total` keep their entries (100 accepted, 101 refused), and no `total` entry has more than 5 Goals. _(BR-019; ADR-004; D-06-37; context R5)_

## Out of scope

- Web: plan form limit, hints under the Goal Select (D-06-38), the BFF query, `en`/`uk` texts (US-06-26-web).
- `lockForNew`, `lockForExisting`, `refOf` and `lockOfChild`: kept as they are for Contributions and the other `focus` reads.
- Error codes and texts, authorization, Workspace scoping, a migration (the database caps no row count, context R1), the week lock, `409`/`422` refusals: unchanged (context R2, R8).
- A body or query-string size limit: none is configured, the defaults hold (context R7); proven only by AC-4.

## Design — api

### Endpoints

No new endpoint. Changed bound only: `POST /api/v1/focus/plans/{week}` (`201`), `PUT /api/v1/focus/plans/{week}` (`200`), `GET /api/v1/focus/expected-attention` (`200`, `no-store`); session auth as today.

### Request DTO

- `MAX_FOCUS_GOALS` 5 → 100 in `focus/domain/weekly-plan.ts`, with its doc comment ("1 to 100 Goals; at least 1 each of a total ≤ 100, BR-019 D46"). `MIN_FOCUS_GOALS` stays 1.
- `WeeklyPlanGoalsRequestDto` (confirm, save) and `ExpectedAttentionQueryDto` read the constant for `ArrayMinSize`/`ArrayMaxSize` and Swagger `minItems`/`maxItems`: no literal to edit. `ArrayUnique`, `MaxPlannedAttentionTotal`, the D-06-22 `Transform` and the lower-casing of the query stay.
- With 101 Goals the request also breaks the total (each ≥ 1), so `fieldErrors` carries `array_max_size` among its codes (context R3).

### Response DTO

Unchanged.

### Errors

Unchanged (D-06-10, D-06-15, D-06-14, ADR-008, ADR-011): 0 or 101 Goals, a repeated Goal or a total above 100 → `400 validation_failed`; unknown / foreign Goal `404 goal_not_found` / `403 forbidden`; refusals of `lockForPlan` `409`.

### Authorization

Unchanged: each Goal is read and checked against the caller's Workspace before any lock (ADR-011, NFR-002). The first unknown or foreign Goal in **request order** decides the answer, as today.

### Domain rules

`planLimitsRefusalOf` and `planTotalsOf` keep their code; the constant moves and `goal_count` wins over `total_above_max` (US-06-25-api AC-1). No new rule.

### Persistence

No migration. Three new reads, all raw SQL in the existing repositories (module map: `goals`, `projects` own them):

| Contract                             | Signature                                                | Behaviour                                                                                                                                            |
| ------------------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GoalRepository.findRefsByIds`       | `(ids: string[], tx) → { id, workspaceId, projectId }[]` | one `SELECT … WHERE id = ANY($1::uuid[])`, no Workspace filter (the owner stays beside the row, as `findById`), no lock; an unknown ID yields no row |
| `GoalRepository.findManyForShare`    | `(ids: string[], tx) → (GoalLockView & { id })[]`        | one `SELECT … WHERE id = ANY($1::uuid[]) ORDER BY id FOR SHARE` (ascending ID, the lock order of D-06-14)                                            |
| `ProjectRepository.findManyForShare` | `(ids: string[], tx) → { id, workspaceId, archived }[]`  | one `SELECT … WHERE id = ANY($1::uuid[]) ORDER BY id FOR SHARE`                                                                                      |

`ORDER BY id` under `FOR SHARE` locks the rows in that order (the sort runs below the row-locking step). The IDs are UUIDs, whose database order equals the order of the lower-case hex strings the code sorted before (ADR-005); the concurrent Archive paths lock by the same order.

### Application contracts

`GoalReferences` (`goals/contracts/`, module map `goals` row):

- **`refsOf({ goalIds, caller }, tx) → GoalRef[]`** in request order: one `findRefsByIds`, then for each ID in request order `assertWorkspaceResource` (`goal`; 404 unknown, 403 foreign, so the first failing Goal in request order is thrown). No lock, no lifecycle check. `[]` for no IDs reads nothing. `refOf` stays for single reads.
- **`lockForPlan({ goals, caller }, tx)`**: same signature and result (the first refusal per Goal: Project archived → Goal archived → Completed). Locks the distinct Projects through `ProjectReferences.lockOfChildren` (one statement), then the distinct Goals through `findManyForShare` (one statement); a Goal missing from the answer is a plain `Error` (`Goal <id> is missing`), as today. Projects first, then Goals.

`ProjectReferences` (`projects/contracts/`):

- **`lockOfChildren({ projectIds, caller }, tx) → ReadonlyMap<string, { archived: boolean }>`**: one `findManyForShare`; a missing ID is a plain `Error` (`Project <id> is missing`, invariant breach, `500`) and a foreign one `assertWorkspaceResource` → `403`, as `lockOfChild`. `lockOfChild` stays for Contributions.

Use cases in `focus/application/`: `ConfirmFirstPlan`, `SavePlanChanges` and `GetExpectedAttention` replace their `refOf` loop by one `refsOf` at the same place (after `callerWorkspace.of`, before `positionOf`); the order of every later step and refusal is unchanged. `GetExpectedAttention` passes `goalIds` to `prioritiesOf` as today (already one read per module).

### Side effects

None.

### Shared vectors

`weeklyPlanVectors.goals` in `packages/shared/src/validation-vectors/weekly-plan.ts` (BR-019, ADR-004; the api story writes it): accept 1, 6 and 100 distinct Goals; reject `[]` (kept: the web reads it, context R5), 101 Goals, the two repeated-Goal entries (kept). Header comment "1 to 100 distinct Goals". Replace the "five Goals, the upper bound" and "six Goals, one over" entries. `total` keeps its entries.

### OpenAPI and client

Regenerate with `pnpm --filter @archipelago/api openapi:generate` (`openapi.json` and `src/generated` in `packages/api-client`); never edited by hand.

## Tests

| Case                                                 | Level       | The test asserts                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1                                                 | unit        | `weekly-plan.spec.ts`: 0 and 101 `goal_count`; 1, 6, 100 accepted with total ≤ 100; total 101 `total_above_max`; 101 Goals → `goal_count` first                                                                                                                                                                                                                                                                            |
| AC-2: 0 and 101 Goals                                | unit        | both request DTO specs (`confirm-weekly-plan.request.dto.spec.ts`, `save-weekly-plan.request.dto.spec.ts`): `array_min_size` / `array_max_size` on `goals`; 100 Goals with total 100 pass                                                                                                                                                                                                                                  |
| AC-2: 100 Goals stored                               | e2e         | `focus-plans.e2e-spec.ts` confirm and `focus-plan-save.e2e-spec.ts` save: `201` / `200` with 100 items; a later read returns them; the old "six Goals" case is replaced by the 100-Goal case, the "no Goal" case stays                                                                                                                                                                                                     |
| AC-2: 0 Goals over HTTP                              | e2e         | existing "no Goal" row of `focus-plans.e2e-spec.ts` (`array_min_size`)                                                                                                                                                                                                                                                                                                                                                     |
| AC-3: one read, one statement each                   | unit        | `goal-references.spec.ts` `refsOf`: one `findRefsByIds` call whatever N, result in request order, no read for `[]`; `lockForPlan`: one `lockOfChildren` call and one `findManyForShare` call (Projects before Goals) for 100 refs over distinct Projects, the same refusals as before; `project-references.spec.ts` `lockOfChildren`: one repository call, missing → plain `Error`, foreign → `WorkspaceAccessDeniedError` |
| AC-3, AC-4: first unknown / foreign in request order | unit        | `goal-references.spec.ts` `refsOf`: `[ok, unknown, foreign]` → 404; `[ok, foreign, unknown]` → 403                                                                                                                                                                                                                                                                                                                         |
| AC-3: the SQL                                        | integration | `prisma-goal-repository.references.int-spec.ts` (`findRefsByIds`: owner and Project of each, unknown absent, no Workspace filter) and a new `findManyForShare` case in it; `prisma-project-repository.find-for-share.int-spec.ts` (`findManyForShare`: rows ascending by ID, missing absent); a second transaction's `FOR UPDATE` waits on the locked rows                                                                 |
| AC-3: lock order, refusals, races                    | integration | existing `confirm-first-plan.race.int-spec.ts` and `save-plan-changes.race.int-spec.ts` (Archive Project / Goal and Complete racing the write) stay green unchanged (they run the real `lockForPlan`)                                                                                                                                                                                                                      |
| AC-3, AC-4: use cases call the batch                 | unit        | `confirm-first-plan.spec.ts`, `save-plan-changes.spec.ts`, `get-expected-attention.spec.ts`: one `refsOf` with all Goal IDs in request order and the caller, in the transaction, before `positionOf`; a rejection of `refsOf` stops everything after it (nothing locked or written); the "six Goals → `PlanLimitsBrokenError`" cases become 101 Goals                                                                      |
| AC-4: 100 IDs                                        | e2e         | `focus-expected-attention.e2e-spec.ts`: 100 `goalId` keys → `200`, 100 items in request order; the "6 Goals → `array_max_size`" case is replaced, the 0-ID case stays                                                                                                                                                                                                                                                      |
| AC-4: 0 and 101 IDs                                  | unit        | `expected-attention.query.dto.spec.ts`: `array_min_size` / `array_max_size` on `goalId`; 100 pass                                                                                                                                                                                                                                                                                                                          |
| AC-5                                                 | e2e         | `openapi.e2e-spec.ts`: the Expected query `maxItems: 100` (title "1 to 100"); the confirm and save `goals` `minItems: 1`, `maxItems: 100` (new assertion); the existing "equals the committed packages/api-client/openapi.json (drift check)" in the same file proves `openapi.json` was regenerated with the three `maxItems: 100`                                                                                        |
| AC-6                                                 | unit        | the two request DTO specs and the query DTO spec run `weeklyPlanVectors.goals` (accept and reject, including 100 / 101); no web file changes                                                                                                                                                                                                                                                                               |

## Open points

- The 101-Goal case over HTTP is not repeated (C2): its guarantee is the DTO unit test.
- `MaxPlannedAttentionTotal` and `ArrayUnique` run over 100 items per request; both are linear, no change.
- If an existing int-spec still builds its own 6-Goal fixture for the old bound, PLANNING lists it; none is known.
- Module map: the `goals` row (`lockForPlan` wording, published `refsOf`) and the `projects` row (`lockOfChildren`) change with this story (spec-review F5); PLANNING lists the edit.

## Feedback addressed

| Finding | Change                                                                                                                                                                                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | AC-3 now binds confirm and save only (one read, one lock statement each, lock order). The Expected read moved to AC-4: one Goal read, no lock, first 404/403 in request order. Tests rows for request order and the use-case batch now cite AC-3 and AC-4. |
| F2      | The AC-5 row names the drift test "equals the committed packages/api-client/openapi.json (drift check)" in `openapi.e2e-spec.ts` as the proof of regeneration. The typecheck clause is gone.                                                               |
| F3      | No spec change (packet note).                                                                                                                                                                                                                              |
| F4      | Kept: `refsOf([])` reads nothing, the same as `summariesOf`/`prioritiesOf`.                                                                                                                                                                                |
| F5      | Open point added: module-map rows to update.                                                                                                                                                                                                               |
