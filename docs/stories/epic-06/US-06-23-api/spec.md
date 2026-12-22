---
artifact_type: specification
story: US-06-23-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T21:31:35Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-19T21:31:01Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-23-api — Tell a Goal archived with its Project from one archived on its own

## Summary

The Goal details shape (D-03-17) gains a required boolean `archivedWithProject`, filled from the
stored `goals.archived_with_project` (US-06-22-api). `GET /goals/:id`, the `GET /goals` items and the
answers of Edit, Archive, Restore, Complete, Reopen and Progress carry it; Create's base shape
(D-03-15) does not (C2). Read-only: no write, refusal, migration or Workspace rule changes.

## Acceptance criteria

- **AC-1** Given a Goal archived together with its Project (through `POST /projects/:id/archive`),
  when it is read through `GET /goals/:id` or a `GET /goals` item, or answered by a single-Goal
  call that is a repeat with no write (Archive Goal; Complete of a Completed Goal; Reopen of an
  Active one; ADR-016 §4), then `archived: true` and `archivedWithProject: true`, the `200` answer
  included. _(BR-011, BR-009 D43, GOAL-AC-35, D-03-17, C1, C2)_
- **AC-2** Given a Goal archived on its own (Archive Goal) before its Project was archived, or under
  an Active Project, then it reads `archived: true`, `archivedWithProject: false`; a Goal that is not
  archived reads `archived: false`, `archivedWithProject: false`. _(BR-011, GOAL-AC-34, C1, R2, R5)_
- **AC-3** Given Restore Project, then the Goal archived with it reads `archived: false`,
  `archivedWithProject: false`; a Goal archived on its own still reads `archived: true`,
  `archivedWithProject: false`, and Restore Goal then answers `200` with `archived: false`,
  `archivedWithProject: false`. _(BR-011, BR-009 D43, GOAL-AC-35, FR-015, R3, R4)_
- **AC-4** Every answer with the Goal details shape carries the field, and no other answer does: the
  answers of Edit, Archive, Restore, Complete, Reopen and Progress have it, with the value of the
  stored mark after the call: an Archive Goal that archives and a Restore Goal that restores answer
  `false`; a repeat with no write answers the stored mark (`true` for a Goal archived with its
  Project, AC-1). Create's `201` body has no `archivedWithProject` key. _(D-03-17, D-03-15, C2)_
- **AC-5** Workspace scoping is unchanged: a Goal of another Workspace is `403 forbidden` on
  `GET /goals/:id`, an unknown ID `404 goal_not_found`, neither with Goal data; `GET /goals` lists
  only the caller's Workspace's Goals. _(NFR-002, ADR-011, R7)_

## Out of scope

- Any write, refusal, migration or the mark's maintenance: US-06-22-api. Refusals stay (D-06-28, R6).
- Contributions rows, `focus` and `analytics` reads (R8); Create's response shape (D-03-15).
- Web banner and `apps/web/src/lib/api/get-goal.ts`: US-06-23-web (a new required property does not
  break web typecheck, R10). BR-009, FR-015 and FR-020 texts need no change in this read-only story.

## Design — api

### Endpoints

No new endpoint, path, `operationId` or status. Changed responses (all `SessionGuard`, Bearer; success
status as today): `GET /goals/{id}` (`GoalReadResponseDto`), `GET /goals` (`GoalPageResponseDto`
items), `PATCH /goals/{id}`, `POST /goals/{id}/archive`, `/restore`, `/complete`, `/reopen`,
`PATCH /goals/{id}/progress` (`GoalDetailsResponseDto`).

### Request / response DTO

| DTO / view                                          | Change                                                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `GoalView` (`goals/application/goal-repository.ts`) | adds `archivedWithProject: boolean`; every projection that builds it fills it                                  |
| `GoalResponseDto` (Create, D-03-15)                 | unchanged: no property, no schema change; its `from` must not copy the view's new field (AC-4)                 |
| `GoalDetailsResponseDto`                            | adds `@ApiProperty({ description }) archivedWithProject!: boolean`, required; its `from` sets it from the view |
| `GoalReadResponseDto`, `GoalPageResponseDto` items  | inherit it from `GoalDetailsResponseDto`                                                                       |

Description (OpenAPI, one line): `true` only for a Goal archived together with its Project (restored
by Restore Project); `false` for one archived on its own and for one not archived. Three readings
with `archived`: not archived `false/false`, on its own `true/false`, with its Project `true/true`.

### Errors

None new. `404 goal_not_found`, `403 forbidden`, `400`, `401` as today (ADR-008, ADR-011).

### Authorization

Unchanged: `GetGoal` loads by ID then `assertWorkspaceResource`; `ListGoals` filters by
`workspace_id` (R7). The field adds no other read path.

### Domain rules

Owner `goals`. The mark is read, never derived or written here (R1): no join on `projects`, no
`GetGoal` or `ListGoals` logic. The CHECK `goals_archived_with_project_check` (US-06-22-api) makes
`archivedWithProject` imply `archived`.

