---
artifact_type: specification
story: US-06-09-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T21:56:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T21:50:20Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-09-api — Read last week's plan to carry it forward

## Summary

One protected read in `focus`, no write and no migration: `GET /focus/plans/{week}/carry-forward`
answers `200` with the Current version of the immediately preceding week's plan in the shape of
`WeeklyPlanResponseDto` (D-06-19), or `plan: null` when there is nothing to carry. The web builds
the client-only Carry Forward Draft from it (US-06-09-web).

## Acceptance criteria

- **AC-1** Given an asked week of the caller's Workspace that has no confirmed plan and is
  plannable (current week … current + 4), whose immediately preceding week has a confirmed plan,
  when I `GET /focus/plans/{week}/carry-forward`, then `200` `{ weekStart, timeZone, plan }` with
  `Cache-Control: no-store`: `weekStart` the preceding Monday, `timeZone` that week's zone, `plan`
  its Current version (`version`, `goals` in that plan's position order with the stored
  `plannedAttention`, totals). A Goal that an earlier version had and the Current dropped is not
  carried. _(WF-AC-21, 22; BR-021; FR-029; epic §2.2 17, 19, §4.1 carried order; D-06-11,
  D-06-13, D-06-19; R1–R3, R8)_
- **AC-2** Given the preceding week has no confirmed plan, then `plan: null`, with `weekStart` the
  preceding Monday and its `timeZone`, even when an older week has a plan. _(WF-AC-26; BR-021;
  epic §2.2 20, §9; D-06-19 C1; R4)_
- **AC-3** Given a carried Goal that is now Completed, archived, or of an archived Project, then
  its row has `completed`, `archived`, `project.archived` read live with `name` and
  `project { id, name }`, and the stored `plannedAttention`; the read refuses nothing. _(WF-AC-24;
  BR-021, BR-022; D-06-03; R5, R6)_
- **AC-4** Given any call of the read, then no plan, version, position or week row is created or
  changed, no `assertOpen` runs and no plan is confirmed. _(WF-AC-23; BR-021; R7)_
- **AC-5** Given the asked week already has a confirmed plan, or is past, or lies beyond the
  current week + 4, then `200` with `plan: null` (and `weekStart`, `timeZone` as in AC-2), never
  `409` or `422`. The current week and current + 4 are plannable; current − 1 and current + 5 are
  not. _(BR-021, FR-029, BR-020 D40; D-06-19 Q2; A1)_
- **AC-6** Given another Workspace has a plan for the preceding Monday, then my answer is
  `plan: null`; no `403`/`404`. Given no or an invalid session, then `401` (`session_invalid` /
  `session_expired`). Given an invalid `week` (`calendar_date` or `monday`), then `400
validation_failed` with `fieldErrors` `{ week: [code] }`. _(NFR-002; ADR-011; D-06-06; R10,
  R11)_

## Out of scope

Each Sources quote not met here, and why:

- The client-only Carry Forward Draft, the source-week/version banner, Start from Empty Plan,
  the warning badge and the disabled Confirm (Glossary Draft, Carry Forward Draft, FR-029 first
  and second bullets, epic §3 Draft, §4.2, WF-02, WF-12, WF-AC-25, §9 row 2, README Carry
  Forward): US-06-09-web. The refusal of an ineligible Goal at first confirm (BR-022, WF-AC-25):
  US-06-04-api.
