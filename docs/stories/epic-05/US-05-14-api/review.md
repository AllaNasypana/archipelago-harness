---
artifact_type: review
story: US-05-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T16:21:47Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/implementation.md, version: 1 }
verdict: PASS
---

# US-05-14-api — Review

## Verdict

PASS. Every check passes, every AC has a passing test, and the diff matches spec and plan. There are no blocking findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files Prettier-clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 132 files / 3057 tests; web 585 files; api lint 0 warnings (the 3 web lint warnings are in files outside the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 81 files, 819 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 46 files, 1068 passed (includes the OpenAPI drift check) |
| `node scripts/pattern-check.mjs 587742a` | 0 | nothing found; 21 files checked for comment width |
| plan → Checks: `git status packages/api-client` | — | only `openapi.json` and `src/generated/types.gen.ts`, both regenerated (no hand edits) |

Test hashes: all 13 files match `tests.md` → Test file hashes. `implementation.md` lists no Test repairs and none were needed.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `GR.spec.ts` "refuses a Completed, non-archived Goal before any date check or history" (log stops at `findForShare`); `contributions-update.e2e` "answers 409 goal_completed … Note-only edit included" (Note-only body matches the seeded date and 15 min; row and `GET /api/v1/workspace/revision` unchanged; the revision path and `revision` field were checked against `workspace.controller.ts`) | yes |
| AC-2 | `delete-contribution.int-spec` "refuses a Completed Goal … row stays"; `contributions-delete.e2e` "answers 409 goal_completed … revision is the same" | yes |
| AC-3 | unit `it.each` adds "Project archived and Goal Completed" and keeps "archived Completed Goal"; int delete "archived reasons and the finalized week before a Completed Goal"; e2e update `on a Completed Goal` (date_in_future, both week_finalized, project_archived, goal_archived, goal_completed over goal_not_active_on_date and stale_write, 403 foreign); e2e delete `on a Completed Goal` (week_finalized, project_archived, goal_archived, 404 for a deleted ID, 403 foreign); race int (b): waits on the lock, then `GoalCompletedError` after COMMIT | yes |
| AC-4 | `GR.spec.ts` and `GR.int-spec.ts` Reopened-Goal cases (422 on a day Completed all day; accepted on an Active date; pre-creation waiver; date null with no date check); lifecycle e2e scenario 4 (409 ×2, then Reopen → 200 and 204); `goals-progress-independence.e2e` on an Active Goal at 100%; `contributions-create.e2e` 409 `goal_completed` and repeat 200, unchanged and green | yes |
| AC-5 | `prisma-goal-repository.references.int-spec` (4 combinations); `GR.spec.ts` `summariesOf`; `list-contributions.spec`; `contributions-list.e2e` (exact `goal` shape, flags, archived and Completed); `openapi.e2e` (`ContributionGoalDto` requires `completed` as a boolean; Project DTO unchanged; `goal_completed` among the PATCH/DELETE 409 codes; drift) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Correctness (test) | `apps/api/test/contributions-lifecycle.e2e-spec.ts:203` | Scenario 4 no longer checks the bystander Workspace around the two refused calls. It still checks it around the calls after Reopen. The refused calls write nothing, and the Goal and Contribution snapshots prove that, so the risk is low. | Optional: take `other()` before the refused calls too. |

Boundaries: `contributions` imports only `goals/contracts`. `GoalSummary` stays a plain read model. The SQL reads only `app.goals`, scoped to the Workspace. There is no Prisma type in a DTO, and no new transaction or lock: the lock order `lockOfChild` → Goal `FOR SHARE` is unchanged (§1). `ContributionGate` is the only caller of `lockForExisting`, and no reference to `refuseCompleted` is left.

Security: authorization is unchanged. `assertWorkspaceResource` still runs before any lock, which the 403 e2e tests prove. Nothing new is logged, and no secret is in the diff.

Patterns: §1, §3, §7 (OpenAPI generated from decorators, client regenerated, drift test green), §8 and §10 hold, and so does every row of plan → Patterns.

Readability: the flag is gone and the rule lives in one line of `lock`. The JSDoc on `lockForExisting`, `UpdateContribution.execute` and `DeleteContribution` now names D-05-16 and D-05-26.

## Promote

Patterns (`apps/api/docs/patterns/`): none.

- **P1** — `docs/architecture/module-map.md`, `goals` contract bullet (line 33). Replace "and refuse Project archived → Goal archived → Completed (new only) → not Active" with "and refuse Project archived → Goal archived → Completed (new and existing, D-05-16, D-05-26) → not Active". Replace "`summariesOf` reads a page's Goals' id, name, archived and their Project" with "`summariesOf` reads a page's Goals' id, name, archived and Completed flags and their Project" (spec-review F3).
- **P2** — `docs/architecture/module-map.md`, `contributions` module row (line 22). Replace "refusal orders: D-04-24, D-04-30, D-04-31" with "refusal orders: D-04-24, D-04-30, D-04-31; a Completed Goal refuses Edit and Delete (D-05-16, D-05-26)", and add `D-05-16` to the row's references column. Status stays `delivered`.
- **P3** — C1 amendment of the texts D-05-16 supersedes. It is owned by this story, and the owner writes the wording, since no stage writes `docs/product/` or `docs/epics/`:
  - BRD BR-014 (cont., D24) and §8.6 D24: replace "Edit and delete stay allowed" with "an existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen".
  - BRD FR-024 and FR-025: add "or for a Completed Goal" to the blocked cases.
  - EPIC-04 §3 Edit and §3 Delete: add the bullet "Block if its current Goal is Completed; Reopen first".
  - EPIC-04 CON-AC-26: add "Completed Goal" to the blocking states, or add a new AC for it.
  - EPIC-04 Q-04-2 ("Allowed" → "Not allowed, D-05-16"), §13 item 6, and a revision log entry.
  - `docs/stories/epic-04/decisions.md`: in D-04-20, "(creating only, BR-014 D24)" becomes "(D-05-16: Create, Edit and Delete)"; in D-04-31, "a Completed Goal does not block, BR-014 D24" becomes "→ `409 goal_completed` (D-05-16)".

## For the human

- What to look at: `apps/api/src/modules/goals/application/goal-references.ts`. The private `lock` refuses Completed for both callers, and `lockForNew` and `lockForExisting` are now identical except for the type of `date` (plan → Decisions).
- Until P3 is applied, the BRD and EPIC-04 still say Edit and Delete of a Completed Goal's Contribution are allowed. Each later CONTEXT of the epic will meet that conflict.
- Web follow-up: `goal.completed` is now required in the generated client, and the web typecheck passed. US-05-17/18/19-web should show such rows read-only and map `goal_completed` on Edit and Delete.
- Deferred to the epic's verification pass: none (`tests.md` has no Deferred manual checks).
