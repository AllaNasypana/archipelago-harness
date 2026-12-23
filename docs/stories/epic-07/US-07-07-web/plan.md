---
artifact_type: implementation_plan
story: US-07-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T20:58:30Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-07-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-07-web — Implementation plan

## Approach

The adapter starts returning the api's `finalization`, and two Server Components draw from it: a badge gate in the page title and a notice at the top of `DashboardGate`'s body. Both use the cached `requireDashboard` read, so no request is added. `NoPlanComparison` gives its delivered Contributions link a second address and label for a Previous Week with time. Only existing parts are used (`LockBadge`, `Banner`, `.hint-line`, `contributionListHref`).

## Changes

Under `apps/web/src/`; `an/` = `features/analytics/`. Regenerate nothing: the api client already has `finalization`.

| # | File (create / modify) | What and why | AC |
|---|---|---|---|
| 1 | `lib/api/get-dashboard.ts` (modify) | `DashboardWeek` gains `finalization: DashboardResponseDto['finalization']`. `toDashboardWeek` accepts `null` only for `current` and one of the three values only for `previous`, else `null` (a missing key fails for both periods), and carries the field with and without a plan | 1-5 |
| 2 | `features/i18n/messages/en.json`, `uk.json` (modify) | The seven keys of spec → Strings, `en` and `uk` | 1-4 |
| 3 | `features/contributions/index.ts` (modify) | Also export `contributionListHref(locale, filters): string` | 3 |
| 4 | `an/components/dashboard-gate/past-week-notice.tsx` (create) | `PastWeekNotice({ locale: Locale; finalization: DashboardWeek['finalization'] }): ReactElement \| null`: the banner or line of spec → UI states; line = `p.hint-line` with `Info` in `.line-icon` | 1, 2, 4, 5 |
| 5 | `an/components/dashboard-gate/no-plan-comparison.tsx` (modify) | Props: `locale`, `week: Pick<DashboardWeek, 'period' \| 'weekStart' \| 'weekEnd' \| 'trackedMinutes'>`, `link`. One link markup for both periods, only address and label differ: previous uses `contributionListHref(locale, { from: weekStart, to: weekEnd })` and `viewPreviousContributions`; current keeps its address and key. Previous: `action` is that link when `trackedMinutes > 0`, else `undefined` | 3 |
| 6 | `an/components/dashboard-gate/index.tsx` (modify) | Pass `week` to #5. Draw #4 first in two returns only: the no-plan comparison one and the with-plan one (before `DashboardSections`, outside it, so the version choice does not move it; its `key` stays). Not on the Load error or Empty Dashboard returns | 1-5 |
| 7 | `an/components/past-week-badge-gate/index.tsx` (create) | `PastWeekBadgeGate(props: DashboardGateProps): Promise<ReactElement \| null>`: parses the period and reads `requireDashboard` as `PlanLinkGate` does; nothing for a `null` week or `null` finalization; does not look at `week.current`. `LockBadge` for `finalized`; one `badge badge-neutral whitespace-nowrap` span for the other two, labels per spec → UI states | 1, 2, 4, 5 |
| 8 | `an/index.ts` (modify) | Export `PastWeekBadgeGate` | 1, 2, 4 |
| 9 | `app/[locale]/(protected)/dashboard/page.tsx` (modify) | In `PageHeader` children, after the `CurrentWeekBadge` boundary, #7 in its own `PeriodBoundary` with `fallback={null}` | 1, 2, 4, 5 |

## Impact

- Setup only, no expectation changes (`TEST_FIRST`): `test/fixtures/dashboard-week.ts` `dashboardWeek()` defaults `finalization` from the period (`previous` → `not_finalized`, else `null`); `dashboard-gate/index.spec.tsx` "reads no eligible Goal on the Previous Week without time" spreads `period: 'previous'` over a current week and needs the matching `finalization`.
- Existing Previous Week component specs will also render a banner (`h2`, `role="status"`); only the rows marked `update` below change an expectation.
- Unchanged: the Current Week, the header plan link, `CurrentWeekBadge`, the skeletons, the Load error, the order of sections.
- Requests: still one Dashboard read per render; nothing grows with user data. No write, no lock.
- The module map's web `analytics` row still announces this story; it is updated at acceptance, not here (spec → Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 6 | Suspense | The badge read sits in its own `PeriodBoundary`; the notice streams with the sections; the page awaits no `searchParams`: #6, #7, #9 |
| 7 | BFF errors | Only the body check grows; a wrong body is `unexpectedFailure`, the Load error: #1 |
| 8 | File roles | A new gate in its own folder; the notice flat beside its one user; features imported through `index.ts`: #3, #4, #7, #8 |
| 9 | Styles | `LockBadge`, `Banner`, `.badge`/`.badge-neutral`, `.hint-line`, `.line-icon`, `.icon-link` reused; no new class or token; one link markup in #5: #4, #5, #7 |
| 9a | Interactive elements | The only new control is a text link with the delivered `.icon-link` states: #5 |
| 10 | Localization | All texts from both message files; the address keeps the locale: #2, #3, #5 |
| 12 | Tests | Component/unit rows in `en` and `uk` where text is checked; browser checks use `signUp(page)` and BFF calls only |

