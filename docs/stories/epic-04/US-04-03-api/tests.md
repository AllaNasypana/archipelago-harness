---
artifact_type: test_report
story: US-04-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T20:59:15Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/plan.md, version: 1 }
feedback:
  - { at: 2026-12-08T20:58:47Z, from: IMPLEMENTATION, key: test_gap }
---

# US-04-03-api - Tests

Paths are relative to `apps/api/`. Hashes below are of the files after the red run, re-recorded after the re-entry fix.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-6 | `src/modules/weeks/domain/week.spec.ts` | `dayBoundsOf`: UTC/Tokyo/New_York days, 23 h and 25 h Kyiv days, Sao_Paulo day with no 00:00, end = next start, 6 bad dates -> RangeError | unit (update: new describe) |
| AC-6 | `src/modules/weeks/application/week-calendar.spec.ts` | `dayBounds`: zone of the date's week, zone change + Sunday, D-04-17 earliest-entry fallback, own Workspace + caller tx + no clock, RangeError before query, no entry -> plain Error | unit (update: new describe) |
| AC-2, AC-3 | `src/modules/goals/domain/goal-activity.spec.ts` | `wasEligibleDuring`: no history; archive/restore and Complete/Reopen at day start, mid-day, day end, +-1 ms; zero-length segments; Completed+archived combos; created mid-day, at day end, at the Clock-vs-DB ms; input unchanged | unit |
| AC-1..5 | `src/modules/goals/application/goal-references.spec.ts` | `lockForNew` / `lockForExisting` over fakes: lock order, tx + caller forwarded, D-04-20 precedence (7 new, 4 existing), current checks before history, not-active, weeks bounds used, history skipped for `end <= createdAt`, read for +1 ms, `date: null`, Completed accepted for existing, 404/403 before any lock, vanished Goal -> plain Error | unit |
| AC-2, AC-5 | `src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `findForShare` state + `createdAt` (4 states), `null` unknown, row held until tx end (`FOR UPDATE NOWAIT` fails), share lock still shared; `transitionsOf` empty, ordered by `occurred_at`, ties in write order, only that Goal | integration |
| AC-1..5 | `src/modules/goals/application/goal-references.int-spec.ts` | each refusal and precedence, pre-creation date, creation day, gaps (archive/restore, Complete/Reopen), day edges, Asia/Tokyo vs UTC Workspace, Project + Goal rows held until tx end, 404 / 403 with no lock and no id in the error, existing: Completed accepted/refused by date, `date: null` | integration |
| AC-5 | `src/modules/goals/application/goal-references.race.int-spec.ts` | (a) check first: Archive Project / Archive Goal / Complete Goal wait, then commit; (b) competitor first: check waits, then refuses (Project / Goal archived, Completed for new); existing refused for the two archives, accepted after Complete | integration (race) |

No matrix row has no test. The plan's "no history read when not needed" and "no `transitionsOf` after a refused current check" are asserted through the call log of the fake port.

## Stubs

Created or changed only so tests compile (IMPLEMENTATION fills them; each throws or rejects `not implemented`):

- `src/modules/goals/domain/goal-activity.ts` - `wasEligibleDuring` + final types `Transition`, `GoalTransitionKind` (stub body).
- `src/modules/goals/application/goal-references.ts` - `GoalReferences` (constructor final), `lockForNew`, `lockForExisting` (stub bodies), `Caller`, `GoalRef`.
- `src/modules/goals/contracts/index.ts` - final exports of the plan (#9).
- `src/modules/goals/domain/errors.ts` - `GoalCompletedError`, `GoalNotActiveOnDateError` (final).
- `src/modules/goals/application/goal-repository.ts` - abstract `findForShare`, `transitionsOf`, `GoalLockView` (final).
- `src/modules/goals/infrastructure/prisma-goal-repository.ts` - `findForShare`, `transitionsOf` (stub bodies).
- `src/modules/weeks/domain/week.ts` - `dayBoundsOf` (stub body).
- `src/modules/weeks/application/week-calendar.ts` - `dayBounds` (stub body), `DayBounds`; `src/modules/weeks/contracts/index.ts` exports `DayBounds` (final).

Not done (IMPLEMENTATION): `GoalsModule` wiring (plan #10); no test needs it.

## Test support (plan #11-#13, added here)

- `test/support/goal-fixtures.ts` - `insertGoal({ createdAt? })`, new `insertGoalTransition`; default behavior unchanged.
- `test/support/goals-test-module.ts` - `goalReferences` on `GoalsTestApp`.
- `test/support/goal-references-fakes.ts` - new fakes + `setupReferences`.
- Existing: the five `FakeGoalRepository` classes of `create-goal`, `update-goal`, `get-goal`, `list-goals`, `count-goals-by-project` specs and `goal-transition-unit.ts`, `goal-status-unit.ts` got two `unused` stubs (`findForShare`, `transitionsOf`) because the port gained abstract methods; no expectation changed (plan Impact). Level: `update` (setup only).

## Red run

- `pnpm exec vitest run` (apps/api), exit 1: 80 failed, all other tests pass. All failures are `Error: not implemented` from the stubs (or an assertion that a call must happen after it).
  - `goal-activity.spec.ts`: 23 of 23, `wasEligibleDuring` not implemented.
  - `week.spec.ts`: 16 of 95 (the `dayBoundsOf` describe), not implemented.
  - `week-calendar.spec.ts`: 8 of 58 (the `dayBounds` describe), not implemented.
  - `goal-references.spec.ts`: 33 of 33, `GoalReferences` not implemented.
- `pnpm exec vitest run --config ./vitest.config.integration.ts src/modules/goals src/modules/weeks` (DB up), exit 1: 45 failed, 155 pass (every existing int-spec of both modules is green).
  - `prisma-goal-repository.references.int-spec.ts`: 11 of 11, `findForShare` / `transitionsOf` not implemented.
  - `goal-references.int-spec.ts`: 25 of 25, `GoalReferences` not implemented (seeding and fixtures run without error).
  - `goal-references.race.int-spec.ts`: 9 of 9, the check rejects before it takes a lock, so no competitor ever waits.
- `pnpm exec tsc --noEmit`, `oxlint src test` and `prettier --check` on the touched files: clean.
- Not run: e2e (no endpoint), `test:int` outside goals and weeks.

## Green on entry

Re-entry (`test_gap`), after the fix below, `pnpm exec vitest run --config ./vitest.config.integration.ts src/modules/goals/application/goal-references.int-spec.ts`: exit 0, 25 of 25 pass.

- `goal-references.int-spec.ts` "refuses a date inside the gap of %s and accepts the days around it (AC-2)", both rows: green because IMPLEMENTATION already replays the history per AC-2; only the expectation was wrong. `pnpm exec tsc --noEmit`: exit 0.

## Feedback addressed

| Finding | Change |
| --- | --- |
| `test_gap`: `goal-references.int-spec.ts` gap `it.each` expected `forNew(seeded, '2026-03-05')` to resolve, though the archive / Complete at `2026-03-05T00:00:00Z` (UTC Workspace) puts the whole day in the gap (AC-2) | `'2026-03-05'` now `rejects.toBeInstanceOf(GoalNotActiveOnDateError)`; the accepted days around the gap are `03-04`, `03-12`, `03-13`. No other test changed. |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/modules/weeks/domain/week.spec.ts` | `fe693a6949b4a937042df93fcdffa88da346e3dcf5de4dc4da73b52b5aaeadf6` |
| `src/modules/weeks/application/week-calendar.spec.ts` | `c2589f77f9082ee262052f0e63e66047d904de182f7007410f4503c709967eb5` |
| `src/modules/goals/domain/goal-activity.spec.ts` | `d831c464f6b9ffd18492bf1a372611daad3ec854775d5706fa2c6b92b0226950` |
| `src/modules/goals/application/goal-references.spec.ts` | `c940283a7796b57c5eeff0659a93737f1e5a168a71be4b89f74fbf615a625be0` |
| `src/modules/goals/application/goal-references.int-spec.ts` | `dfef0aa4a2ce9081a82d76264515076617c7d6309936fc1752075b6da3ea1b44` |
| `src/modules/goals/application/goal-references.race.int-spec.ts` | `6dbbfb383a67d9ffe96b2ffac76f27b9627291045170eaf470dbdff7eb89830a` |
| `src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `ea6d1a8207226cbabf6eacab689602407b4c6b67729240af3f36a975ee963103` |
| `test/support/goal-fixtures.ts` | `aee0d3f64bca6a8ea851c1fe5710e6b2499431abf23c8ed80e4694ad2b05f44c` |
| `test/support/goals-test-module.ts` | `6b745778c00acadd13598fc7a2f5c5b19ea38e88e5734a13aa1b4cfff889a387` |
| `test/support/goal-references-fakes.ts` | `4a78c775e9b3bcc29b82edac10629046cd330fa8bcf02c8fd89c0dcdc64e1178` |
| `src/modules/goals/application/update-goal.spec.ts` | `d0fb66a2cb908f87ac0c2fd7f5da91290b1990c9f086196fa0f3af877e540787` |
| `src/modules/goals/application/create-goal.spec.ts` | `fdf379e02511653c3731536288cfb0bd0e6373874f6e4163ac8869e61b8b46c7` |
| `src/modules/goals/application/count-goals-by-project.spec.ts` | `c18f843f2c24fae3c2e41cd7036c590ddd95cbe145d19ca1df83ce48d2fb3453` |
| `src/modules/goals/application/get-goal.spec.ts` | `0b50f325d3ffdc523dda145cc026d09bbc388fdba76a2b754e71c375cfe6a9cf` |
| `src/modules/goals/application/list-goals.spec.ts` | `40b4b0b38ff7554f6eadeb8dd6d90f06c7bc9b41be7aadc8ebcfa98373aab90b` |
| `test/support/goal-transition-unit.ts` | `97e6962f65fae11750a7ea6173f5ddc21a51e48599f41043b9be07d1b5c802a3` |
| `test/support/goal-status-unit.ts` | `d3dc59583f2f6f4847aa61dd18ef52c451447e29e4186a8efbfea7ca25708f1e` |
