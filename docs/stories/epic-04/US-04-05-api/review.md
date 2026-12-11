---
artifact_type: review
story: US-04-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T19:58:24Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/implementation.md, version: 1 }
---

# US-04-05-api — Review

## Verdict

PASS. Every check passes, each spec AC has a passing test, and the diff follows the spec, the plan and
patterns 01/03/06/07/08/10. There are no blocking findings.

## Checks

Base `7922e71`. Run from the repo root, in order.

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 119 files / 2670 tests; web 426 / 7539 |
| `pnpm --filter @archipelago/api test:int` | 0 | 64 files / 648 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 38 files / 854 tests (OpenAPI drift test included) |
| plan Checks: `pnpm --filter @archipelago/api openapi:generate` | 0 | `git diff 7922e71 -- packages/api-client` is identical before and after (`openapi.json` and `src/generated`) |
| plan Checks: dependency grep (`contributions` → non-`contracts/` paths of `goals`/`weeks`/`projects`/`workspaces`; `goals` → non-`contracts/` `projects`) | — | production code has none. Two unit specs import the `WorkspaceRepository` type to build fakes, which `create-contribution.spec.ts` already did before this story |

## AC coverage

| AC | Test | Passing |
|---|---|---|
| AC-1 current week, 25/page, `limit`, order, `nextCursor`, no `totalCount` | `contributions-list.e2e-spec.ts` "current week and paging"; `list-contributions.spec.ts`; `week-calendar.spec.ts` `currentWeek`; `contribution-cursor.spec.ts`; `prisma-contribution-repository.list.int-spec.ts` order/keyset/take/index | yes |
| AC-2 item shape, `version`, Goal/Project, `weekFinalized` | e2e "item shape (AC-2)"; `week-status.spec.ts`; `prisma-week-repository.int-spec.ts` `finalizedAmong`; `goal-references.spec.ts`, `prisma-goal-repository.references.int-spec.ts` `summariesOf` | yes |
| AC-3 filters alone/combined, inclusive, open-ended, future dates | e2e "filters (AC-3)"; list int-spec bounds/`goalIds`/AND; `list-contributions.query.dto.spec.ts` future ok | yes |
| AC-4 `date_range_order` on both fields, malformed fields, vectors | e2e "validation (AC-4)" iterates `dateRangeVectors.reject`; DTO spec iterates both sides, `deadlineVectors`, `is_uuid`, `limit`, `invalid_cursor`, unknown/repeated key | yes |
| AC-5 mismatch / unknown / foreign filter → `200` empty | e2e "Goal and Project mismatch (AC-5)"; `list-contributions.spec.ts` short-circuit; goal int `idsOfProject` foreign → `[]` | yes |
| AC-6 other Workspace never listed, no `403`, `401` | e2e "Workspace scope and session (AC-6)"; list int-spec other Workspace | yes |

**Test repairs.** 23 of 24 hashed files match `tests.md`. The only file that differs is
`prisma-contribution-repository.list.int-spec.ts`, and `implementation.md` → Test repairs lists it.
The file is untracked, so there is no diff against its TEST_FIRST version. I read the whole file
instead. The only repairs are `id: undefined` in the four spreads at lines 153, 167, 188 and 191,
which is setup only. No case or expectation was removed, skipped or loosened. Lines 227–228 still
pass the user `id` through, but they belong to two distinct users and do not collide.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| 1 | non-blocking | Boundaries | `contributions/application/contribution-cursor.ts:2` | The application layer now imports `common/calendar-date.validator.ts`, and that file imports `class-validator`, a transport library. This is the implementor's justified deviation: reusing one date rule follows pattern 07 ("never rebuilt per module"). | If a second application-layer caller appears, move `isCalendarDate` into a framework-free `common/calendar-date.ts` and have the validator re-export or use it. |
| 2 | non-blocking | Readability | `contributions/application/contribution-repository.ts:26` | `ContributionListFilter.after` restates `{ date; id }` instead of naming `ContributionCursor`. | Type it as `ContributionCursor` when this file is next touched. |
| 3 | non-blocking | Readability | `contributions/presentation/contribution-page.response.dto.ts:5-25` | `ContributionGoalDto` and `ContributionProjectDto` are identical. The spec names both, and they give OpenAPI separate schema names. | None needed. Keep them as they are. |

## Promote

- **M1:** module map, `contributions` row (full row, status `delivered`):
  `| contributions | Contributions (delivered: Create POST /contributions with a stored requestId and its repeat — the row found by (workspace_id, request_id) before any refusal answers 200, ADR-016 §3, D-04-24; ContributionGate in application/, the lock-check-write step — future date, weeks assertOpen, goals lockForNew/lockForExisting, then the caller's write in one transaction — that Edit and Delete reuse, D-04-12; List GET /contributions — keyset (date desc, id desc), current week when no date, from/to/projectId/goalId as a plain AND, each item with its Goal, Project and weekFinalized, D-04-02/04/06/25; Edit, Delete: later EPIC-04 stories) | delivered | EPIC-04 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D-04-12, D-04-24 |`
- **M2:** module map, `weeks` row. In the "delivered:" list, after "week rows and the `assertOpen` lock",
  insert: `, the current week's Monday–Sunday (WeekCalendar.currentWeek) and the unlocked finalized read WeekStatus.finalizedOf (no lock, no row created; a week without a row is open, US-04-05-api)`.
  Keep the rest of the row as it is: status `delivered`, EPIC-03, 04, ADR-014, ADR-017, D-03-03, D-04-08.
- **M3:** module map, the `goals` "Decided" bullet. Append:
  `idsOfProject returns the Goal IDs of one Project of the caller's Workspace (any state, no lock; [] for a foreign or unknown Project); summariesOf reads a page's Goals' id, name, archived and their Project (via ProjectReferences.summariesOf) without a lock, Workspace-scoped, a missing ID is an invariant breach (500), never 403 (US-04-05-api).`
- **P1:** `apps/api/docs/patterns/01-unit-of-work.md`, after the last `WeekLock.assertOpen` bullet:
  `- A read that shows whether a week is finalized calls WeekStatus.finalizedOf({ workspaceId, dates }, tx) (weeks contract): unlocked, creates no week row, and a week without a row is open. WeekLock.assertOpen is only for mutations (US-04-05-api).`
  The index row for §1 is unchanged. Rationale: ADR-014 gives a "per-Event Finalized marker" to Progress Events, which live in another module and need the same read.

## For the human

- **What to look at in the diff:**
  - `ListContributions` (`contributions/application/list-contributions.ts`): the Goal-ID set logic and the empty-set short-circuit for D-04-06.
  - `PrismaContributionRepository.list`: bound `Prisma.sql` terms and the keyset in the expanded `OR` form.
  - `GoalReferences.summariesOf`: composes the Goal read with `ProjectReferences.summariesOf`, with no join on `projects`.
- **Residual risks:**
  - The migration `20261209195207_add_contributions_list_index` has been applied only to `archipelago_test`. Run `prisma migrate dev` on the dev database `archipelago` before using the dev app.
  - A cursor does not carry the default (current-week) range. If page 2 is fetched after the next Monday 00:00 in the week's timezone, it reads the new week with the old position, so it returns an empty or odd page. The web reloads from page 1 on refresh, and ADR-013 says a cursor is valid only with the same filters.
  - The Goal-ID set for `projectId` is unbounded. This is fine at MVP scale (spec Open points).
- **Follow-ups:** US-04-09-web and US-04-11-web import `dateRangeVectors` and map `date_range_order`. US-04-06-api reuses the same filter semantics.