## Decisions

No new library, pattern or ADR. `searchParams` stays a promise awaited in the gate (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`), inside `<Suspense>` (`…/01-app/02-guides/instant-navigation.md`); the link is `next/link` (`…/01-app/03-api-reference/02-components/link.md`). The dates of the link are the api's (ADR-014).

## AC → test matrix

Component rows that check a text run in `en` and `uk`. Spec paths are under `apps/web/src/`; `dg/` = `features/analytics/components/dashboard-gate/`.

| AC | Test level | Test file | Cases |
|---|---|---|---|
| 1, 2, 4 | unit | update `lib/api/get-dashboard.spec.ts` | accepted: `current` → `null`, `previous` → each of three values, returned unchanged, with and without a plan. Update: `mapped` carries `finalization`; in "asks for the %s period…" the `previous` body sends and expects a status. "another period than asked" keeps `finalization: null`, so only the mismatch refuses it |
| 5 | unit | `lib/api/get-dashboard.spec.ts` | `previous` + `null`, `current` + a status, unknown value, missing key → `unexpected`; each body is valid apart from `finalization` (its `period` is the asked one) |
| 1, 2, 4 | component | `features/analytics/components/past-week-badge-gate/index.spec.tsx` | exact label per status; `not_finalized` and `finalized` with and without a plan; `outside_reflection` without one; lock icon only for `finalized` |
| 5 | component | same file | nothing for the Current Week; nothing for a failed read |
| 1, 2 | component | `dg/index.spec.tsx` | per status, with and without a plan: one `status` with exact title and description, before the Summary, no line |
| 1 | component | `dg/dashboard-sections.spec.tsx` | not finalized, two versions: banner unchanged and before the Summary after Original Plan is chosen |
| 1 | component | `dg/index.spec.tsx` | not finalized with a plan and Underallocated Plan insight: four sections; the body's only links are to Goal Details |
| 4 | component | `dg/index.spec.tsx` | `outside_reflection`: exact line before the Summary, no `status` |
| 5 | component | `dg/index.spec.tsx` | no `status` and no line: Current Week with and without a plan, Load error |
| 3 | component | update `dg/index.spec.tsx` "in %s on the %s week with %d minutes shows the block and two disabled pills (AC-5)" | for each of three statuses: 1230 min → the body's only link is Contributions with exact `from`/`to` and label; 0 min → `0 min`, no link. Both: No confirmed plan, only the two disabled pills, no Create Weekly Plan |
| 5 | component | update `app/[locale]/(protected)/dashboard/page.spec.tsx` | "puts each read in a PeriodBoundary with its fallback (AC-5)": two boundaries in the children, pick the body's by `DashboardGate`. New case: `PastWeekBadgeGate` in the title, own `PeriodBoundary`, `fallback` `null` |
| 1-4 | unit | update `features/i18n/utils/app-shell-messages.spec.ts` | the `dashboard` object gains the seven keys, both languages |
| 3, 4 | browser check | `apps/web/e2e/dashboard.browser-spec.ts` | new account, time in the previous week: Tab from the Previous Week pill focuses the link; Enter opens Contributions with that week's `from` and `to` |
| 3, 4 | browser check | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | 320 px, `en` and `uk`, previous week, with time and with 0 min: line visible, link visible with time, absent with 0 min; no horizontal scroll |
| 1 | manual, deferred | — | account older than the previous week, 320 px, `en` and `uk`, Not Finalized with a plan: badge, banner and every figure readable, no horizontal scroll |
| — (story → Test cleanup) | browser check | update `apps/web/e2e/dashboard.browser-spec.ts` | remove the red-run comments at lines 110–111, 213, 240, 290 and the `toBeDefined()` on message keys at 214, 241, 292, 340; nothing else |
| — (story → Test cleanup) | browser check | update `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | the same at comments 97, 166, 234, 307 and `toBeDefined()` 145, 148, 167, 240, 367; nothing else |

Notes for `TEST_FIRST`:

- Cleanup line numbers are those of the base commit, so clean before adding tests. Other comments and the lazy `title: () =>` entries stay.
- New browser checks read the new message keys inside the test body (a top-level read of a missing key fails the whole file in the red run); no comment about it and no `toBeDefined()`.
- Time in the previous week: `dashboardData(page, { hasTime: false, hasPlan: false })`, then `bffCall` `POST /api/contributions` dated the day before this week's `weekStart` (`GET /api/weeks/today`); the expected `from`/`to` come from `GET /api/weeks/of?date=<that day>`. One exported helper in `apps/web/e2e/dashboard-data.ts` serves both specs; no new `dashboardData` option.
- WebKit uses `Alt+Tab`; wait for the Summary before focusing the pill.
- Loading and page re-read need no new test (spec → notes under Tests).

## Checks

Beyond the baseline: `pnpm --filter @archipelago/web test:browser dashboard.browser-spec.ts no-horizontal-scroll.browser-spec.ts` (needs `pnpm db:up` and `pnpm dev`), `node scripts/pattern-check.mjs --gate`, `pnpm format:check`.
