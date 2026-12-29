---
artifact_type: review
story: US-08-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T22:07:53Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/implementation.md, version: 1 }
verdict: PASS
---

# US-08-12-api — Review

## Verdict

PASS — all checks pass, every AC has a passing test, and there is no finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (8 cached); api 180 files, 4005 tests; web 772 files, 14318 tests; api lint 0 warnings; 3 lint warnings, all in web files outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 110 files, 1144 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 67 files, 1575 tests passed, OpenAPI drift check included |
| `node scripts/pattern-check.mjs 7aca176` and `--gate` | 0 | nothing found |

The extra checks of `plan.md` (shared build, web typecheck and test) are part of the turbo run.

## AC coverage

W, F, E, O are the test files named in `tests.md`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | W "answers %s as Reflection does" (week before current; first week, past), "takes the first week of use from the earliest of several entries"; F "answers a finalized past week as reviewable", "decides reviewable … one history read and one clock read"; E "says whether Reflection reviews %s" | yes |
| AC-2 | W "answers %s as Reflection does" (before the first week, current, first week while current, future), "turns reviewable when the clock moves into the next week"; E "says whether Reflection reviews %s" (`200`, `false`) | yes |
| AC-3 | F and E "exactly the twelve fields"; O "describes the planning state of a week" (required, boolean, not nullable) | yes |

## Findings

None. What was examined:

| Part | Result |
| --- | --- |
| Correctness | `isReviewableWeek` has the same bounds as `pastWeeksOf`, which `pastWeek` and so `ReviewableWeek` use; `todayOf` still runs first, so an empty history fails as before |
| Test repairs | The four SHA-256 values equal `tests.md`; no other test file changed |
| Boundaries, contract | The rule is in the domain of `weeks`, and `focus` takes it through `weeks/contracts`; the client diff is only `reviewable`. The other callers of `positionOf` (read: `WeeklyPlanAssembler`, `GetCarryForward`, `ConfirmFirstPlan`, `SavePlanChanges`) use named fields only, so no other response changes |
| Security | Guard, Workspace resolution and `no-store` unchanged; nothing logged |
| Data access, concurrency | No new query; history and `Clock` read once, in the existing transaction; no write or lock |
| Patterns | §1, §3, §4, §7 and §8 hold as in `plan.md` → Patterns; no other index topic fits the diff |
| Readability | `isReviewableWeek` is not a second copy of `pastWeeksOf`: that one takes `now` and returns a page. The shared bounds are held together by a test |
| Test design | Each new assertion fails without the behavior; the read counts are the one-read rule of the spec, not an implementation detail |
| Scope | Only the files of the plan |

## Promote

Patterns: none. Module map (`docs/architecture/module-map.md`), two rows to change. Each is given as
one exact replacement because with the two full rows this file would be 12464 bytes, over
or at its limit of 12000; the rest of each row,
its status `delivered` included, stays.

**P1** — Backend modules, row `weeks`. Replace

```text
kind current/past/future and the current Monday from one history read)
```

with

```text
kind current/past/future, the current Monday and, since US-08-12-api, `reviewable` (a past week from the first week of use on, exactly the weeks `pastWeek` answers; BR-028, D61), from one history read and one `Clock` read)
```

**P2** — Backend modules, row `focus`. Replace

```text
`lastPlannableWeekEnd` (`weekEndOf` of the last plannable Monday), US-06-18-api;
```

with

```text
`lastPlannableWeekEnd` (`weekEndOf` of the last plannable Monday), US-06-18-api, and `reviewable`, whether Reflection reviews the week, from `WeekCalendar.positionOf` and independent of `finalized`, US-08-12-api;
```

## For the human

- Look at `isReviewableWeek` in `apps/api/src/modules/weeks/domain/week.ts`: it is the whole rule.
- It states the bounds of BR-028 a second time beside `pastWeeksOf` (a decision of the plan). The "as
  Reflection does" tests compare the two, so a change of only one of them fails.
- Risk stayed `normal` although `weeks` and `focus` both change; D-08-01 names this story as
  `normal`. The change is a read of one derived fact.
- For US-08-12-web: `reviewable` is also `true` for a finalized week, so the banner link is for a
  week with `reviewable: true` and `finalized: false`.