- Searching older weeks (BR-021, epic §2.2 20): never done.
- Why nothing is carried is not said (A1); no computed warning flag (R5; as US-06-03-api C2).
- Plan read, history, order-only saves (BR-018, BR-020 D41 writes, BRD "Current Plan", "No
  Confirmed Plan"): US-06-03-api, US-06-07-api, US-06-10-api. Week boundaries, "today":
  `weeks` (ADR-014; ADR-006, ADR-017 met by `weekAfter`). Epic §8 EPIC-03 Goal IDs, ADR-012
  `version` write: unchanged.
- `module-map.md`, `api-patterns.md`: updated at acceptance.

## Design — api

### Endpoints

| Method | Path                                       | Auth                                  | Success                       |
| ------ | ------------------------------------------ | ------------------------------------- | ----------------------------- |
| GET    | `/api/v1/focus/plans/{week}/carry-forward` | `SessionGuard`, `@CurrentPrincipal()` | `200` `WeeklyPlanResponseDto` |

- In `FocusController`: `@Get('plans/:week/carry-forward')`, `@Header('Cache-Control',
'no-store')`, `NO_STORE` response header, `SESSION_CODES`, `operationId` `getCarryForward`,
  `@ApiOkResponse`, `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse` with `ApiErrorBody`.
  The description says `plan` is the preceding week's, null when nothing is carried.
- The client is regenerated (`pnpm --filter @archipelago/api openapi:generate`), never edited.

### Request DTO

`WeeklyPlanParamsDto` unchanged (`week`: `calendar_date`, `monday`). No query, no body.

### Response DTO

`WeeklyPlanResponseDto` reused unchanged (D-06-19): `weekStart` here is the **source** (preceding)
Monday, `plan.version` the source version; the web shows both as the source label and sends `0`
as the write's `version` (R13).

### Errors

| Status | Code                                 | When                     |
| ------ | ------------------------------------ | ------------------------ |
| 400    | `validation_failed`                  | AC-6, `fieldErrors.week` |
| 401    | `session_invalid`, `session_expired` | AC-6, `SessionGuard`     |

No `403`, `404`, `409`, `422` (ADR-011, D-06-19). A stored Goal or Project missing is an invariant
breach: plain `Error`, `500`, as `GetWeeklyPlan`.

### Authorization

`principal.userId` → `CallerWorkspace.of(userId, tx)` (ADR-011, pattern 08); no Workspace ID from
path, query or body. Both plan reads filter by `workspace_id`.

### Domain rules and module ownership

**`focus`** owns the rule (BR-021, BR-020 D40). Adds `application/get-carry-forward.ts`:
`GetCarryForward.execute({ userId, week }): Promise<WeeklyPlanRead>`, one `UnitOfWork.run`:

1. `CallerWorkspace.of(userId, tx)` → `workspaceId`.
2. `WeekCalendar.positionOf(workspaceId, week, tx)` and `PlanningRange.from(currentWeekStart)`;
   `source = WeekCalendar.weekAfter(week, -1)` (no date arithmetic in `focus`; ADR-017, D-06-08).
3. If `isPlannable(week, range)` is false → `stored = null`. Else `findCurrent({ workspaceId,
weekStart: week }, tx)`; if it returns a plan → `stored = null`. Else `stored =
findCurrent({ workspaceId, weekStart: source }, tx)`.
4. Return `WeeklyPlanAssembler.assemble({ caller, weekStart: source, stored }, tx)` (zone of the
   source week, live Goal summaries; skipped for `null`).

Only the source's Current version is read (R1, R3); no older week is queried (R4). `findCurrent`,
`positionOf`, `weekOf` and `summariesOf` only read: no `assertOpen`, no lock (AC-4). The
plannable test reuses `domain/planning-range.ts` `isPlannable`; no new domain function.

`focus.module.ts`: `provide(GetCarryForward, [UnitOfWork, CallerWorkspace, WeekCalendar,
PlanningRange, WeeklyPlanRepository, WeeklyPlanAssembler])`; the controller injects it. No change
to `goals`, `projects`, `weeks`, `workspaces`; dependencies unchanged (module map).

### Persistence

None: no model, migration or index change.

### Side effects

None.

### Shared vectors

None: no rule is mirrored by a web form (the read has no input beyond the path Monday).

## Tests (for plan and test stages)

Helpers: `createUserWithWorkspace`, `insertProject`, `insertGoal`, `seedGoals`, `planRowsOf`
(`weekly-plan-fixtures.ts`), `weekCaller` (`test/week-e2e.ts`), `FakeClock`,
`goal-references-fakes.ts`; a plan is seeded through `ConfirmFirstPlan` or
`PrismaWeeklyPlanRepository.createFirst`.

- **unit** `focus/application/get-carry-forward.spec.ts` (fakes, current Monday fixed by a fake
  `WeekCalendar`): plannable unplanned week with a source plan → assembler called with the source
  Monday and its stored plan; no source plan → `stored` null, `findCurrent` asked only for the
  asked week and the source; asked week planned **and its preceding week planned** → `stored`
  null and the source not read; asked Monday = current − 1, current, current + 4, current + 5,
  **each with a confirmed plan in the fake for its preceding Monday** (current − 2, current − 1,
  current + 3, current + 4) → carried only for the middle two, the other two `stored` null with
  `weekStart` the preceding Monday; the caller's Workspace reaches both `findCurrent` calls;
  nothing written. _AC-1, AC-2, AC-4, AC-5, AC-6_
- **int** `focus/application/get-carry-forward.int-spec.ts`: source plan `[c, a, b]` with
  version 2 dropping a Goal → only the Current's Goals in order, stored allocations; Completed,
  archived and archived-Project Goals (SQL) → live flags, rows unchanged; preceding week empty
  and the week before it planned → `plan: null`; another Workspace's plan for the source Monday →
  `plan: null`; after each call the four plan tables and `weeks` are unchanged. _AC-1..AC-4,
  AC-6_
- **e2e** `test/focus-carry-forward.e2e-spec.ts`: `200` with exact keys and `no-store` for a
  carried plan (`weekStart` the preceding Monday, Goals order, live names and flags, totals), for
  no source plan (`plan: null`, zone), for a `weekCaller` with a `Europe/Kyiv` entry (that zone);
  AC-5 cases, **each with a confirmed plan in the asked week's preceding week**, so only the scope
  rule can make `plan` null: asked week current + 1 planned with current planned; past week
  current − 1 with current − 2 planned (confirmed while `FakeClock` stood in that week, then
  `clock.set(START)`); current + 5 with current + 4 planned → `200`, `plan: null`, `weekStart` the
  preceding Monday; current + 4 with current + 3 planned carries; other Workspace → `plan: null`;
  `401`; `400` `week` codes; tables unchanged. _AC-1..AC-6_
- **e2e** `test/openapi.e2e-spec.ts` (existing, extended; drift check stays): `getCarryForward`:
  GET `/api/v1/focus/plans/{week}/carry-forward`, parameters exactly `week` in path, required;
  `200` → `WeeklyPlanResponseDto` with the `no-store` header; `400`, `401` → `ApiError`.
  _contract, AC-6_

## Open points

- The web cannot tell "no previous plan" from "not applicable" (A1); it calls the read only for
  an unplanned, plannable week, so the source label is shown only when `plan` is present.
- Pattern index entry (the carry-forward read) is added at acceptance.
- `week` = `0001-01-01`: `source` falls in year 0000; the answer is `200` `plan: null` (C1), not
  reachable from the web (spec-review F2); no change.

## Feedback addressed

| Finding          | Change                                                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)    | Tests → unit and e2e: every AC-5 case (planned, past, current + 5) now seeds a confirmed plan in the preceding week; `200`, `plan: null`, `weekStart` the preceding Monday kept. |
| F2 (non-blocker) | Named under Open points; no design change (C1).                                                                                                                                  |
