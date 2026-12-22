---
artifact_type: review
story: US-06-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T21:55:39Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-23-api — Review

## Verdict

PASS — every check is green, each AC has a passing test, the diff follows spec v2 and plan v1, and
nothing blocking was found.

## Checks

Base `9c02676`; run from the repo root on 2026-12-19.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (5 cached); api unit 166 files / 3718 passed; web 665 / 12313; api lint 0 warnings; the one web lint warning is in a file outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1059 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 58 files, 1377 passed |
| `node scripts/pattern-check.mjs 9c02676` | 0 | nothing found; 29 files checked for comment width |
| `pnpm --filter @archipelago/web typecheck` (plan → Checks) | 0 | web compiles against the regenerated client |

Test hashes: all 15 files in `tests.md` → Test file hashes match. The other changed test files
(9 `goals/application/*.spec.ts`, `test/support/goal-status-unit.ts`, `goal-transition-unit.ts`)
only add `archivedWithProject: false` to typed `GoalView` fixtures (plan #5): setup, no
expectation changed.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goals-get` "Goal archived with its Project … true" (real `POST /projects/:id/archive`); `goals-list` "archived with the Project" (`view=archived` / `all`); `project-archiving` "repeat Archive, Complete or Reopen … 200, true/true and an unchanged row" | yes |
| AC-2 | `project-archiving` "true/true … true/false … false/false" (own Archive then Project Archive); `goals-get` Archived Goal gains `false`, new not-archived case; `goals-list` own / Active | yes |
| AC-3 | `project-archiving` same test: after Restore Project A/B `false/false`, own `true/false`; Restore Goal `200`, `false/false` | yes |
| AC-4 | whole-body `toEqual` in `goals-update`, `-archive` (+ row `archived_with_project` equals body), `-restore`, `-complete`, `-reopen`, `-progress`, `-get`, `-list`; `project-archiving` Edit after Restore Project; `goals-create` body unchanged (no key); int `prisma-goal-repository.archive-with-project` + whole-view int specs | yes |
| AC-5 | existing `goals-get` 403 / 404 and `goals-list` Workspace cases, unchanged | yes |
| OpenAPI | `openapi.e2e-spec` required boolean in `GoalDetailsResponseDto` and `GoalReadResponseDto`, absent from `GoalResponseDto`; committed `openapi.json` + `types.gen.ts` regenerated, diff shows only this property | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts:81` | The edited `goalColumns` SQL line is 116 characters, while the four other edited SQL lists were rewrapped under 100. Prettier cannot wrap a template literal; the file already has nine SQL lines over 100, so this matches existing practice | Optional: move `archived_with_project,` (or `progress, …`) to the next line |

Boundaries: change stays in `goals` (view, Prisma adapter, presentation DTO); no cross-module
import, no Prisma type in a DTO, `app` schema only, no write, transaction, outbox or log line added.
Security: no new read path; `GetGoal` load-then-check and the list `workspace_id` filter are
unchanged (ADR-011, NFR-002); nothing on the AGENTS.md §7 never-log list is touched. Contract:
`GoalResponseDto.from` now copies the 11 D-03-15 fields by name, so Create keeps its base shape
(D-03-15, C2) and `GoalDetailsResponseDto` adds the field (D-03-17). Patterns 03, 07, 08 hold.

## Promote

None. The field is a response property of `goals` reads, not a module contract; the module-map
`goals` row (mark `archived_with_project`, US-06-22-api) already states the stored fact.

## For the human

- Look at `goal.response.dto.ts`: Create's `from` lists its fields by name, so a field later
  added to `GoalView` no longer reaches Create's body unless added there too (intended, D-03-15).
- `goals-get` keeps the seeded test of a Goal not archived under an archived Project, a state D43
  removes (spec AC-2 row, F2 of the spec review); it is now only a legacy-data check.
- US-06-23-web consumes the field; `apps/web` is unchanged and still typechecks.
- No deferred manual checks.
