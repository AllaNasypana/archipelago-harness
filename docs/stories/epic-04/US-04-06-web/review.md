---
artifact_type: review
story: US-04-06-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-10T12:31:15Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-06-web — Review

Paths are under `apps/web/src/` unless absolute. AC numbers are the spec's. Base commit `0c5ecc8`.

## Previous round

Version 3 had no blocking finding. The human's second `HUMAN_ACCEPTANCE` comment (Safari `/uk`
hydration mismatch, F6) was handled in `implementation.md` v4:

| Comment part / finding | Status | Evidence |
| --- | --- | --- |
| One shared helper, every `\s` → plain space, used by `formatCalendarRange` and `formatCalendarDate` | resolved | `features/i18n/utils/format-date.ts`: private `plainSpaces` (`/\s/g` → `' '`); both functions return through it; the v3 dash-only regex is gone |
| `en` and `uk` vectors with U+202F / U+2009 / U+00A0 | resolved | `format-date.spec.ts`: exact `toBe` on real ICU (range `en`, `uk` "1–13 груд. 2026 р.", `uk` cross-year; date `en`, `uk`); 6 stubbed range and 4 stubbed date strings as `\u` escapes |
| Re-check in Chrome and Safari, `en` and `uk` | not made | No browser at IMPLEMENTATION or REVIEW; first under **Before accepting** (F4) |
| F3 (duplicate `toTotal`) | still open | non-blocking, human decides |
| F4 (manual check) | still open | non-blocking |
| F6 (widen the normalisation) | resolved | done as the comment asked |

## Verdict

