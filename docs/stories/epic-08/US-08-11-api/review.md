---
artifact_type: review
story: US-08-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T21:38:30Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-11-api — Review

## Verdict

PASS — every check passes, each AC is asserted by a passing e2e case, and the one blocking finding of
version 1 (F1) is resolved by a technical repair that changes no expectation.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; api lint 0 warnings; unit tests api 3994, web 14318 passed; 3 web lint warnings, none in this diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 110 files, 1144 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 67 files, 1572 passed |
| `node scripts/pattern-check.mjs e93666c`; the same with `--gate` | 0 | 0 lines to fix |

All run again for this version. The diff is one new file, `apps/api/test/reflections-week-locked.e2e-spec.ts`.

**Test repair.** Its SHA-256 is now `f5715aca…`, as `implementation.md` states, and differs from `tests.md`
(`7f53b041…`). The file is untracked, so Git holds no earlier text; undoing the recorded repair gives a file
with exactly the `tests.md` hash, so the diff below is complete:

- the import of `progressEventFullRowsOf` and its type; `before.eventRows` typed with it;
- the local `eventRowsOf` deleted, its three calls replaced.

The helper reads all seven columns of `goal_progress_events` for the same Workspace, so nothing is compared
less. No assertion, expected value or case changed: technical, and listed under Test repairs.

## AC coverage

All in `apps/api/test/reflections-week-locked.e2e-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | "refuses to %s a Contribution of the finalized week" (5); "refuses to %s after its Goal was archived and restored" (2) | yes |
| AC-2 | "keeps the Progress Events and reads them as finalized"; "accepts a progress update in the current week, beside the Events of W" | yes |
| AC-3 | "refuses to create or change a plan of a finalized week and keeps its versions" | yes |
| AC-4 | "changes only finalization on the Dashboard across Finalize"; "changes only allTimeMinutes and progress of a Goal after current-week activity"; after each refused request: `expectRefused` | yes |
| AC-5 | "refuses to save the answers…"; "answers the first finalizedAt to Finalize repeated…"; "has no DELETE…"; "offers no other operation under /reflections"; "keeps the review, the answers and finalizedAt after all requests" | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved (was blocking) | Readability | `apps/api/test/reflections-week-locked.e2e-spec.ts:242` | The local copy of `progressEventFullRowsOf` is gone; the support helper is called at lines 242, 430 and 455 | None |
| F2 | non-blocking | Test design | `apps/api/test/reflections-week-locked.e2e-spec.ts:326` | The two cases after a Restore are picked from `contributionChanges` by their display names. Renaming a case would silently drop it from the CON-AC-28 proof. Today both run (`afterRestore`) | Optional: name the two changes as constants and use them in both tables |

## Promote

None.

## For the human

- Look at `finalizedWeek()` (the setup: both weeks finalized over HTTP, no SQL) and `expectRefused` (exact
  status and body, then every account row and the Dashboard compared).
- The tests passed on their first run, by design. `tests.md` records that 12 of the 17 fail when the
  Finalize of W is left out; I did not repeat that experiment.
- The plan refusals of AC-3 answer `422 week_in_past` because the week is past, so they would pass without
  the finalized check too. The spec accepts this (E2, A1); `409 week_finalized` stays proven on seeded
  weeks by the existing plan tests.
