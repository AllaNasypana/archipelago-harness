---
artifact_type: specification
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:40:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/clarification.md, version: 1 }
---

# US-03-12-api — Report a Goal as Overdue

## Summary

`GET /api/v1/goals/:id` gains a required `overdue: boolean`. It is computed on read from the
Goal's own status, archive flag and Deadline against "today" from the `weeks` contract. Nothing
is written; list items and mutation responses stay as they are (D-03-34).

## Acceptance criteria

- **AC-1** Given my Active, non-archived Goal whose Deadline is before today in my Workspace's
  timezone, when I read it by ID, then `overdue` is `true`, also when its Project is archived.
  _(FR-021, D13, D-03-34, C2, BR-009)_
- **AC-2** Given a Goal whose Deadline is today, in the future or `null`, or a Completed Goal, or
  an archived Goal (also with a past Deadline), when I read it by ID, then `overdue` is `false`;
  the field is always present, never `null`. _(FR-021, D13, C1)_
- **AC-3** Given an Overdue Goal, when I read it (any number of times), then the stored status,
  `archived_at` and `version` are unchanged, and the response `status`, `archived` and `version`
  equal the stored values. _(GOAL-AC-38, ADR-012)_
- **AC-4** Given a fake `Clock` one minute before and one minute after local midnight in a
  non-UTC zone (east and west of UTC) and a Goal with Deadline = the local date before midnight,
  then `overdue` is `false` before midnight and `true` after, "today" being the `weeks` contract's.
  _(ADR-014, ADR-006, ADR-017)_
- **AC-5** Given the list `GET /goals` and each single-Goal mutation response, then they carry no
  `overdue` field, and their OpenAPI schemas are unchanged. _(D-03-34)_
- **AC-6** Given another Workspace's Goal or an unknown ID, then `GET /goals/:id` still answers
  `403 forbidden` / `404 goal_not_found` in the same order, before any "today" is read. _(ADR-011,
  NFR-002, GOAL-AC-39)_
- **AC-7** Given a Workspace with no timezone entry owning now, then the read fails with
  `500 internal_error` and no fallback zone is used. _(US-03-11-api AC-7, ADR-008)_

## Out of scope

- `overdue` on list items and mutation responses (D-03-34); amends D-03-17 and D-03-22 for this
  field only.
- Showing Overdue in the web (US-03-12-web); the web never computes it (ADR-014).
- Any write, event or job when a Goal becomes Overdue (GOAL-AC-38).
- No web-facing validation: the endpoint has no new input, so no shared vectors.
- Context quotes not met here: BR-018, FR-008, D-03-33 are implemented by `weeks` (US-03-11-api);
  this story only calls its contract.

## Design — api

| Section        | Content                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints      | `GET /api/v1/goals/:id`, `SessionGuard`, `200`; operationId `getGoal` unchanged; path, guard and error decorators unchanged. Only the `@ApiOkResponse` type changes to the new DTO.                                                                                                                                                                                                                                               |
| Request DTO    | None new (`GoalIdParamDto` unchanged).                                                                                                                                                                                                                                                                                                                                                                                            |
| Response DTO   | New `GoalReadResponseDto extends GoalDetailsResponseDto` in `presentation/goal.response.dto.ts`: adds `@ApiProperty() overdue!: boolean` (required, non-null); `static override from(view: GoalReadView)` copies `GoalDetailsResponseDto.from(view)` plus `overdue`. `GoalResponseDto` / `GoalDetailsResponseDto` unchanged, so list and mutation schemas are unchanged (AC-5). Used only by the `get` handler of the controller. |
| Errors         | No new code. `404 goal_not_found`, `403 forbidden`, `401` as today; missing timezone entry → plain `Error` from `WeekCalendar.today` → `500 internal_error` (ADR-008), not caught in the controller.                                                                                                                                                                                                                              |
| Authorization  | Unchanged: `CallerWorkspace.of` → `findById` → `assertWorkspaceResource` (ADR-011) run first; "today" is read only after it passes (AC-6). The flag adds no access path.                                                                                                                                                                                                                                                          |
| Domain rules   | Owner `goals`. New pure `isOverdue(goal: { status; archived; deadline }, today: string): boolean` in `goals/domain/overdue.ts`: `status === 'active' && !archived && deadline !== null && deadline < today` (`YYYY-MM-DD` string comparison, a calendar-date comparison, no timezone arithmetic; ADR-006, ADR-017). The parent Project's archive state is not an input (C2).                                                      |
| Use case       | `GetGoal` gains a `WeekCalendar` constructor dependency (last) and returns `GoalReadView = GoalDetailsView & { overdue: boolean }` (type in `application/`). Inside the same Unit of Work after the scoping assert and `summaryOf`: `today = await weekCalendar.today(workspaceId, tx)`; `overdue = isOverdue(goal, today)`. No `Clock` or `new Date()` in `goals` for this read; no `Temporal`.                                  |
| Module wiring  | `GoalsModule` imports `WeeksModule` (one way; `weeks` does not import `goals`) and adds `WeekCalendar` to `provide(GetGoal, [...])`. `test/support/goals-test-module.ts` is updated accordingly. No other use case changes.                                                                                                                                                                                                       |
| Persistence    | None: no schema, migration, index or write. Read-only (AC-3).                                                                                                                                                                                                                                                                                                                                                                     |
| Side effects   | None.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Shared vectors | None (no input rule mirrored by web).                                                                                                                                                                                                                                                                                                                                                                                             |

### Test notes (for the plan; apps/api/docs/patterns/03-tests.md)

- Unit `domain/overdue.spec.ts`: active past → true; deadline = today, future, null → false;
  completed past → false; archived past → false; completed + archived → false (AC-1, AC-2).
- Unit `application/get-goal.spec.ts` (extend): fake `WeekCalendar` stubbing `today`; parent
  archived Project + past Deadline → `true` (AC-1); scoping errors thrown before `today` is called
  (AC-6); error from `today` propagates (AC-7).
- AC-4: unit test with the real `WeekCalendar`, fake `Clock` and in-memory history (reuse the
  instants of `weeks/application/week-calendar.spec.ts`), driven through `GetGoal`.
- Integration/e2e on the test database: `GET /goals/:id` of an Overdue Goal returns
  `overdue: true`; stored row (status, `archived_at`, `version`) unchanged after the read (AC-3);
  a list response and one mutation response have no `overdue` key (AC-5).
- Generated OpenAPI: `getGoal` response schema has required boolean `overdue`; list and mutation
  schemas have none (AC-5). `packages/api-client` regenerated from it, never edited by hand.

## Open points

- `docs/architecture/module-map.md` lists `goals (progress)` as a dependent of `weeks`; widen it to
  `goals` (Overdue is a second use; epic §7, D-03-03) when promoting at HUMAN_ACCEPTANCE.
- Epic text "profile timezone" is the timezone of the current week's entry (ADR-014, BR-018);
  they differ only in the week after a timezone change. BR-018 wins; no change needed.
