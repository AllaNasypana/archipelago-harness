---
artifact_type: specification
story: US-06-20-api
layer: api
version: 4
status: APPROVED
updated_at: 2026-12-17T12:44:56Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-17T12:32:59Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-17T12:40:05Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-17T12:43:37Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'R1: прибрати needsReview з planTotalsOf і оновити її тест; needsReviewOf — єдине місце правила. R2: в AC-4 уточнити, що після restore/reopen позначка зникає, лише якщо Goal знову активна в активному Project; Completed до початку тижня лишається причиною',
    }
---

# US-06-20-api — Mark a plan Needs Review for an inactive Goal

## Summary

The Current Plan of the current or a future week is marked Needs Review while it holds an inactive
Goal (archived, of an archived Project, or Completed), beside the existing total-below-100 reason.
`needsReview` becomes the overall mark; new fields name the reasons and the causing Goals. One pure
rule in `focus/domain/` decides it (US-06-21-api reuses it); it is derived on every read, nothing is
stored (BR-019 D44, BR-022, FR-028, D-06-29, C2).

## Acceptance criteria

The reasons are always listed in this one order: `'unallocated'` first, then `'inactive_goals'`.

- **AC-1** Given the Current version of the plan of the current or a future week holds an archived
  Goal, a Goal of an archived Project or a Completed Goal, when the plan is read, then
  `needsReview` is `true`, each such Goal has `causesNeedsReview: true` (the others `false`), and
  `needsReviewReasons` is `['inactive_goals']` when the total is 100, or
  `['unallocated', 'inactive_goals']` when it is below 100; `unallocated` keeps its share. Without
  such a Goal the reasons are `['unallocated']` below 100 and `[]` at 100 (`needsReview` ⇔ reasons
  non-empty). _(WF-AC-41, BR-019 D44, FR-028, PRJ-AC-027, GOAL-AC-31, C2)_
- **AC-2** Given a Completed Goal whose latest `completed` transition lies in [Monday 00:00, next
  Monday 00:00) of the plan's week in that week's timezone, then it is not a cause for that week's
  plan, also when it or its Project is archived since (Goal still Completed). A Goal completed before
  that week began, a Completed Goal with no `completed` transition, and a Goal reopened and then
  archived (or of an archived Project) are causes. A completion after the week, and a Goal completed
  in the week and completed again after it (judged by the latest), are causes too; these two exist
  only for a past week or a later clock, so only the domain unit test proves them (F4).
  _(WF-AC-42, BR-019 D44, BR-018, D-06-30, C1)_
- **AC-3** Given a plan of a past week, or a Version History item other than the Current version,
  then its `needsReview` follows the total only, `needsReviewReasons` is `['unallocated']` or `[]`
  and every Goal has `causesNeedsReview: false`; the `current` item of a current or future week is
  marked as in AC-1 and AC-2. _(WF-AC-41, BR-019 D44, D-06-20)_
- **AC-4** Given the Goal is removed by a new version, then the next read no longer marks the plan
  for it. Given the Goal or its Project is restored, or the Goal is reopened, then the next read no
  longer marks the plan for it only when the Goal is now Active (not archived, not Completed) in a
  Project that is not archived; a Goal still Completed after the restore, with its latest completion
  before the week or with none (C1), stays a cause (`RestoreGoal` keeps the status), and one
  completed in the plan's week stays exempt (AC-2). Reading writes nothing, changes no version,
  position or week row, takes no lock, and no column, table or migration is added. _(WF-AC-43,
  BR-019 D44, BR-022, C1)_
- **AC-5** Given every answer that carries a Current version (`GET /focus/plans/{week}`, the `201`
  of the first confirm, the `200` of a save, `GET .../carry-forward` judged as its source week,
  `GET .../versions` for its `current` item), then it carries the same `needsReview`,
  `needsReviewReasons` and per-Goal `causesNeedsReview`; Goals and completions are read in the
  caller's Workspace only, another Workspace's plan stays `plan: null` and a missing or foreign Goal
  stays an invariant breach. _(WF-AC-09, D-06-13, D-06-19, D-06-20, NFR-002, ADR-011)_

## Out of scope

- Any web change (US-06-20-web: reasons, highlighted rows; its "Not allocated" line must follow the
  total, not `needsReview`).
- What an archive or completion would affect (US-06-21-api, which reuses the domain rule); the Project
  archive cascade and its migration (US-06-22-api); telling a cascaded archive apart (US-06-23-api).
