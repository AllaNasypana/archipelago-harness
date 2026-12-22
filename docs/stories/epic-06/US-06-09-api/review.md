---
artifact_type: review
story: US-06-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T22:04:33Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-09-api — Review

## Verdict

PASS — every check passes, each AC has a passing test, the diff matches spec and plan, and no
finding is blocking.

## Checks

Run from the repo root against base `3276952`, in order.

| Command                                          | Exit | Result                                                                                                  |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | PostgreSQL + Mailpit up                                                                                 |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                               |
| `pnpm format:check`                              | 0    | clean                                                                                                   |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (5 cached); api 152 files / 3513 tests, web 608 / 11053; api lint "0 warnings and 0 errors" |
| `pnpm --filter @archipelago/api test:int`        | 0    | 94 files, 944 tests                                                                                     |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 52 files, 1243 tests (incl. `focus-carry-forward`, `openapi` drift check)                               |
| `node scripts/pattern-check.mjs 3276952`         | 0    | nothing found; 7 files checked for comment width                                                        |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                       | Passing |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | unit "answers the Current plan of the preceding week…", "zone of the preceding week…"; int "only the Goals of the Current version in plan order…" (v2 drops a Goal); e2e "answers the preceding plan with exactly its keys…", Kyiv zone, current + 4, current (clock back) | yes     |
| AC-2 | unit "plan null with the preceding Monday… asking only the asked week and the source"; int "preceding week is empty and the week before it is planned"; e2e "plan null… even if an older week has one"                                                                     | yes     |
| AC-3 | int "live flags of a Completed, an archived and an archived-Project Goal…"; e2e exact-body case (completed, archived) and "Goal under an archived Project"                                                                                                                 | yes     |
| AC-4 | unit "reads both weeks… writes nothing" (`writes` 0, one transaction); int and e2e `planRowsOf` / `weekRowsOf` equal before and after                                                                                                                                      | yes     |
| AC-5 | unit planned-week case (source not read) and `it.each` current − 1 / current / + 4 / + 5, clock move; int plannable planned week; e2e planned (current + 1), current + 5, past week current − 1, each with the preceding week planned                                      | yes     |
| AC-6 | unit Workspace in both reads; int + e2e other Workspace → `plan: null`; e2e `401 session_invalid` (no / garbage token), `400` `monday` / `calendar_date` ×3; openapi `getCarryForward` contract                                                                            | yes     |

`session_expired` is the existing `SessionGuard` behavior (pattern 08), proved by its own tests;
no new code path here.

## Findings

| #   | Severity     | Part         | File:line                                    | Finding                                                                                                                                                                                                                                                                                                                                         | Fix                                                                      |
| --- | ------------ | ------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| F1  | non-blocking | Test repairs | `get-carry-forward.spec.ts`                  | Hash differs from `tests.md`; the file is untracked, so the TEST_FIRST version cannot be diffed. The recorded repair (AC-5 `it.each` seeds only its own source) matches spec → Tests and is the only way current + 4 can carry; cases, expectations and test count (10) unchanged. Accepted as technical. Other three files match their hashes. | None.                                                                    |
| F2  | non-blocking | Readability  | `get-carry-forward.ts:36-41`                 | `stored` is one ternary with an `await` in its condition: correct, but denser than the `if` steps of spec Domain rules 3.                                                                                                                                                                                                                       | Keep, or an early `null` for an unplannable/planned week, then the read. |
| F3  | non-blocking | Test name    | `focus-carry-forward.e2e-spec.ts` (+ 4 case) | "never an older one" is not shown there (version 1 only); the int test proves the version-2 case.                                                                                                                                                                                                                                               | Rename, or leave.                                                        |

Boundaries: `focus` reaches `weeks` only through `WeekCalendar` (`positionOf`, `weekAfter`, read
only), `goals` through the assembler's `GoalReferences`; no Prisma type in a DTO; no new module
dependency; no date arithmetic in `focus` (ADR-017, D-06-08). Security: `SessionGuard` +
`@CurrentPrincipal()`, Workspace from `CallerWorkspace.of` only (ADR-011, pattern 08); both
`findCurrent` calls filter by the caller's Workspace; `Cache-Control: no-store`; no log line, no
secret. Contract: `openapi.json` and the generated client add only `getCarryForward` (regenerated,
drift check green); `WeeklyPlanResponseDto` reused unchanged (D-06-19); no shared vectors (spec).
Patterns 03, 07, 08 hold; plan → Patterns rows hold. Scope: `apps/api` and `packages/api-client`
only.

## Promote

- **P1** — `docs/architecture/module-map.md`, row `focus` (line 23): at the end of its
  description cell (after "… in previous order (`positionsAfter`), US-06-07-api") append the text
  below; in its decisions column add `D-06-19` after `D-06-17`. Status stays `delivered`.

  > ; Carry Forward `GET /focus/plans/{week}/carry-forward` (`200`, same body as the read,
  > `weekStart` the preceding Monday from `weekAfter(week, -1)`): the preceding week's Current
  > version only when the asked week is plannable (`positionOf` + `isPlannable`) and has no plan,
  > else `plan: null`; no older week searched, no `403`/`404`/`409`/`422`, no lock, stores
  > nothing (BR-021, D-06-19), US-06-09-api

No pattern rule: the read reuses settled patterns (03, 07, 08) and introduces none another module
must follow.

## For the human

- Look at `get-carry-forward.ts` (the scope rule of BR-021 / BR-020 D40 lives here) and F2, F3.
- F1: the unit-spec repair could not be compared byte for byte (untracked file); the recorded
  change is setup only and matches the spec. If you want certainty, compare the `it.each` arrange
  with the TEST_FIRST description in `tests.md`.
- Residual (spec Open points, decided): `week` = `0001-01-01` gives a year-0000 source in a
  `200 plan: null`; the web cannot tell "no previous plan" from "not applicable" (A1) and calls the
  read only for an unplanned, plannable week — US-06-09-web must keep to that.
- No Deferred manual checks in `tests.md`.
