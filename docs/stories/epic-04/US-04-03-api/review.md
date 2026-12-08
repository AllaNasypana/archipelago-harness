---
artifact_type: review
story: US-04-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:03:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/implementation.md, version: 2 }
verdict: PASS
---

# US-04-03-api — Review

## Verdict

PASS — every check is green, every AC has a passing test, and the diff matches the spec and plan with no boundary or security problem; one non-blocking hygiene finding.

## Checks

Base `ab1c17c`, repo root, in order.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match Prettier |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api unit 111 files / 2379 tests; web 426 files / 7539 tests |
| `pnpm --filter @archipelago/api test:int` | 0 | 61 files / 601 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 36 files / 738 tests |
| plan Checks: `grep -rln temporal-polyfill apps/api/src` | 0 | only `weeks/domain/week.ts` |
| plan Checks: `git diff --stat ab1c17c -- apps/api/prisma` | 0 | empty (no schema change) |

## AC coverage

Paths under `apps/api/src/modules/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goals/application/goal-references.spec.ts` (precedence `it.each`, 7 rows), `goal-references.int-spec.ts` `lockForNew` refusals | yes |
| AC-2 | `goals/domain/goal-activity.spec.ts` (edges: day start/end, ±1 ms, zero-length, created mid-day, Clock vs DB ms); `goal-references.spec.ts` not-active / bounds from `weeks`; `goal-references.int-spec.ts` gaps, creation day, Asia/Tokyo | yes |
| AC-3 | `goal-references.spec.ts` (`end < createdAt`, `end == createdAt` skip history; +1 ms reads it); `goal-references.int-spec.ts` pre-creation accepted, Completed still refused | yes |
| AC-4 | `goal-references.spec.ts` `lockForExisting` (Completed accepted, archived refusals, `date: null`, revalidation); `goal-references.int-spec.ts` `lockForExisting` | yes |
| AC-5 | `goal-references.race.int-spec.ts` (9 cases: three competitors wait; competitor first is seen); `goal-references.int-spec.ts` rows held, 404/403 with no lock; `prisma-goal-repository.references.int-spec.ts` `FOR SHARE` held | yes |
| AC-6 | `weeks/domain/week.spec.ts` `dayBoundsOf` (23 h / 25 h Kyiv, Sao_Paulo missing 00:00, 6 bad dates); `weeks/application/week-calendar.spec.ts` `dayBounds` (week zone, D-04-17 fallback) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Scope | `apps/api/src/modules/goals/contracts/.gitkeep` | Still tracked although `index.ts` now fills the folder; plan #9 deferred to "the folder rule", and the owner's rule (and every filled `contracts/` folder: identity, projects, weeks, workspaces) is that the story filling a folder removes it. | Delete the `.gitkeep` before the story commit. |

Checked with no finding:

- Test repairs: all 17 SHA-256 in `tests.md` match the working tree; `implementation.md` → Test repairs "None".
- Boundaries: `goals` imports only `projects`, `weeks`, `workspaces` `contracts/`; no Prisma type crosses `goals/contracts/index.ts`; domain files import no framework; raw SQL with bound parameters on `app` only (pattern 06); no new module dependency (module map).
- Lock order: unlocked `findById` → `assertWorkspaceResource` → `lockOfChild` (Project `FOR SHARE`) → `findForShare` (Goal `FOR SHARE`) → history. This differs from pattern 08's "read the parent `FOR SHARE`, then assert" because the Goal is the referenced child and its parent must be locked first to match Archive/Complete (Project then Goal, no deadlock); spec Steps and context R7 sanction it, AC-5 "before any lock" requires it. See P1.
- `wasEligibleDuring` (`goals/domain/goal-activity.ts`): a transition before `createdAt` only sets the start state; a transition at the window start yields a zero-length segment; one at `to` does not count (half-open). Matches spec Domain.
- Security: authorization via `assertWorkspaceResource` before any lock (ADR-011); the 403 `warn` logs only allowlisted fields; the invariant `Error` (vanished Goal) carries the Goal ID only, and the global filter does not log messages (ADR-008, pattern 06).
- Contract: no endpoint, no OpenAPI or `packages/api-client` change; no shared vectors (spec).
- Readability: one private `lock` with a boolean switch, small pure replay, names match the spec; `found!` follows the existing Goal use cases.

## Promote

- **P1** — `apps/api/docs/patterns/08-authentication.md`, append to the last bullet (reference through the owner's contract):
  > A reference to a child whose parent's state can also refuse (a Goal under a Project) loads the child unlocked by ID, runs `assertWorkspaceResource`, locks the parent through the parent's contract (`lockOfChild`), then re-reads the child `FOR SHARE` and checks parent state before child state. This keeps the parent-then-child lock order of the child's transitions (`GoalReferences`, US-04-03-api).

  Index line unchanged (§8 row already covers "reads/writes a Workspace resource by ID").
- **Module map** (`docs/architecture/module-map.md`):
  - `weeks` row (line 21), Responsibility becomes: `Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, the instants of a local day (dayBounds, US-04-03-api), week rows and the assertOpen lock, and the reads GET /weeks/today and GET /weeks/of in presentation/; EPIC-08 adds "mark finalized")` — status `delivered`, epics `EPIC-03, 04`, refs `ADR-014, ADR-017, D-03-03, D-04-08`.
  - New bullet after the `projects` → `ProjectReferences` bullet (line 32): `- goals publishes GoalReferences (contracts/): lockForNew and lockForExisting resolve a Goal of the caller's Workspace (404 goal_not_found / 403 before any lock, ADR-011), lock its Project (lockOfChild) and then the Goal FOR SHARE, and refuse Project archived → Goal archived → Completed (new only) → not Active and not archived during part of the date (BR-014, D-04-20, the pre-creation waiver); date null (Delete) skips the date check; returns { goalId, projectId } (D-04-08, US-04-03-api).`

## For the human

- No manual checks in `tests.md`; nothing to make before accepting.
- Look at: `goals/application/goal-references.ts` (lock order and check order) and `goals/domain/goal-activity.ts` (the replay); both are short.
- F1: delete `apps/api/src/modules/goals/contracts/.gitkeep` with the story commit.
- Follow-ups: callers (US-04-04, 07, 08) map the four errors to D-04-20 codes and lock weeks before calling (ADR-014 lock order); US-04-07-api decides whether an Edit with an unchanged date passes it (spec Open points).
- Residual risk: `goals.created_at` is DB `now()` while transitions use `Clock`; the replay tolerates the ms skew (tested), but a test or tool that sets `Clock` far from DB time could shift the creation-day boundary.