- The Goal's own lifecycle: no new transition, no backfill of `goal_transitions` (C1).
- Context quotes met elsewhere: BR-018 D22 zone fixing, ADR-006/-014/-017 stay as the existing
  `weeks` calls; analytics `PlanBaselines`/`WeekAttention` carry no mark and are untouched; the
  design README's visual rules belong to the web story.

## Design — api

### Endpoints

No new endpoint, no new status. The mark rides on the five existing routes, guarded as today:
`@UseGuards(SessionGuard)` + `@CurrentPrincipal()` from `identity/contracts`, Workspace through
`CallerWorkspace.of` (pattern 08): `GET /api/v1/focus/plans/{week}` (200),
`POST /api/v1/focus/plans/{week}` (201), `PUT /api/v1/focus/plans/{week}` (200),
`GET /api/v1/focus/plans/{week}/carry-forward` (200), `GET /api/v1/focus/plans/{week}/versions` (200).

### Request DTO

Unchanged.

### Response DTO

- `WeeklyPlanVersionResponseDto` (plan read, confirm, save, carry-forward) and the Version History
  item (via `SNAPSHOT_FIELDS`):
  - `needsReview`: boolean, **new meaning**, either reason; description "The plan needs a review:
    its total is below 100 or, in the current or a future week, it holds an inactive Goal (BR-019,
    D44); derived, not stored."
  - `needsReviewReasons` (new, required): array of enum `'unallocated' | 'inactive_goals'`
    (`@ApiProperty({ enum: [...], isArray: true })`; `enum` as the `locale` request fields,
    `isArray` new), order `unallocated` then `inactive_goals`, each at most
    once, `[]` when `needsReview` is false.
- `WeeklyPlanGoalResponseDto`: `causesNeedsReview` (new, required, boolean): this Goal makes the
  plan need a review under AC-1/AC-2; `false` outside the `current` plan of a current or future
  week. `completed`, `archived`, `project` stay the live flags.

`unallocated`, `totalPlannedAttention`, the other fields and all request shapes are unchanged
(C2). `SNAPSHOT_FIELDS` and `snapshotOf` gain `needsReviewReasons`; `rowOf` gains
`causesNeedsReview`. OpenAPI is generated from the decorators; `packages/api-client` is regenerated
(`pnpm --filter @archipelago/api openapi:generate`), never edited by hand (AGENTS.md §3.11, §5).

### Errors

None new; every existing status and code is unchanged (no new refusal: a retained inactive Goal does
not block a save, BR-022, D-06-17).

### Authorization

Unchanged (see Endpoints). The completion read is filtered by `workspace_id`; an ID of another
Workspace yields no row, and the existing `summariesOf` invariant error stays (ADR-011).

### Domain rules

Owner: `focus` (the `weeks` and `goals` modules own only the facts they supply).

- New `focus/domain/needs-review.ts`, pure, no Nest/Prisma/other-module imports:
  - `type NeedsReviewReason = 'unallocated' | 'inactive_goals'`
  - `type InactiveGoalFacts = { goalId: string; archived: boolean; projectArchived: boolean; completed: boolean; latestCompletedAt: Date | null }`
  - `inactiveGoalIdsOf(input: { appliesToWeek: boolean; week: { start: Date; end: Date } | null; goals: readonly InactiveGoalFacts[] }): string[]` — empty unless `appliesToWeek`. A Goal is inactive when `archived || projectArchived || completed`, **except** when `completed && latestCompletedAt !== null && week !== null && start <= latestCompletedAt < end` (AC-2; a reopened Goal has `completed: false`, so D-06-30 needs no extra case; null → not exempt, C1). Input order preserved.
  - `needsReviewOf(input: { totalPlannedAttention: number; inactiveGoalIds: readonly string[] }): { needsReview: boolean; needsReviewReasons: NeedsReviewReason[] }` — pushes `'unallocated'` when total < `MAX_TOTAL_PLANNED_ATTENTION`, **then** `'inactive_goals'` when `inactiveGoalIds` is non-empty; `needsReview` = reasons non-empty. The **only** place of the Needs Review rule, the total reason included.
- `focus/domain/weekly-plan.ts`: `planTotalsOf(allocations): { totalPlannedAttention: number; unallocated: number }` — `needsReview` removed, its doc comment no longer names Needs Review. The assembler composes `planTotalsOf` and `needsReviewOf`.
- `appliesToWeek` = the week's `kind` is `current` or `future` **and** the version is the Current
  one (R1).