PASS — every check passes, every AC has a passing test, the whitespace fix is in one helper of
`features/i18n` with real-ICU and stubbed vectors; only the browser check remains, for the human.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (web lint/typecheck/test/build cache miss). api 2762 passed; web 484 files, 8532 passed. web lint 0 errors, 3 warnings, all outside the diff (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 17 files, 302 passed |
| `node scripts/pattern-check.mjs 0c5ecc8` | 0 | "nothing found": 17 files, 0 lines |

Every existing caller of `formatCalendarDate` (`goal-details.tsx`, `contribution-table.tsx`,
`date-picker.tsx`) keeps its tests green with the wider normalisation.

Test hashes: 8 of 10 match `tests.md`.

- `contribution-range-total.spec.tsx`: undoing the recorded repair (`void` → `await`) gives back
  `575d41da…`; technical, the only change.
- `format-date.spec.ts` (`2b661dce…`): lines 1–103 plus the closing `});` hash to `3bf173e4…`,
  so every TEST_FIRST case is byte-identical. The rest are the hydration cases the human asked
  for in rounds 3 and 4, recorded in `implementation.md`; the one reversed expectation (stubbed
  `uk` U+202F → plain space) is a round-3 case, not a `tests.md` case.

Framework: `03-file-conventions/layout.md`, `03-file-conventions/route.md`,
`04-functions/use-search-params.md` exist and the diff uses them as the plan cites; nothing
deprecated. The v4 change adds no Next.js API.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `contribution-range-total.spec.tsx` (week + total above the rows' sum, `en`/`uk`; Project/Goal keep "This week"; `count` 0 → range alone); `contribution-range.spec.ts`; gate spec; `layout.spec.tsx` | yes |
| 2 | `contribution-range-total.spec.tsx` (`to`/`from`/both/equal, exact params); `lib/api/get-contribution-total.spec.ts` (4 keys, no `limit`); `total/route.spec.ts` | yes |
| 3 | `contribution-range-total.spec.tsx` (reversed → no line, no fetch); `total/route.spec.ts` (400, no adapter call); `date-range-order-response.spec.ts`; list `route.spec.ts` + `route.int-spec.ts` | yes |
| 4 | `contribution-range-total.spec.tsx` (prefix invalidation refetches); `contribution-total-query.spec.ts` (key under `['contributions']`, outside `'list'`) | yes |
| 5 | `contribution-range-total.spec.tsx` (500, network, unreadable `200` → muted notice, no control, no retry; refetch keeps it; `401 session_*` → redirect; ended refetch keeps old total); `requests/` and `lib/api` specs | yes |
| 6 | `contribution-range-total.spec.tsx` (first read → range; refetch/filter change → dimmed + `aria-busy`; idle → none; no live region) | yes; manual (b) not made |
| 7 | `format-date.spec.ts` (5 vectors × `en`/`uk`, 3 process zones, plain spaces from real and stubbed ICU); `messages.spec.ts`, `intl-scan.spec.ts` | yes; hydration in a browser not made |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Readability | `lib/api/get-contribution-total.ts:21`, `features/contributions/requests/get-contribution-total.ts:4` | Two identical `toTotal` guards, one each side of the server-only boundary (plan D4, as the list does) | (a) keep, as the list; (b) one directive-free guard in `lib/utils`. Human decides |
| F4 | non-blocking | Manual | `tests.md` → manual check | Not run, so no evidence; the hydration fix is proven against real Node ICU and stubbed outputs, not in Chrome or Safari | **Before accepting** |

Boundaries and security (unchanged since v2): the BFF `GET` forwards only parsed
`from`/`to`/`projectId`/`goalId`, answers through `bffErrorResponse`, sends `no-store`, writes no
cookie, has no `withSameOrigin` (pattern 11); the adapter is `server-only`, uses
`getLiveAccessToken`, a timeout, never logs; the browser calls only the BFF; no week or "today"
computed (ADR-014, ADR-017); `Intl` only in `features/i18n` (ADR-020); no retry (ADR-016 §6).

## Promote

- **P1** `apps/web/docs/patterns/04-url-filters.md`, bullet "A paged list (ADR-013)": replace
  "every mutation of a row's data invalidates the list prefix in `onSettled` except on
  `session_ended`." with "every mutation of a row's data invalidates the feature prefix
  (`[<feature>]`, not only `[<feature>, 'list']`) in `onSettled` except on `session_ended`, so
  reads beside the list, such as a total, refresh with it. (US-04-06-web)". Existing rule; no new
  index line.
- **P2** `apps/web/docs/patterns/10-localization.md`, the ADR-020 bullet: after
  "`formatCalendarDate(locale, 'YYYY-MM-DD')` (`medium`, read as UTC)," insert "a range with
  `formatCalendarRange(locale, from, to)` (`medium`, UTC); both return every whitespace as a
  plain space, because ICU versions differ and server text must match the browser's for
  hydration, and a new style rendered on the server does the same (US-04-06-web),". Existing
  rule; no new index line.
- **Module map** `docs/architecture/module-map.md`, web `contributions` row, full row:

| `contributions` | Contributions List page (TanStack `useInfiniteQuery` through `usePagedList` over BFF GET /api/contributions: URL filters from/to/projectId/goalId parsed by contributionFiltersSchema into the key ['contributions','list',<filters>] ({} = current week), a reversed pair never requested and refused by the BFF with 400 date_range_order, 25 rows with Load More, list in the (list) group layout, Loading, Error with Try again, "No contributions this week", "No contributions match these filters" and "Choose a valid date range" states, Finalized badge and no actions on a finalized week's row, columns by width down to 320 px); filter bar in the (list) page slot (ContributionFilterGate: requireTodayWeek + requireAllProjects + requireGoals view all from goals; From/To DatePickers up to the api's today, defaulting to the api's week; Project and Goal Selects, Clear filters focusing From); Add Contribution (`AddContribution` owner of a `FormDialog` in the `(list)` layout, gates for the header action, the empty block with Add or the no-Goal block, and the dialog over `requireContributionForm` = `requireToday` + `requireGoals` from `goals`; BFF `POST /api/contributions` with a `requestId` per opening, refusals as `fieldErrors` under Date or Goal, other failures in the dialog, invalidates `['contributions']`); range and total line (`ContributionRangeTotalGate` in the `(list)` layout over `requireTodayWeek`: "This week · <range>", "Up to <date>", "From <date>" or the URL range via `formatCalendarRange`; total from BFF GET /api/contributions/total, key ['contributions','total',<filters>], `keepPreviousData` dimmed with `aria-busy`, range alone when `count` is 0, muted "Total unavailable" on a failed read, no line for a reversed pair); Edit, Delete, Restore: later EPIC-04 stories | delivered | EPIC-04 |

## For the human

**Before accepting** (F4; your comment asked for it): with the dev server, in **Chrome and
Safari**, open `/en/contributions` and `/uk/contributions` at 320 px, once with no query, once
with `?goalId=<id>&to=<date>`, once with `?from=2026-12-01&to=2026-12-13` ("1–13 груд. 2026 р.",
the reported case) and once with `from` and `to` in different months:

1. The console shows no hydration warning for the range line (both browsers, `en` and `uk`).
2. The line wraps and the page does not scroll sideways.
3. Changing a filter keeps the previous total dimmed until the new one arrives.
4. With the api stopped and a reload, the range stays and "Total unavailable" / "Загальний час
   недоступний" takes the total's place; the rows show their own states.

Keep one screenshot per case.

What to look at: `format-date.ts` `plainSpaces` (the v4 change, now also on every
`formatCalendarDate` caller); plan D1 (a failed read is query data, only `session_ended` throws);
the line in the layout so `keepPreviousData` survives a filter navigation.

Follow-ups: US-04-07-web and US-04-08-web must invalidate `CONTRIBUTIONS_QUERY_KEY` (P1), or the
total goes stale after Edit or Delete. The other date styles (`formatCalendarDay`,
`formatMonthYear`, …) still return raw ICU spaces and could mismatch the same way; out of this
story's scope by your comment.
