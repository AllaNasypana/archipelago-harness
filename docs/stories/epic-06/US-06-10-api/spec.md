---
artifact_type: specification
story: US-06-10-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T08:20:28Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-16T08:19:47Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-10-api — List the versions of a week's plan

## Summary

`GET /api/v1/focus/plans/{week}/versions` returns every confirmed version of one week's plan,
newest first, each as a whole read-only snapshot: number, server confirmation time, Original /
Current flags, and its stored Goals with stored allocations in the plan's current order beside live
Goal names. One week-keyed object, not paged (D-06-20); no write, no lock, no table or migration.

## Acceptance criteria

- **AC-1** Given a week whose plan has versions 1…N, then `200` with `items` in descending
  `number`, each with `number`, `confirmedAt` (ISO UTC with ms, ADR-006) and `original`
  (`number === 1`) and `current` (`number === version`); top level `weekStart`, `timeZone` (the
  week's IANA zone, once) and `version` = N. A plan with one version has `original` and `current`
  both `true`. After an order-only save (D-06-16) `version`, the item count and every `confirmedAt`
  are unchanged. _(WF-AC-18, WF-AC-14; FR-030; BR-020; epic §2.2 16, §4.3, WF-05; ADR-006, ADR-012
  One name, ADR-020; D-06-16, D-06-20; C1)_
- **AC-2** Given any version, then its `goals` are the Goals and Planned Attention stored with it,
  in the current plan order (`position`); a Goal that a later version dropped is listed after the
  current members, in the order it had (D-06-11). `name`,
  `completed`, `archived` and `project` are read live, the allocation never; per item
  `totalPlannedAttention`, `unallocated`, `needsReview` are derived from the stored allocations. No
  field of any item or Goal row holds a priority (WF-AC-35 read side). Given a later save (order-only
  or substantive, dropping a Goal or changing the order included), a second read returns for every
  older item the same `number`, `confirmedAt`, `original`, set of `goalId` → `plannedAttention`,
  `totalPlannedAttention`, `unallocated` and `needsReview` as the first read. What may change: `current`
  (`false` on the former Current after a substantive save), the order of its `goals` (the plan's
  order after the save, D-06-11) and the live Goal fields. _(WF-AC-13, WF-AC-19; BR-020 D41, BR-019,
  BR-023; epic §2.2 13, 25, §3, §4.3, §8 EPIC-03; D-02-03 → epic §13.5, D-06-03, D-06-11; C2, A2)_
- **AC-3** Given a week with No Confirmed Plan, or a plan only another Workspace holds for that
  Monday, then `200` with `version: 0`, `items: []` and the week's `weekStart` and `timeZone`; no
  `403` or `404`, and no row of any table is written (no week row either). _(BRD Glossary No
  Confirmed Plan; NFR-002; ADR-011 Lists; D-06-13 by analogy; C1)_
- **AC-4** Any valid Monday is readable, past (finalized or not), current or future (no D40 range
  check, no finalization check). A `week` that is not a `YYYY-MM-DD` Monday → `400
validation_failed`; no session → `401`. The response carries `Cache-Control: no-store`. _(BR-020
  D40 "past weeks can be opened without a limit"; epic §4.4; ADR-008, ADR-014; NFR-002)_
- **AC-5** A Goal's state shown is live: a version still lists a Goal that is now Completed,
  archived or of an archived Project, with `completed`, `archived` or `project.archived`
  set, and its stored allocation unchanged. _(A1; BR-022 read side; D-06-03)_

## Out of scope

- A per-version read, paging, stored Goal names (A2; epic §12), diffing two versions: not needed
  (D-06-20).
- Proving that Project, Goal, progress and Contribution operations, a priority change included,
  never rewrite a version (WF-AC-35, FR-031, PRJ-AC-021/027): US-06-12-api (C2, D-06-03). This
  story proves later saves keep the stored fields of older items (AC-2) and that no priority is
  returned.
- Comparison with Actual Attention (epic §8 EPIC-07), History tab, badges, the Stay/Discard prompt:
  EPIC-07 and US-06-10-web.
- `module-map.md` `focus` row and `api-patterns.md` entry: at HUMAN_ACCEPTANCE, not by a stage.
- Any write path or lock; the read refuses nothing for a valid Monday.

## Design — api

### Endpoint

`GET /api/v1/focus/plans/{week}/versions`, `operationId: listWeeklyPlanVersions`,
`@UseGuards(SessionGuard)`, `@ApiBearerAuth()`, `@Header('Cache-Control', 'no-store')`, `200`.
Params: `WeeklyPlanParamsDto` (reused). OpenAPI: `@ApiOkResponse({ type:
WeeklyPlanVersionsResponseDto, headers: NO_STORE })`, `@ApiBadRequestResponse`,
`@ApiUnauthorizedResponse({ description: SESSION_CODES })` as the plan read; operation description
names newest first, whole snapshots, order of the plan (D41), `version: 0` without a plan.
`FocusController` gains `listWeeklyPlanVersions` and the use case in its constructor; the route
does not collide with `plans/:week/carry-forward`. Client regenerated
(`pnpm --filter @archipelago/api openapi:generate`), never hand-edited.

### Request DTO

None beyond `WeeklyPlanParamsDto`; no query, no body. Nothing mirrored by a web form: no shared
vectors (ADR-004).

### Response DTO — `presentation/weekly-plan-versions.response.dto.ts` (new)

`WeeklyPlanVersionsResponseDto`: `weekStart` (string, `YYYY-MM-DD`), `timeZone` (IANA string),
`version` (integer: the Current number, `0` without a plan; ADR-012 Read), `items:
WeeklyPlanVersionItemResponseDto[]`, `static from(read)`.

`WeeklyPlanVersionItemResponseDto`: `number` (integer ≥ 1), `confirmedAt` (`date-time`), `original`
(boolean), `current` (boolean), `goals: WeeklyPlanGoalResponseDto[]`, `totalPlannedAttention`,
`unallocated` (integers), `needsReview` (boolean).

`WeeklyPlanGoalResponseDto` (reused) and its row mapper: `rowOf` in `weekly-plan.response.dto.ts`
is exported, nothing else there changes. No `originalVersion` (the flag replaces it), no
`workspaceId`, no priority, no Prisma type.

### Errors

| Status | Code                                 | When                            |
| ------ | ------------------------------------ | ------------------------------- |
| 400    | `validation_failed`                  | `week` not a Monday date (AC-4) |
| 401    | `session_invalid`, `session_expired` | guard (`SESSION_CODES`)         |

No `403`, `404`, `409` or `422`: another Workspace's plan is "no plan" (ADR-011 Lists, AC-3).

### Authorization

`SessionGuard` → `CallerWorkspace.of(principal.userId, tx)` → the plan is read by the caller's
`(workspace_id, week_start)` only; no ID from the client names a Workspace (ADR-011, pattern 08).
Goal summaries are read with the same `Caller`.

### Domain rules and module ownership

`focus` owns versions and order (D-06-08, D-06-11); `goals` contract (`GoalReferences.summariesOf`),
`weeks` contract (`WeekCalendar.weekOf`) and `workspaces` contract are used unchanged.

- Original = number 1; Current = number equal to `weekly_plans.version` (the latest; an
  order-only save does not raise it). Both are derived in the assembler, never stored.
- Totals per version through `planTotalsOf` (BR-019), derived.
- No new domain function: the read reshapes stored rows.

### Application

- `application/list-weekly-plan-versions.ts` (new) `ListWeeklyPlanVersions.execute({ userId, week
}): Promise<WeeklyPlanVersionsRead>`: `UnitOfWork.run` → `CallerWorkspace.of` →
  `plans.findVersions` → `assembler.assembleVersions`; template `GetWeeklyPlan`; no lock, no write.
- `WeeklyPlanAssembler.assembleVersions({ caller, weekStart, stored: StoredPlanHistory | null },
tx): Promise<WeeklyPlanVersionsRead>` (extends `weekly-plan-assembler.ts`): `weekOf` for the zone
  (also without a plan; `weekOf` creates no week row, as for the plan read); `null` → `{ weekStart,
timeZone, version: 0, versions: [] }`; else one `GoalReferences.summariesOf` over the distinct
  Goal IDs of all versions, then per version the Goal rows (stored allocation, live name and
  state), totals, `original`, `current`.
- Type `WeeklyPlanVersionsRead = { weekStart; timeZone; version; versions: (PlanVersionRead)[] }`
  where `PlanVersionRead = { number; confirmedAt: Date; original; current; goals: PlanGoalRow[] }
& ReturnType<typeof planTotalsOf>`; the DTO maps `confirmedAt` to ISO text.

### Persistence — `WeeklyPlanRepository` (+ `PrismaWeeklyPlanRepository`)

No model, migration or index change.

- Types: `StoredPlanVersion = { number; confirmedAt: Date; goals: PlanGoal[] }`,
  `StoredPlanHistory = { weekStart; version; versions: StoredPlanVersion[] }` (versions descending,
  Goals in position order).
- `findVersions(query: { workspaceId; weekStart }, tx): Promise<StoredPlanHistory | null>` — one
  `$queryRaw` as `findCurrent`, over `weekly_plans` → `weekly_plan_versions` (all) →
  `weekly_plan_version_goals` → `weekly_plan_goal_positions` (`pos.plan_id = p.id AND pos.goal_id =
g.goal_id`), `WHERE p.workspace_id AND p.week_start`, `ORDER BY v.number DESC, pos.position`;
  `week_start` via `to_char`, `goal_id::text`, `p.version` from the same rows; no row → `null`.
  Grouped by `number` in code. One statement, so `version` and the items come from the same
  snapshot under a concurrent save; the live Goal summaries are a second read. This is a design
  rule, not an AC: no test races a save; REVIEW checks that `findVersions` issues one `$queryRaw`
  that also yields `p.version`. Every version Goal has a position row (confirm and save write them,
  D-06-11); a hand-built version without one is the fixture caveat below, not a case to handle.

### Side effects

None. Nothing is written, so no revision trigger fires.

## Tests (for plan and test stages)

Versions 2…N are built through `SavePlanChanges` (int) or `PUT` (e2e), not `insertPlanVersion`: it
writes no position row for a Goal new in that version, and the join would drop it. Helpers:
`compileGoalsTestModule`, `createUserWithWorkspace`, `seedGoals` / `insertGoal` / `insertProject`,
`planRowsOf`, `weekRowsOf`, `finalizeWeek`, `FakeClock`. Clock `2026-03-18`, current Monday
`2026-03-16`.

- **unit** `focus/application/list-weekly-plan-versions.spec.ts` (new, fakes): Workspace from the
  caller then `findVersions` with it; `null` → `version: 0`, `versions: []`, zone from `weekOf`,
  `summariesOf` not called; flags for 1 version (both) and for 3 versions (Original only on 1, Current
  only on 3); one `summariesOf` call over the
  distinct union of Goal IDs; allocations stored, names live; totals per version. _AC-1, AC-2,
  AC-3, AC-5_
- **unit** `focus/presentation/weekly-plan-versions.response.dto.spec.ts` (new): `from` maps
  `confirmedAt` to ISO UTC with ms; the keys of the body, of an item and of a Goal row equal an
  exact list with no priority and no `originalVersion`. _AC-1, AC-2_
- **int** `focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` (existing, extended):
  `findVersions` after v1, an order-only save and a substantive save dropping a Goal: versions
  descending, each Goal list the stored one in the current position order with the dropped Goal
  last; `version` equals the Current number and, after an order-only save, the highest `number`;
  `null` for an unplanned week and for another Workspace's plan of the same Monday. _AC-1, AC-2,
  AC-3_
- **int** `focus/application/list-weekly-plan-versions.int-spec.ts` (new, as
  `get-weekly-plan.int-spec.ts`): v1 → v2 → v3 through `SavePlanChanges` (v2 adds a Goal and
  re-allocates one; v3 drops a Goal and changes the order): three items, flags, stored allocations,
  `timeZone`; a read after v2 and one after v3 give v1 and v2 the same `number`, `confirmedAt`,
  `original`, set of `goalId` → `plannedAttention` and totals, v2 `current` `true` then `false`,
  and after v3 the `goals` of v1 and v2 in v3's order with the dropped Goal last; an order-only save leaves `version`, numbers and `confirmedAt`
  unchanged and re-orders every item's Goals; a Goal archived or Completed after confirm, or of an
  archived Project, shows the flag in every version holding it, allocations unchanged; a renamed Goal
  shows its new name in v1; a read writes nothing (`planRowsOf`, `weekRowsOf` equal before/after,
  also for an unplanned week); another Workspace's plan of the same Monday → `version: 0`, `[]`;
  a past finalized week (confirmed at clock `2026-03-11`, clock moved, `finalizeWeek`) is read.
  _AC-1..AC-5_
- **e2e** `test/focus-plan-versions.e2e-spec.ts` (new, as `focus-plan-read.e2e-spec.ts`): `POST`
  confirm then `PUT` at `version: 1` with a changed allocation, `GET` → `200`, `no-store`, `version:
2`, two items newest first with flags and ISO `confirmedAt`; an order-only `PUT` leaves the list's
  `version` and times and shows the new order in both items; a Goal removed in v2 is last in v1;
  no `priority` key anywhere; no plan → `200 { version: 0, items: [] }` with the week's
  `timeZone`, `weekRowsOf` unchanged; a second user's `GET` of the same Monday → empty; a past and a
  future Monday → `200`; non-Monday, non-date → `400`; no session → `401`. _AC-1..AC-4_
- **e2e** `test/openapi.e2e-spec.ts` (existing, extended): `listWeeklyPlanVersions` with `200`
  `WeeklyPlanVersionsResponseDto` carrying `no-store`, `400` and `401` `ApiError`; no drift
  against the generated client. _contract_

## Open points

- The number of versions of one week is unbounded (each substantive save adds one) and the read
  returns them all with their Goals (D-06-20); with at most 5 Goals each this is small for the
  expected users. If a week outgrows it, the epic gives it a page size (ADR-013 unpaged note).
- `insertPlanVersion`'s doc comment ("for tests of the read") may be reworded by the plan if it
  misleads; this story does not use it.
- Nothing is stored for display labels (A2); a rename shows in older versions by design (README
  History).

## Feedback addressed

| Finding | Change                                                                                                                                                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1      | AC-2 names the fields a later save never changes in an older item and those that may change (`current`, Goal order, live fields). The int test `list-weekly-plan-versions` asserts that set, and v3 drops a Goal and changes the order, so the order change is tested. The Out of scope line no longer says "identical". |
| F2      | The one-statement claim moved from AC-5 to Design → Persistence `findVersions`, as a REVIEW check. AC-5 keeps only the live Goal state. The repository int test no longer cites AC-5.                                                                                                                                    |
| F3      | WF-AC-35 is now cited in AC-2 only for "no priority returned" and is gone from AC-2's trace.                                                                                                                                                                                                                             |
