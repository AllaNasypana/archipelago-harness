---
artifact_type: review
story: US-08-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T06:20:34Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-02-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0 | both clients generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 10 from the cache (all api tasks); api 3885 and web 14318 tests passed; api lint 0 warnings; web lint 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 104 files, 1101 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 62 files, 1441 passed |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0 | `packages/api-client` unchanged by the run |
| `node scripts/pattern-check.mjs f256d39`, `--gate` | 0 | nothing found |
| SHA-256 of the 6 test files | — | all equal `tests.md`; no test repair |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `test/reflections-week-review.e2e-spec.ts`: whole body with Original ≠ Current, same numbers as the Dashboard, finalized instant, `no-store`; `get-week-review.spec.ts`: minutes only after the finalized state | yes |
| AC-2 | `test/reflections-week-review.e2e-spec.ts`: no plan with time, plan without time, neither (no week row written) | yes |
| AC-3 | `test/reflections-week-review.e2e-spec.ts`: figures after create, edit and delete through the api | yes |
| AC-4 | `reviewable-week.spec.ts` (bounds), `week-review.params.dto.spec.ts` (E1, E2), `get-week-review.spec.ts` (a refusal reads nothing more), `test/reflections-week-review.e2e-spec.ts` (wiring of E1–E3, week before the first with data) | yes |
| AC-5 | `test/reflections-week-review.e2e-spec.ts`: both sides of a timezone change, another Workspace; `reviewable-week.spec.ts` (Sunday, timezone) | yes |
| E4, E5, contract, fixed reads | `test/reflections-week-review.e2e-spec.ts`, `test/openapi.e2e-spec.ts`, `get-week-review.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/analytics/contracts/index.ts:12` | `goalOf`, `plannedGoalOf` and `versionOf` are published under names that do not say they map attention responses. The plan chose to keep the present names | Optional: rename when another module needs them; nothing now |

Nothing to note under Boundaries, Security, Data access and Concurrency: the read runs in one Unit of
Work, every query is scoped to the Workspace resolved from the principal, the number of reads is
fixed, and nothing is written or locked. `WeekNotReviewableError` alone is mapped to `400`; other
errors are rethrown.

## Promote

No pattern or index line. Two rows of `docs/architecture/module-map.md` → Backend modules replace the
present ones.

`P1` — row `analytics`:

| `analytics` | The attention calculation: `WeekAttention.of({ caller, week }, tx)` in `contracts/` (`week` is a `WeekRef` the caller resolved through `WeekCalendar`; one week per call, caller's `tx`): tracked minutes, each Goal's minutes and, per Original (number 1) and Current (number = plan `version`), Focus / Unplanned minutes and unrounded shares; `null` versions without a plan, `null` shares at 0 tracked; live Goal state through one `summariesOf`; stores nothing; the read `GET /analytics/weeks/{week}/attention` (`200` any Monday, `no-store`, no `403`/`404`), US-06-11-api; the Dashboard read `GET /analytics/dashboard?period=current\|previous` on top of it: finalization (`null` for the current week, `outside_reflection` before the first week of use), read before the minutes so that `finalized` comes with final minutes, and unrounded deviations per Focus Goal, US-07-01-api; each Focus Goal also has its priority, progress and all-time minutes as they are now, read once for the Goals of both versions, only in the Dashboard read and not in `WeekAttention`, US-07-02-api; each version also lists at most four insights (`missing_activity`, `underallocated_plan`, `unplanned_attention`, `deviation`), derived on each read by fixed rules in display order, the 10 pp threshold and the order judged from integer minutes, equal distances by Goal ID; the api gives kinds and values, the web the texts; only in the Dashboard read, US-07-03-api; `contracts/` also publishes the one deviation formula `deviationOf` (unrounded, `null` when Actual is) and the response classes of a Goal, a planned Goal and a version with their mappers, for `reflections`, US-08-02-api | delivered | EPIC-06, 07, 08 | ADR-011, ADR-014, ADR-017, D-06-23, D-07-01, D55, D69, D73 |

`P2` — row `reflections`:

| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; US-08-01-api; the review read `GET /reflections/weeks/{week}`: one past week from the first week of use with its status and, in `attention`, the figures of `WeekAttention.of` with deviations by `deviationOf`, no formula of its own; the status is read before the minutes, so `finalized` comes with final minutes; later parts of the review go beside `attention` (D-08-11); `ReviewableWeek` in `application/` is the one check that a Monday is reviewable; it throws `WeekNotReviewableError` otherwise (D-08-12); US-08-02-api; no table yet, exports nothing; depends on the `identity`, `workspaces`, `weeks` and `analytics` contracts; drafts and finalization come with later EPIC-08 stories) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, D59, D60, D61, D62, D-06-23, D-08-10, D-08-11, D-08-12 |

## For the human

- Look at `reflections/application/reviewable-week.ts`: it asks `pastWeeks` for the one week before the
  next Monday and compares it with the asked one. US-08-06-api and US-08-08-api reuse it, and must
  validate that `week` is a Monday first, because the class does not.
- `analytics/contracts` now publishes response classes and mappers from its `presentation/`, as
  the approved spec says. A change of those classes changes three responses: the week attention, the
  Dashboard and the review.
- Accepted by the spec: a read that runs while the week is being finalized may answer `pending`; the
  next read shows `finalized`. No code finalizes a week yet.
- Names and states of a finalized week stay live until US-08-10-api (D-08-02).
- No deferred manual checks.
