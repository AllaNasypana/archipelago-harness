---
artifact_type: review
story: US-06-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T09:18:50Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
verdict: PASS
---

# US-06-21-api — Review

## Verdict

PASS — every check is green, each AC has passing unit, int and e2e tests, the 30 test files match
their `tests.md` hashes (no repairs), and the diff follows the spec, the plan and patterns 03, 07,
08 and 10; one non-blocking finding (N1) is left for the human.

## Checks

Base `1b8ff0e`, `pnpm db:up` running, commands run one after the other from the repo root.

| Command                                          | Exit | Result                                                                                                                                                                               |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                                                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                            |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                                                                                                         |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (5 cached); api unit 165 files, 3710 passed; web 665 files, 12313 passed; api lint 0 warnings, 0 errors; `@archipelago/api-client:typecheck` ran (cache miss) and passed |
| `pnpm --filter @archipelago/api test:int`        | 0    | 98 files, 1033 passed                                                                                                                                                                |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 56 files, 1343 passed (incl. the `openapi.e2e-spec.ts` drift check)                                                                                                                  |
| `node scripts/pattern-check.mjs 1b8ff0e`         | 0    | nothing found; 44 files checked for comment width                                                                                                                                    |

Web lint prints two existing warnings (`_goal`, `_project`) in files outside the diff. Plan →
Checks `openapi:generate` was not re-run (it writes `packages/api-client`); the e2e drift check
proves the committed client matches the decorators, and the generated files show only additions.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                              | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `affected-weeks.spec`, `get-project-archive-impact.spec`, `goal-references.spec`/`.int-spec`, `prisma-goal-repository.references.int-spec`, `get-action-impact.int-spec`, `focus-impact.e2e-spec` (count incl. Goals in no plan, weeks ascending) | yes     |
| AC-2 | `affected-weeks.spec` (D-06-30, D-06-31), `get-goal-archive-impact.spec`, `get-action-impact.int-spec`, e2e (answer equals `causesNeedsReview` weeks after the real archive, completed-in-week exemption)                                         | yes     |
| AC-3 | `get-goal-completion-impact.spec` (now, A1 in/before/no completion, `staysInCurrentWeek`), `get-action-impact.int-spec`, e2e (equals the plan read after the real completion)                                                                     | yes     |
| AC-4 | `affected-weeks.spec` (range bounds, no query on empty facts), `impact.response.dto.spec`, `get-action-impact.int-spec` (past and beyond-range plans, rows unchanged), e2e (empty answers, no write, no `version`)                                | yes     |
| AC-5 | `impact-params.dto.spec`, `project-references.spec`, `prisma-weekly-plan-repository.int-spec` (other Workspace), e2e (401, 400 `is_uuid`, 404 per route code, 403 bare, foreign plan never named), `openapi.e2e-spec`                             | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                                                                    | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                               |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| N1  | non-blocking | Readability | `apps/api/src/modules/focus/application/affected-weeks.ts:17`, `focus.module.ts` `provide(AffectedWeeks, …)` | `AffectedWeeks` takes `GoalReferences` as an unused `_goals` parameter, injected for nothing (AGENTS.md §5). It comes from spec → Application and plan #7/#14, and `affected-weeks.spec.ts` constructs it with four arguments and asserts `latestCompletionsOf` is not called (line 155); dropping it removes that assertion, which is not a permitted test repair, so the only key would be `specification_gap` — a full loop for one dead parameter that does not make the code hard to change. | Owner's choice: (a) leave it; (b) at acceptance drop the parameter, its entry in `provide(...)` and the test's fake and line 155. |

Checked without finding: `focus` imports only `goals/contracts` (direction `focus` → `goals` →
`projects` kept, no `forwardRef`); every query filters `workspace_id`; `stateOf` loads by ID then
`assertWorkspaceResource`, no lock (pattern 08); 404 mapped per route in `presentation/` with a bare
403 (pattern 07); one `unitOfWork.run` per use case, no write, no outbox, no log; response is one
bounded object, no cursor (pattern 10); the reuse of `inactiveGoalIdsOf` keeps one copy of the rule
(D-06-29); the 15 fakes only stub the new abstract methods.

## Promote

None for the pattern topics: the reads follow patterns 08 and 10 as written.

Module map (`docs/architecture/module-map.md`), status stays `delivered`; append to the Owns cell
of each row the text between « », the rest of the row unchanged:

- `focus` — append: « ; impact reads `GET /focus/impact/project-archive/{projectId}` (`goalCount`, `weeks`), `/goal-archive/{goalId}` (`weeks`) and `/goal-completion/{goalId}` (`weeks`, `staysInCurrentWeek`): `AffectedWeeks` applies `inactiveGoalIdsOf` to the Goals' facts after the action over the Current versions of the plannable range (`WeeklyPlanRepository.findCurrentContaining`, one query), no lock, no `version`, stores nothing, US-06-21-api »; add `D-06-29, D-06-31` to Decision.
- `goals` — append after the `latestCompletionsOf` clause: « ; `GoalReferences.unarchivedOfProject` (the Project's Goals not archived, any status, `[]` for an archived Project, 404/403 through `ProjectReferences.stateOf`, no lock, US-06-21-api) ».
- `projects` — change the Owns cell to: « Projects and their lifecycle; `ProjectReferences.stateOf` (archive state by ID with `assertWorkspaceResource`, no lock, US-06-21-api) ».

## For the human

- N1 above: keep or drop the unused `GoalReferences` of `AffectedWeeks`.
- The Project archive answer is not compared with a real archive in e2e: Archive Project does not
  cascade to its Goals until US-06-22-api (spec Out of scope); AC-1 rests on the body assertions and
  the int test. US-06-22-api should add that comparison once the cascade ships.
- `staysInCurrentWeek` is plan membership only; for an already Completed or archived Goal it can be
  `true` while the current week is also in `weeks` (spec Open points). The web dialogs
  (US-06-21-web, US-06-22-web) should show the completion dialog only where Complete is offered.
- No deferred manual checks in `tests.md`.
