---
artifact_type: specification
story: US-06-21-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T08:47:06Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
feedback:
  - { at: 2026-12-19T08:46:21Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-21-api — Name the Goals and weeks an archive or a completion affects

## Summary

Three read-only endpoints in `focus` tell a confirmation dialog what Archive Project, Archive Goal
or Mark as Completed would do: how many Goals the Project archive takes, and which current or
future weeks' Current Plans would need a review afterwards (BR-019 D44, D45). The weeks come from
the one rule of US-06-20-api (`inactiveGoalIdsOf`) applied to the Goals' state after the action;
nothing is written, locked or versioned (D-06-29, D-06-31).

## Acceptance criteria

- **AC-1** Given a Project of mine, when I ask what archiving it affects, then `goalCount` is the
  number of its Goals not archived yet (Active or Completed, also those in no plan) and `weeks`
  lists, ascending, every current or future week whose Current Plan holds one of them as a cause
  of Needs Review after the archive (each Goal judged as of an archived Project, AC-2 exemption included).
  _(PRJ-AC-023, FR-015, BR-009 D43, D45, BR-019 D44, C3, C4)_
- **AC-2** Given a Goal of mine, when I ask what archiving it affects, then `weeks` lists every
  current or future week whose Current Plan holds it, as archived: a week is named also when the
  Goal already was a cause there (completed before the week, then archived, D-06-31); the week of
  its latest completion is not named while that completion stands; a Goal reopened since is named
  there (D-06-30). _(GOAL-AC-28, FR-020, BR-010 D45, WF-AC-42, D-06-30, D-06-31)_
- **AC-3** Given a Goal of mine, when I ask what completing it affects, then `weeks` lists every
  current or future week whose Current Plan holds it, as Completed, except the week its completion
  lies in (WF-AC-42). A Goal not Completed yet is completed "now", so the current week is exempt and
  only future weeks are named. A Goal already Completed keeps its latest recorded completion (A1):
  the current week is named too when that completion lies before the current week or is missing (no
  `completed` transition, US-06-20-api C1), and is not named when it lies in the current week.
  `staysInCurrentWeek` is `true` exactly when the Current Plan of the current week holds the Goal.
  _(GOAL-AC-23, FR-019, BR-010 D45, WF-AC-42, ADR-016 §4, A1)_
- **AC-4** Given nothing applies (no plan holds the Goal, the Project has no Goal left to archive,
  an archived Project), then the answer is `goalCount: 0` / `weeks: []` / `staysInCurrentWeek:
false`; weeks before the current one are never named, nor weeks after the fifth (the plannable
  range, EPIC-06 §2.1 decision 2, D40); the read refuses nothing for the state of the Project or Goal; it writes
  nothing, creates no week row, takes no lock and returns no `version`. _(BR-009 D45, WF-AC-41,
  C2, D45)_
- **AC-5** Given an ID that is not a UUID, then `400 validation_failed`; an unknown Project or Goal
  `404 project_not_found` / `404 goal_not_found`; one of another Workspace `403 forbidden` with no
  detail; no session `401`; a week or Goal of another Workspace never appears in an answer.
  _(NFR-002, ADR-008, ADR-011, C1)_

## Out of scope

- The dialogs and their texts (US-06-21-web, US-06-22-web); the cascade itself (US-06-22-api, until
  it ships Archive Project does not archive Goals and the read already describes D43); any change to
  the archive and complete actions, their refusals, locks or `version`.
- Context quotes met elsewhere: BR-011, BR-018 (week and zone from `weeks`, nothing recomputed),
  ADR-006/-014/-017 (`Clock`, `WeekCalendar`), ADR-013 (the answer is one object bounded by D40, not a
  list: no `limit`/`cursor`, as the aggregate of pattern 10), ADR-016 §4 (no transition is made).
- "Reads cannot be loaded" (FR-015, FR-019, FR-020) is a web rule: any non-2xx or network error
  blocks the confirmation there.

## Design — api

### Endpoints

All `GET /api/v1/focus/impact/…`, `@UseGuards(SessionGuard)`, `@CurrentPrincipal()`,
`@Header('Cache-Control', 'no-store')`, `200`, in `FocusController` (pattern 08, as the other reads):

| Route                                       | operationId               | Answer                            |
| ------------------------------------------- | ------------------------- | --------------------------------- |
| `/focus/impact/project-archive/{projectId}` | `getProjectArchiveImpact` | `ProjectArchiveImpactResponseDto` |
| `/focus/impact/goal-archive/{goalId}`       | `getGoalArchiveImpact`    | `GoalArchiveImpactResponseDto`    |
| `/focus/impact/goal-completion/{goalId}`    | `getGoalCompletionImpact` | `GoalCompletionImpactResponseDto` |

### Request DTO

Path only: `ImpactProjectParamsDto { projectId: string }` and `ImpactGoalParamsDto { goalId: string }`
(new, `focus/presentation`; `@IsUUID()`, `@ApiProperty({ format: 'uuid' })`; a malformed value is
`400 validation_failed` with `fieldErrors` on that field, as the other params DTOs). No query, no body.

### Response DTO

- `AffectedWeekResponseDto`: `weekStart` (Monday), `weekEnd` (Sunday), both `YYYY-MM-DD`
  (`format: 'date'`, ADR-006); `weekEnd` because the web computes no week boundary (ADR-014, D-06-24).
- `ProjectArchiveImpactResponseDto`: `goalCount` (integer ≥ 0), `weeks`.
- `GoalArchiveImpactResponseDto`: `weeks`.
- `GoalCompletionImpactResponseDto`: `weeks`, `staysInCurrentWeek` (boolean).
- `weeks` is `AffectedWeekResponseDto[]`, ascending by `weekStart`, at most 5, never null. Each DTO has
  a static `from(...)` as `ExpectedAttentionResponseDto`. `packages/api-client` is regenerated
  (`pnpm --filter @archipelago/api openapi:generate`), never edited by hand (AGENTS.md §3.11, §5).

### Errors

| Status | Code                                  | When                                             |
| ------ | ------------------------------------- | ------------------------------------------------ |
| 400    | `validation_failed`                   | path ID is not a UUID                            |
| 401    | `session_expired` / `session_invalid` | no valid session (existing guard)                |
| 403    | `forbidden`                           | the Project or Goal belongs to another Workspace |
| 404    | `project_not_found`                   | unknown Project (project routes)                 |
| 404    | `goal_not_found`                      | unknown Goal (goal routes)                       |

No `409`/`422`: the state of the Project or Goal refuses nothing (C2). The contracts throw
`WorkspaceResourceNotFoundError`; each `FocusController` route maps it to its own 404 code, as
`goals.controller.ts` does. Documented with
`ApiBadRequestResponse`, `ApiUnauthorizedResponse`, `ApiForbiddenResponse`, `ApiNotFoundResponse`.

### Authorization

Session, then `CallerWorkspace.of(userId, tx)`; the Project or Goal is loaded and checked by ID with
`assertWorkspaceResource` (load, 404, then 403, ADR-011) inside the contract reads below. Plans, Goals
and completions are read with the caller's `workspaceId` only.

### Domain rules

Owner `focus`. No new rule: `focus/domain/needs-review.ts` `inactiveGoalIdsOf` (US-06-20-api) is
called with `appliesToWeek: true` and the Goals' **after-action** facts; its result decides whether a
week is named (non-empty ⇒ named). Facts (`InactiveGoalFacts`) per action, `completed` and `projectArchived`
live from the contracts, `latestCompletedAt` from `latestCompletionsOf` (null with none):

| Action          | `archived` | `projectArchived`         | `completed` | `latestCompletedAt`                                          |
| --------------- | ---------- | ------------------------- | ----------- | ------------------------------------------------------------ |
| Archive Project | `false`    | `true`                    | live        | latest completion                                            |
| Archive Goal    | `true`     | live (not used by result) | live        | latest completion                                            |
| Complete Goal   | live       | live                      | `true`      | `Clock.now()`, or the recorded one if already Completed (A1) |

(`archived: false` + `projectArchived: true` for Archive Project makes each Goal inactive through its
Project, the exemption of a Goal completed in the week still applying, D-06-30.) A Goal reopened is
`completed: false`, so D-06-30 needs no branch here. Weeks are those of the plannable range
`PlanningRange.from(currentWeekStart)` (current week through `PLAN_HORIZON_WEEKS` after), Current
version only, so past weeks and earlier versions are never read (R1, R2). Archived Project in
Archive Project: no Goals, `goalCount: 0`, no weeks (nothing changes, ADR-016 §4, C2).

### Application — `focus`

- New `AffectedWeeks` (`application/affected-weeks.ts`; `WeekCalendar`, `GoalReferences`,
  `WeeklyPlanRepository`, `PlanningRange`): `weeksOf(input: { caller: Caller; goals: InactiveGoalFacts[] }, tx):
Promise<{ weeks: { weekStart: string; weekEnd: string }[]; planWeekStarts: string[]; currentWeekStart: string }>`.
  Steps: `currentWeek` (one history read) → range → `WeeklyPlanRepository.findCurrentContaining` for the
  Goal IDs (none → no query) → per returned week, the rule over the facts of the Goals it holds with
  `week = { start: dayBounds(weekStart).start, end: dayBounds(weekEnd).end }` (fetched only when a held
  Goal is Completed with a completion; zone of that week) → the weeks with a non-empty result, ascending,
  `weekEnd = weekEndOf(weekStart)`. `planWeekStarts` is every week the query returned (the
  completion's `staysInCurrentWeek` reads `currentWeekStart` in it).
- New use cases `GetProjectArchiveImpact`, `GetGoalArchiveImpact`, `GetGoalCompletionImpact`
  (`execute({ userId, projectId | goalId })`), each one `unitOfWork.run`: caller → contract read(s) → facts
  → `AffectedWeeks`. Project: `GoalReferences.unarchivedOfProject` (404/403 inside) →
  completions of its Completed Goals → `goalCount` = Goals returned. Goal: `refOf` (404/403) →
  `summariesOf` (live `completed`, `archived`, Project flag) → `latestCompletionsOf` when Completed.
  Completion takes `Clock.now()` once. `focus` imports no `projects`; wired in `focus.module.ts`
  with `provide(...)`.

### Persistence

No schema change, no migration, no lock. New reads:

- `WeeklyPlanRepository.findCurrentContaining(query: { workspaceId; goalIds: string[]; fromWeekStart; toWeekStart }, tx):
Promise<{ weekStart: string; goalIds: string[] }[]>` — abstract in `weekly-plan-repository.ts`,
  implemented in `prisma-weekly-plan-repository.ts` as one `$queryRaw`: `app.weekly_plans` joined to
  its version `number = p.version` and `weekly_plan_version_goals`, `workspace_id`, `week_start` between
  the bounds (inclusive), `goal_id = ANY(...)`, grouped by week, `ORDER BY week_start`; `week_start` as
  `to_char(..., 'YYYY-MM-DD')`.
- `GoalRepository.unarchivedOfProject(projectId, workspaceId, tx): Promise<{ id: string; completed: boolean }[]>`
  (abstract; `prisma-goal-repository.ts`): Goals of the Project with `archived = false`, any status,
  filtered by `workspace_id`.
- Contracts (the allowed direction `focus` → `goals` → `projects`, module map; C3):
  - `ProjectReferences.stateOf(ref: { projectId; caller }, tx): Promise<{ archived: boolean }>` — no lock,
    `projects.findById` + `assertWorkspaceResource` (`404` unknown, `403` foreign).
  - `GoalReferences.unarchivedOfProject(ref: { projectId; caller }, tx): Promise<{ goalId: string; completed: boolean }[]>`
    — `stateOf` first; `[]` when the Project is archived; else the repository read.
    Both are exported through the existing `contracts/index.ts` classes.
- Repositories gaining an abstract method: `WeeklyPlanRepository` (`findCurrentContaining`) and
  `GoalRepository` (`unarchivedOfProject`); `ProjectRepository` gains none (`stateOf` uses
  `findById`). Fakes that must stub the new method (throwing or returning `[]`):
  - `FakePlans extends WeeklyPlanRepository` in `focus/application/` `get-weekly-plan`,
    `list-weekly-plan-versions`, `get-carry-forward`, `confirm-first-plan`, `save-plan-changes`,
    `plan-baselines` `.spec.ts`.
  - `extends GoalRepository` in `goals/application/` `create-goal`, `update-goal`,
    `update-goal-progress`, `get-goal`, `list-goals`, `list-goal-progress-events`,
    `count-goals-by-project` `.spec.ts`, and `test/support/` `goal-references-fakes.ts`,
    `goal-status-unit.ts`, `goal-transition-unit.ts`.

### Side effects

None (read only; no outbox, no email, no log of plan or Goal contents, AGENTS.md §7).

### Shared vectors

None: no input validation rule a web form mirrors (ADR-004).

## Tests

Fixtures as US-06-20-api: clock `2026-03-18`, current Monday `2026-03-16`, `UTC`; `insertGoalTransition`;
plans through the plan repository or the confirm use case. A Goal completed through the API gets a
completion at the clock (exempt in the current week).

- **unit** `focus/application/affected-weeks.spec.ts` (new, real rule, faked ports): a Goal in plans of
  the current and the 3rd week named in order with `weekEnd`; none named without plans (no `dayBounds`,
  no completion read); a Completed-before-the-week Goal named also as archived (D-06-31); completed in
  the week not named, reopened then archived named (D-06-30); each week judged in its own zone; the
  range bounds passed to the repository are the current Monday and `weekAfter(…, 4)`; empty facts →
  no query. _AC-1..AC-4_
- **unit** `get-project-archive-impact.spec.ts`, `get-goal-archive-impact.spec.ts`,
  `get-goal-completion-impact.spec.ts` (new): facts per the Domain rules table (the facts passed to the
  rule); `goalCount`; an archived Project → 0 and no weeks; completion with "now" (clock); an already
  Completed Goal (A1) with its recorded completion in the current week (current week not named),
  before it (named) and with none (`latestCompletedAt: null`, named); `staysInCurrentWeek` true/false; one transaction;
  the caller's Workspace passed on; 404/403 from the contract surface unchanged. _AC-1..AC-5_
- **unit** `goals/application/goal-references.spec.ts` (extended): `unarchivedOfProject` asks
  `stateOf` first, returns `[]` for an archived Project without a repository call; passes the caller's
  `workspaceId`. `projects/application/project-references.spec.ts` (extended): `stateOf` 404, 403, state,
  no `findForShare`. _AC-4, AC-5_
- **unit** `presentation/impact-params.dto.spec.ts`, `impact.response.dto.spec.ts` (new): UUID accepted,
  non-UUID rejected; exact key lists and `from` mapping. _AC-5_
- **int** `prisma-weekly-plan-repository.int-spec.ts` (extended): `findCurrentContaining` reads the
  Current version only (a Goal removed in v2 is absent), bounds inclusive, ascending, ignores another
  Workspace's plan, only the asked Goals. _AC-1..AC-3, AC-5_
- **int** `prisma-goal-repository.references.int-spec.ts` (extended; `goal-references.int-spec.ts` for the
  contract): `unarchivedOfProject` omits archived Goals, keeps Completed, foreign Workspace → none; the
  contract answers 404/403 for an unknown/foreign Project. _AC-1, AC-5_
- **int** `focus/application/get-action-impact.int-spec.ts` (new, the three use cases): Project with an
  Active Goal in the current and a future plan, a Completed-this-week Goal (current week not named), a
  Goal completed before the week (named), a Goal in no plan (counted); Goal archive; completion of an Active Goal naming
  only the future week and `staysInCurrentWeek`; completion of a Goal already Completed before the week
  (transition dated earlier) and of one Completed with no transition (`insertGoal({ status: 'completed' })`)
  naming the current week too; a plan beyond the range or of a past week never named;
  all plan, week and Goal rows unchanged afterwards (`planRowsOf`, `weekRowsOf`). _AC-1..AC-4_
- **e2e** `test/focus-impact.e2e-spec.ts` (new): the three routes with a session: bodies, `no-store`,
  `401` without a session, `400`, `404` (both codes), `403` for a second user; the answer equals the
  weeks the plan read shows after the real action (archive the Goal through the API, read each plan:
  the archived Goal has `causesNeedsReview: true` exactly in the named weeks). _AC-1..AC-5_
- **e2e** `test/openapi.e2e-spec.ts` (extended): the three paths, operation IDs and response properties.

## Open points

- `AffectedWeeks` and `WeeklyPlanAssembler` both turn a week into `{ start, end }` instants (two
  `dayBounds` calls); the plan may extract one small helper beside the assembler instead of repeating it.
- `staysInCurrentWeek` is plan membership only, as the story says: for an already Completed Goal it can
  be `true` while the current week is also in `weeks` (AC-3); the web shows the dialog only where
  Complete is offered.
- Module map rows `focus`, `goals`, `projects` gain the new reads at HUMAN_ACCEPTANCE (context Drift).

## Feedback addressed

- **F1** AC-3 now names the current week for an already Completed Goal whose latest completion is
  before the week or missing, and not when it lies in the week; unit and int cases added.
- **F2** Persistence names the repositories that gain a method (`ProjectRepository` none) and every
  fake to stub: the six `FakePlans` and the ten `GoalRepository` fakes incl. `test/support/`.
- **F3** AC-4 cites EPIC-06 §2.1 decision 2 for D40. **F4** e2e asserts the Goal's
  `causesNeedsReview` per week. **F5** AC-1 reworded. **F6** Errors places the 404 mapping.