### Persistence

No schema change, no migration. `PrismaGoalRepository` (`prisma-goal-repository.ts`) reads
`archived_with_project AS archived_with_project` beside `archived_at IS NOT NULL AS archived` in
`goalColumns` (RETURNING of Progress and of the single-Goal transitions), `findById`, `list`,
`update` and `create` RETURNING; `GoalRow` and `toGoalView` map it. Every use case that builds a
`GoalDetailsView` spreads the repository's `GoalView`, so none needs a change beyond the type.
OpenAPI and `packages/api-client` are regenerated (`pnpm --filter @archipelago/api openapi:generate`),
and the committed `openapi.json` shows the property in `GoalDetailsResponseDto` and
`GoalReadResponseDto` and not in `GoalResponseDto`.

### Side effects

None. No log line, outbox event or email is added (R9).

### Shared vectors

None: no validation rule.

## Tests

| Case                                                      | Level | The test asserts                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1                                                      | e2e   | seed an Active Project with an Active Goal; `POST /projects/:id/archive`; `GET /goals/:id` and the `GET /goals?view=archived` item show `archived: true`, `archivedWithProject: true` (extend `test/goals-get.e2e-spec.ts`, `test/goals-list.e2e-spec.ts`)                                                                                                               |
| AC-1: repeat answers                                      | e2e   | after `POST /projects/:id/archive` (Goal A Active, Goal C Completed): `POST /goals/A/archive` and `POST /goals/C/archive` answer `200`, `POST /goals/C/complete` answers `200`, `POST /goals/A/reopen` answers `200`, each body `archived: true`, `archivedWithProject: true`, and the row is unchanged (`project-archiving.e2e-spec.ts` or `goals-archive.e2e-spec.ts`) |
| AC-2: own Archive, then Project Archive                   | e2e   | Goal archived by `POST /goals/:id/archive`, then its Project archived: `GET` shows `true/false`                                                                                                                                                                                                                                                                          |
| AC-2: Archived Goal under an Active Project, not archived | e2e   | existing `goals-get.e2e-spec.ts` "answers an Archived Goal with archived true and its own status" gains `archivedWithProject: false`; an Active Goal reads `false/false`; the existing seeded test "answers a Goal under an Archived Project with archived false and project.archived true" only gains the key (a state D43 removes; not an AC case)                     |
| AC-3                                                      | e2e   | archive Project (Goal A archived with it, Goal B archived on its own earlier); restore Project: `GET` A `false/false`, B `true/false`; `POST /goals/B/restore` answers `200`, `false/false` (`test/goals-restore.e2e-spec.ts` or `project-archiving.e2e-spec.ts`)                                                                                                        |
| AC-4: each mutation                                       | e2e   | the existing whole-body `toEqual` of `goals-update`, `goals-archive`, `goals-restore`, `goals-complete`, `goals-reopen`, `goals-progress`, `goals-get`, `goals-list` e2e specs gain the field with the stored value; `goals-archive` also asserts the row's `archived_with_project` equals the body value                                                                |
| AC-4: Create                                              | e2e   | `goals-create.e2e-spec.ts` body `toEqual` unchanged: no `archivedWithProject` key                                                                                                                                                                                                                                                                                        |
| AC-4: mapping                                             | int   | `PrismaGoalRepository.findById`, `list` and a transition RETURNING map a marked row to `true` and an unmarked one to `false` (`prisma-goal-repository.archive-with-project.int-spec.ts` or `prisma-goal-repository.transition.int-spec.ts`)                                                                                                                              |
| AC-5                                                      | e2e   | existing `goals-get.e2e-spec.ts` 403 / 404 tests unchanged and passing; `goals-list` of another Workspace's Goals lists none                                                                                                                                                                                                                                             |
| OpenAPI                                                   | e2e   | `test/openapi.e2e-spec.ts` passes; the schema has a required boolean `archivedWithProject` in `GoalDetailsResponseDto` and `GoalReadResponseDto` and none in `GoalResponseDto`                                                                                                                                                                                           |

## Feedback addressed

| Finding           | Change                                                                                                                                                                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)     | AC-1 covers the repeat answers (Archive Goal, Complete of a Completed Goal, Reopen of an Active one) of a Goal archived with its Project: `200`, `true/true`. AC-4: the value is the stored mark after the call; `false` only when Archive or Restore writes. New Tests row "AC-1: repeat answers" (e2e). |
| F2 (non-blocking) | Option (a): the seeded "not archived Goal under an archived Project" left AC-2; the existing test only gains the key (Tests, AC-2 row).                                                                                                                                                                   |

## Open points

- PLANNING lists every e2e and int spec whose whole-body `toEqual`, or whose fake `GoalView`
  (`test/support/goal-references-fakes.ts`, `list-goals.int-spec.ts`), gains the property, and picks
  how `GoalResponseDto.from` leaves the field out for Create.
- `create` RETURNING may select the column or set `false` in `toGoalView`; either is unobservable
  since Create's body has no key.
