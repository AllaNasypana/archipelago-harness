---
artifact_type: review
story: US-08-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T13:05:35Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-11-web — Review

## Verdict

PASS — F1 of version 1 is resolved, every AC is covered by a passing test, all checks pass, and there is no
blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; web lint 0 errors, 3 warnings, none in the story's files; covers the web build of `plan.md` → Checks |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `node scripts/pattern-check.mjs ff3d77a` | 0 | 0 lines |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (default workers, one run) | 0 | 519 passed (Chromium, Firefox, WebKit), 10.5 min |

The browser run used the `apps/web` dev server already listening on port 3000; it was left running.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | gate spec (6 cases), page spec (place), messages spec, `flow` keyboard path, `320` | yes |
| AC-2 | gate spec (5 states), `flow` before the first week, `320` after finalization | yes |
| AC-3 | `flow` Back and sidebar; existing unit and component rows of the plan | yes |
| AC-4 | gate spec (4 cases) | yes |

SHA-256 of the six test files equals `tests.md` v2; no test repair.

## Findings

Previous blocking finding: **F1 resolved**. `expectFinalizedDashboard` (`dashboard.browser-spec.ts`) now counts
the Updated line once, without a retry, right after the badge and the notice are visible. `tests.md` v2 records
the red proof: 9 failures of 9 on a Dashboard that shows the line. That proof was read, not repeated here.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Test design | `apps/web/e2e/past-weeks.ts:60` | The browser suite is unstable at default workers. Both default runs of review version 1 and the one of `implementation.md` v2 failed, a different set each time. In the first and the last, waits of 5 s ran out also in this story's AC-3 tests, among them those inside `finalizeShownWeek`. Other stories' tests failed too, and the runs with 3 or 4 workers passed. The default run of this review passed all 519. This points to load, not to the product; the cause was not traced. During this run the dev server, up for 30 hours, held about 14 GB of memory. | For the human: (a) accept, and run the suite with `--workers=4` or on a freshly started dev server (the second is not tried); or (b) set `workers` in `playwright.config.ts` as separate harness work |
| F3 | non-blocking | Patterns (§9) | `review-week-gate/index.tsx:27` | `w-full whitespace-nowrap sm:w-auto` is now also in `plan-link-gate/index.tsx:29`. Not treated as a §9 breach: three layout utilities are below the four from which `pattern-check.mjs` counts a set, `w-full sm:w-auto` already repeats in the code, and the approved spec and plan fix these classes and leave `PlanLinkGate` unchanged. | For the human: (a) accept; or (b) one home for the width of a header action, in a later story |

Checked with nothing to note: boundaries (`reflections` imports only `auth`, `contributions`, `i18n`: no
cycle; no new read, BFF route or token), security, framework (`next/link` through `ButtonLink`; the doc path of the plan exists), data access
(the one `React.cache` read), concurrency (no write), localization, scope.

## Promote

`P1` — `docs/architecture/module-map.md`, web features: replace the row `analytics` with

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web, US-07-06-web, US-07-07-web, US-07-08-web, US-08-11-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan and with time, or in the Previous Week, two disabled pills and a text; in a Current Week without a plan `requireNextStep` (`server-only`) picks the one step that can succeed from `requireEligibleGoals` of `focus`, then `requireAllProjects` and, without time, `requireHasAnyGoal` of `goals`, each read only while the step is open: with time its link and a Contributions link stand in the comparison block, without time the Empty Dashboard replaces every section under the cards (Create Weekly Plan with Add Contribution, Create First Project, Create First Goal, all Goals or all Projects); a failed read leaves the block without the step, or without time is the Load error; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the Summary Cards, their skeleton, the Attention Comparison, its version pills and its no-plan block are parts of `components/ui` typed on `ComparedVersion` (`lib/api/version-attention.ts`), shared with `reflections` (US-08-02-web); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Previous Week by its status (US-07-07-web): `finalization` as the api gives it (an answer whose value does not fit its period is the Load error) alone selects the title badge (`PastWeekBadgeGate`) and the notice above the cards (`PastWeekNotice`: the not finalized or finalized banner, or the line of a week before the first week of use), with or without a plan; without a plan and with time its block links to the Contributions of that week (`contributionListHref` of `contributions`); `ReviewWeekGate` in the header, after the plan link, links to the Reflection page of that week (`reflectionWeekHref` of `reflections`) only while `finalization` is `not_finalized`, with or without a plan or time; after a finalization answered online the return to the page, Back included, shows Finalized without the link and without the line Updated (D-08-03, US-08-11-web); after a save made in this tab (`lib/utils/dashboard-save-store`) the return to the page, Back included, re-reads values asked for before it, and the status line Updated shows for 5 s when what the page draws for the week differs from what this tab last showed (`UpdatedNotice`, `utils/dashboard-read-store`, a server-made `weekSnapshot`; finalization alone does not count); `KeptContent` keeps the output of every gate over a failed background re-read, never over a save or for another week (US-07-08-web) | delivered | EPIC-07, EPIC-08, ADR-014, ADR-019, BR-025, BR-026, D69, D71, D73, D74, D-07-02, D-07-03, D-07-04, D-07-06, D-07-07, D-07-08, D-05-22, D56, D-07-05, D-07-09, D-07-10, D-08-03 |

No pattern to promote.

## For the human

- Look at the header of a not finalized Previous Week in `uk` at 768 px with the sidebar open: the
  spec review (F2 there) measured that the title breaks inside its words, because the two links do not wrap.
  It is as drawn in the mockup. Not measured again here.
- Accepted states: Back before the finalization is answered, or when the answer arrives offline, may show
  Not finalized with Review Week until the next read (C1; spec → UI states).
- Row DB-21 of the keyboard runbook gets the new Tab stop in US-08-01-ops.