- `week` = `{ start: dayBounds(weekStart).start, end: dayBounds(weekEnd).end }` from the `weeks`
  contract (the week's own zone, ADR-014, ADR-017); `null` and not fetched unless `appliesToWeek`
  and a Goal of the Current version is Completed.

### Application — `WeeklyPlanAssembler`

Decision (F3): **the assembler reads the position itself.** `assemble` and `assembleVersions`
call `WeekCalendar.positionOf(workspaceId, weekStart, tx)` once for the week they assemble, in
place of `weekOf` (it gives the same `timeZone` plus `kind` and `weekEnd`). No use case passes a
position: `GetCarryForward` holds the position of the asked week, not of its source, and one path
for all five answers is simpler than an optional input. `ConfirmFirstPlan` and `SavePlanChanges`
keep their own one `positionOf` call for the range check, so confirm and save read the timezone
history once more than today; their unit specs fake the assembler, so their `positionOf`
assertions stay as they are.

- `assemble`: `positionOf`; no plan → `{ weekStart, timeZone, plan: null }` (no Goal read);
  else one `summariesOf`, then — only when `appliesToWeek` and a Goal is Completed — one
  `GoalReferences.latestCompletionsOf` over the Completed Goal IDs and the two `dayBounds`; rows
  with `causesNeedsReview`; totals from `planTotalsOf` with `needsReview`/`needsReviewReasons`
  from `needsReviewOf`.
- `assembleVersions`: one `positionOf`, one `summariesOf` as today; the inactive-Goal rule only for
  the item with `current: true`; every other item gets `needsReviewOf` with no inactive Goal.
- Types: `PlanGoalRow` gains `causesNeedsReview: boolean`; the plan of `WeeklyPlanRead` and
  `PlanVersionRead` is `ReturnType<typeof planTotalsOf> & ReturnType<typeof needsReviewOf>`
  (`needsReview` now from `needsReviewOf`, plus `needsReviewReasons`).
- `GetCarryForward`, `GetWeeklyPlan`, `ListWeeklyPlanVersions`, `ConfirmFirstPlan`,
  `SavePlanChanges`: no code change.

### Persistence

No schema change, no migration. New `goals` contract read, no lock, Workspace-scoped:

- `GoalReferences.latestCompletionsOf(ref: { goalIds: string[]; caller: Caller }, tx): Promise<ReadonlyMap<string, Date>>` — only Goals that have a `completed` transition; `[]` input → no query; reachable through the exported `GoalReferences` of `goals/contracts`.
- `GoalRepository.latestCompletionsOf(goalIds, workspaceId, tx)` (abstract): one statement over `app.goal_transitions`, `kind = 'completed'`, `goal_id = ANY(...)`, `workspace_id`, `MAX(occurred_at)` grouped by Goal (index `(goal_id, occurred_at)`); implemented in `prisma-goal-repository.ts`.

### Side effects

None (read only; no outbox, no email).

### Shared vectors

None: no input validation rule is added, so no web form mirrors one (ADR-004).

## Tests

All dates as the existing focus tests: clock `2026-03-18`, current Monday `2026-03-16`, `UTC`.

### New

- **unit** `focus/domain/needs-review.spec.ts`: archived; archived Project; Completed before, in,
  after the week; Completed with no transition; Completed in the week then archived / Project
  archived (exempt); reopened then archived; completed in the week and again after it;
  `appliesToWeek: false`; `start` exempt, `end` not; a DST-week `start`/`end`; reason literals
  `[]`, `['unallocated']`, `['inactive_goals']`, `['unallocated', 'inactive_goals']`; the total
  bounds of `needsReviewOf` without inactive Goals (totals 1, 90, 99 → `['unallocated']`, 100 →
  `[]`); Goal or its Project restored with the Goal still Completed before the week or with no completion
  → cause, restored Active → not (AC-4). _AC-1..AC-4_
- **unit** `goals/application/goal-references.spec.ts` (extended): `latestCompletionsOf` passes
  the caller's `workspaceId`, `[]` → no repository call. _AC-5_
- **unit** `get-weekly-plan.spec.ts` / `list-weekly-plan-versions.spec.ts` (new cases): past kind →
  total only; current kind → causes; `latestCompletionsOf` and `dayBounds` not called without a
  Completed Goal; only the `current` item marked. _AC-1, AC-3_
- **int** `prisma-goal-repository.references.int-spec.ts`: `latestCompletionsOf` returns the latest
  of several completions, ignores `reopened`, drops another Workspace's Goal, absent without one. _AC-2, AC-5_
- **int** `get-weekly-plan.int-spec.ts` (new cases): a `completed` transition in the week
  (`insertGoalTransition`) → exempt, also after an archive of the Goal or its Project; one before
  the week → cause; past week → total only; removal by a save, restore of an archived Active Goal,
  reopen of a Goal completed before the week → no longer a cause; restore (`restoreGoal`) of an
  archived Goal completed before the week → still a cause; rows unchanged (`planRowsOf`,
  `weekRowsOf`). _AC-1, AC-2, AC-4_
- **e2e** `test/focus-plan-read.e2e-spec.ts`, `focus-plan-versions.e2e-spec.ts` (new cases):
  archive a Goal through the API → `['inactive_goals']` and the cause in the read, the confirm-equal
  body and the `current` item; an earlier item and a past week total only; a second user stays
  `plan: null`. _AC-1, AC-3, AC-5_
- **e2e** `test/focus-carry-forward.e2e-spec.ts` (changed cases, see below): the source is the
  current week, so its inactive Goals are causes in the carried body. _AC-5_

### Existing expectations that change (never loosened)

- `focus/domain/weekly-plan.spec.ts` "planTotalsOf …" `it.each`: the `needsReview` column and its
  key in the `toEqual` are removed (R1, owner); each of its totals (90, 100, 1, 99, 50+49) keeps its
  Needs Review expectation as a `needsReviewOf` case in `needs-review.spec.ts`, so no case is lost.

- `get-weekly-plan.spec.ts`, `list-weekly-plan-versions.spec.ts`: the `weeks` fake answers
  `positionOf` (kind `current` for `2026-03-16`) instead of `weekOf`; "answers plan null…" and
  "answers version 0…" assert `positionOf` called once; "reads the week of the caller Workspace…"
  and "asks the Workspace of the caller…" assert `positionOf` args `[WORKSPACE, WEEK]`. The
  `goalReferences` fake gains `latestCompletionsOf` (empty map) and the `weeks` fake `dayBounds`;
  each new fake pushes its `tx`, so the one-transaction assertions cover them.
  "merges the live Goal summaries…": g-2 (Completed, no completion) and g-3 (archived) get
  `causesNeedsReview: true`, g-1 `false`, reasons `['unallocated', 'inactive_goals']`; the
  totals `it.each` cases add `needsReviewReasons`.
- `get-carry-forward.spec.ts` "answers the Current plan of the preceding week…": source is past,
  so `needsReviewReasons: ['unallocated']`; the real `WeekCalendar` already answers `positionOf`.
- `confirm-first-plan.spec.ts`, `save-plan-changes.spec.ts`: the assembler is faked; only the
  typed `WeeklyPlanRead` fixture gains `needsReviewReasons` and `causesNeedsReview`. The
  `positionOf` once/`calls[0]` assertions stay as they are.
- `weekly-plan.response.dto.spec.ts`, `weekly-plan-versions.response.dto.spec.ts`: `row()` gains
  `causesNeedsReview`, the plans and `item()` gain `needsReviewReasons`; the deep-equal of
  "maps a plan to ISO UTC…" includes both; the exact key lists of "has exactly the keys…" gain
  `needsReviewReasons` (item) and `causesNeedsReview` (Goal row); a new case maps both through.
- `get-weekly-plan.int-spec.ts` "answers the live flags of a Completed…": the three Goals are
  causes (the Completed one has no transition, C1), `needsReview: true`,
  `needsReviewReasons: ['inactive_goals']`; the exact `underOld` row gains `causesNeedsReview: true`.
- `confirm-first-plan.int-spec.ts` "stores the plan, takes the week lock…": `row()` gains
  `causesNeedsReview: false`, the plan `needsReviewReasons: ['unallocated']`.
- `get-carry-forward.int-spec.ts` "answers the live flags…": the source is past, so the exact
  `underOld` row gains `causesNeedsReview: false`; "answers only the Goals…" may add
  `needsReviewReasons: ['unallocated']` to its `toMatchObject`.
- `list-weekly-plan-versions.int-spec.ts`: `stored()` adds `needsReviewReasons`; "shows a
  Completed, an archived and an archived-Project Goal…" asserts `causesNeedsReview` true on the
  `current` item only and `false` on v1.
- Completion through the use case or the API writes a `completed` transition at the test clock
  (`2026-03-18`, inside `2026-03-16`), so such a Goal is **exempt** (AC-2); only a raw `UPDATE`
  or `insertGoal({ status: 'completed' })` gives a Completed Goal without a transition (a cause, C1).
- `save-plan-changes.int-spec.ts` "keeps … retained ineligible Goals" (complete, archive, Project
  archive through `app.*`): its `toMatchObject` rows still pass; it adds `toComplete`
  `causesNeedsReview: false`, `toArchive` and `inArchivedProject` `true`, and
  `needsReviewReasons: ['unallocated', 'inactive_goals']` (total 80).
- `test/focus-plan-save.e2e-spec.ts`: "answers 200 with version 2 at the Clock time…" deep-equals
  the body, so its rows gain `causesNeedsReview: false` and the plan
  `needsReviewReasons: ['unallocated']`; "keeps a Completed, an archived and an archived-Project
  Goal in v2…" (complete through the API at `START`, in `W`) still passes and adds `toComplete`
  `false`, the two others `true`, reasons `['unallocated', 'inactive_goals']` (total 80).
- `test/focus-plan-independence.e2e-spec.ts` `stored()`: also drops `needsReview`,
  `needsReviewReasons` and `causesNeedsReview` (live, derived); stored rows still compared
  unchanged (AC-4).
- `test/focus-plans.e2e-spec.ts` "answers 201 with exactly the plan…" and
  `test/focus-plan-read.e2e-spec.ts` "answers the Current version with exactly its keys…" (week
  `W` = current, no inactive Goal): each row gains `causesNeedsReview: false`, the plan
  `needsReviewReasons: ['unallocated']` (total 90).
- `test/focus-carry-forward.e2e-spec.ts`: unlike the unit and int carry-forward specs, the source
  is `C` = `2026-03-16`, the **current** week under the clock `2026-03-18`, so the rule applies.
  "answers the preceding plan…": `a` (Completed by a raw `UPDATE`, no transition, C1) and `b`
  (archived) `causesNeedsReview: true`, `c` `false`,
  `needsReviewReasons: ['unallocated', 'inactive_goals']` (total 90); "a Goal under an archived
  Project…": `legacy` gains `causesNeedsReview: true` in the `goals` deep-equal.
- `test/focus-plans.e2e-spec.ts` (`PLAN_KEYS`, `ROW_KEYS`), `focus-plan-read.e2e-spec.ts`,
  `focus-carry-forward.e2e-spec.ts`, `focus-plan-versions.e2e-spec.ts` key lists, `openapi.e2e-spec.ts`
  property and `required` lists: gain `needsReviewReasons` and `causesNeedsReview`; OpenAPI lists
  the enum.
- Every `class FakeGoalRepository extends GoalRepository` (in `goals/application/*.spec.ts` and
  `test/support/`) gains a `latestCompletionsOf` stub; `test/support/goal-references-fakes.ts`
  answers it from a map for the specs that need it.

## Open points

- `weeks` already exposes `dayBounds`; no new `weeks` method is needed.
- Module map rows `focus` and `goals` (`needsReview` description, `latestCompletionsOf`) are updated
  at HUMAN_ACCEPTANCE (context Drift).
- F5, for the owner: until US-06-20-web lands, the delivered web shows "Not allocated 0%" for a 100%
  plan with an inactive Goal (`plan-table.tsx` reads `needsReview`). Both stories are in this epic,
  before the merge into `dev`; EPIC_REVIEW should check US-06-20-web is DONE.
- Web readers of `needsReview` (`get-weekly-plan.ts`, `plan-status-line.tsx`, `plan-table.tsx`,
  `plan-version-badges.tsx`, fixtures) are adapted by US-06-20-web after the client is regenerated.

## Feedback addressed

- **R1** (owner): `planTotalsOf` loses `needsReview` (Domain rules); `needsReviewOf` is the only
  place of the rule. Its test change is the first line of "Existing expectations that change"; the
  dropped Needs Review expectations move to `needs-review.spec.ts` (Tests → New). The assembler
  types take `needsReview` from `needsReviewOf`.
- **R2** (owner): AC-4 now says that after a restore or reopen the mark disappears only when the
  Goal is Active in a Project that is not archived; a restored Goal still Completed before the week
  (or without a completion, C1) stays a cause, also when its Project is the one restored; a Goal
  completed in the week stays exempt (AC-2). New unit and int cases name it (Tests → New).
