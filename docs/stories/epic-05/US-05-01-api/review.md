---
artifact_type: review
story: US-05-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T11:37:34Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-01-api/tests.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/implementation.md, version: 2 }
verdict: PASS
---

# US-05-01-api — Review

## Verdict

PASS — every check is green, every spec AC has a passing test, and the diff is the two planned
source changes plus the three planned test files, with no findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings, 0 errors; api 126 files / 2899 tests; web 560 files / 9818 tests; builds pass |
| `pnpm --filter @archipelago/api test:int` | 0 | 72 files / 708 tests (includes 7 in `week-of-instant.int-spec.ts`) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 42 files / 962 tests |
| `node scripts/pattern-check.mjs c1204c3` | 0 | nothing found; 5 files checked for comment width, 0 lines |

Test file SHA-256 (3 files) equal `tests.md`; `implementation.md` lists no repairs, and none were
needed.

## AC coverage

All files are under `apps/api/src/modules/weeks/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `domain/week.spec.ts` `weekOfInstant`: `it.each(WEEK_VECTORS)` (UTC, New York, Tokyo, Kathmandu, Kyiv spring and autumn); Monday 00:00 minus 1 ms is the previous week; agrees with `mondayOf(todayOf(...))` | yes |
| AC-2 | `week.spec.ts`: the constant plain `Error` before the first entry (no fallback) and for an empty history; `week-calendar.spec.ts`: one invalid instant rejects the whole call, and a Workspace with no entry rejects; int: a Workspace with no entry gives the constant message | yes |
| AC-3 | `week-calendar.spec.ts`: input order and duplicates kept, one `listOf` for 3 and for 50 instants, `[]` for an empty list with no read | yes |
| AC-4 | `week.spec.ts`: the five spec vectors (east, west gap, west boundary pair); earlier instants keep the first entry's answer; the order of entries does not matter; int: a raw-`INSERT` Tokyo entry, and the west gap instant equals `currentWeek` (D-05-07) | yes |
| AC-5 | int: `weeksOfInstants` then `finalizedOf` returns exactly the finalized Monday; a week with no row and an open week are open; no week row is created; `finalizeWeek` leaves `WeekRef` unchanged; a second connection's `FOR UPDATE` with `lock_timeout 300ms` succeeds inside `unitOfWork.run` | yes |
| AC-6 | `week-calendar.spec.ts`: `listOf` gets the given Workspace and `OTHER_TX`, a second Workspace is ignored, `Clock.now` is never called; int: a second Workspace with a Tokyo entry leaves the first one's answer unchanged | yes |

## Findings

None.

Checked without a finding:

- **Correctness.** `ownerOf` is the old loop of `todayOf` renamed, so `todayOf` behaves as before.
  The existing `todayOf` and `currentWeek` tests still pass, and an equivalence test guards D-05-07.
- **Boundaries.** `temporal-polyfill` is still imported only in `domain/week.ts`. The contract
  returns `WeekRef` (strings), takes `Date`s and opens no transaction (patterns §1, §4: ADR-006,
  ADR-011, ADR-014, ADR-017). No Prisma, endpoint, OpenAPI or migration change.
- **Security.** No request input, no logging, and nothing on the AGENTS.md §7 list. Scoping comes
  from the caller's `workspaceId` (ADR-011).
- **Tests (§3).** Unit tests use no database; the int file sits next to the code, uses
  `createUserWithWorkspace` and `{ withTimeZone: false }`, and cleans up with `cleanIdentity`.
- **Scope and readability.** Only the files the plan lists changed. The functions are small, with
  clear names and short doc comments.

## Promote

- `P1` — `docs/architecture/module-map.md`, modules table, the `weeks` row: replace it with:

  ```text
  | `weeks`         | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, the week and owning timezone of each instant (`WeekCalendar.weeksOfInstants`, one history read per call, D-05-07, US-05-01-api), the instants of a local day (`dayBounds`, US-04-03-api), week rows and the `assertOpen` lock, the current week's Monday–Sunday (`WeekCalendar.currentWeek`) and the unlocked finalized read `WeekStatus.finalizedOf` (no lock, no row created; a week without a row is open, US-04-05-api), and the reads `GET /weeks/today` and `GET /weeks/of` in `presentation/`; EPIC-08 adds "mark finalized") | delivered | EPIC-03, 04, 05 | ADR-014, ADR-017, D-03-03, D-04-08, D-05-07 |
  ```

- `P2` — `apps/api/docs/api-patterns.md` §4, the "Week" row, column "Delivered / still to come":
  this updates the delivered status only. Replace the cell with:

  ```text
  timezone history and "today": done (US-03-11-api); week rows, finalized state, `weekOf`, `assertOpen` lock: done (US-04-01-api, §1); week of an instant (`weeksOfInstants`, D-05-07): done (US-05-01-api); mark finalized: EPIC-08
  ```

## For the human

- **What to look at in the diff:** the `ownerOf` extraction in `domain/week.ts`. It is the only
  change to existing behavior (`todayOf`, and through it `today` and `currentWeek`). The existing
  tests and the new equivalence test cover it.
- **Residual risk:** the west-gap answer (Kyiv zone, week 2026-11-02) comes from D-05-07. It can
  only happen after EPIC-09 writes a second entry. The spec's open point for EPIC-09 still
  applies: do not write an east entry whose start has already passed.
- **Follow-ups:** US-05-02-api locks the returned `weekStart`. US-05-04-api calls
  `weeksOfInstants` and then `finalizedOf` once per page and relies on index alignment (spec
  AC-3).
