---
artifact_type: review
story: US-08-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T09:28:04Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-02-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 11 replayed from the cache, web build executed; web 14446 tests, api 4005; web lint 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 345 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` of this repository |
| `node scripts/pattern-check.mjs cc02a23` | 1 | 4 lines, all §9 in `comparison-table/index.tsx` (64, 67, 70, 73); covered by an exception, see below |
| SHA-256 of the 21 files in `tests.md` | — | all equal; no other test file changed, so no test repair |

The §9 exception holds: `09-styles.md`, data tables, keeps column widths, paddings and hide classes in
the table's JSX. The markup is the delivered Dashboard table, moved without a change of class.

## AC coverage

Specs are under `apps/web/`; "gate" is `reflection-view/week-review-gate.spec.tsx`, "view" is
`reflection-view/index.spec.tsx`, "browser" is `e2e/reflection-week.browser-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | gate "header and cards"; `get-week-review.spec.ts` "request and body"; browser "opens a past week…", "shows a Contribution added later…" | yes |
| AC-2 | gate "versions"; `version-pills` spec; browser "opens a past week…" | yes |
| AC-3 | gate "shares"; moved `comparison-table` and `deviation-tone` specs, same expectations | yes |
| AC-4 | gate "without a value"; `no-plan-comparison` spec; browser "reaches the contributions…" | yes |
| AC-5 | view "with a week that is no date"; `require-week-review.spec.ts`; adapter "keeps a 400 on week"; browser "replaces … with the overview, and Back leaves" (2) | yes |
| AC-6 | `reflection-fallback` spec; view "gives its boundary…"; gate "load error"; adapter "failures" | yes |
| AC-7 | gate "focus after Try again"; browser keyboard checks; `no-horizontal-scroll.browser-spec.ts` "Reflection week …", `en` and `uk` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `reflection-view/week-sections.tsx`, `dashboard-gate/dashboard-sections.tsx` | Both wire `ComparisonSection` with `VersionPills` in the same way. The plan (#17) asks for this composition, and each file has its own other sections | None now; fold the two if a third page needs them |

What was read and gave no finding:

- **Mockup.** `02-reflection-week.html` with `weekPage`, `summary` and `comparison`: the header, cards,
  pills, no-plan block and error block match, except where the spec states that the mockup does not win.
- **Keyboard order.** The browser walk covers a planned and an outside Goal: in the Current Plan of its
  data the second Goal is outside.
- **Boundaries and security.** The read is `server-only`, with the bearer from `getLiveAccessToken`,
  `no-store` and the timeout; only shown fields leave the adapter, and nothing is logged. `week` must
  have the date shape and is encoded in the path. Only a `400` on `week` redirects, to a fixed path.
- **Contract.** The adapter matches `US-08-02-api`: both versions or neither, `null` shares exactly at
  0 minutes, any other shape is the Load error.
- **Data access.** One api read per week page and no list request; the overview is mounted only
  without a `week`. There is no write, so the concurrency questions do not apply.
- **Moved parts.** Compared with their old versions: only `period` → `isPast`, types and imports
  differ, and in `no-plan-comparison` the caller now gives the link and the step, as the spec asks.
  The Dashboard specs pass untouched, and no old file or import is left.
- **Deviations from the plan.** Both are justified: `SummaryShares` in `types.ts` follows §8, and
  `DashboardFallback` no longer calls a hook.

## Promote

No pattern. `docs/architecture/module-map.md`, web features table:

**Row `reflections`** — replace with:

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; it does not import `analytics`; the web computes no week, share or deviation; the other parts of the week page and the finalization are later stories | delivered | EPIC-08, ADR-013, ADR-014, ADR-019, BR-024, BR-025, BR-026, D59, D60, D62, D-08-10, D-08-11, D-08-12 |

**Row `analytics`** (web) — replace with (one sentence added, on the shared parts):

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web, US-07-06-web, US-07-07-web, US-07-08-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan and with time, or in the Previous Week, two disabled pills and a text; in a Current Week without a plan `requireNextStep` (`server-only`) picks the one step that can succeed from `requireEligibleGoals` of `focus`, then `requireAllProjects` and, without time, `requireHasAnyGoal` of `goals`, each read only while the step is open: with time its link and a Contributions link stand in the comparison block, without time the Empty Dashboard replaces every section under the cards (Create Weekly Plan with Add Contribution, Create First Project, Create First Goal, all Goals or all Projects); a failed read leaves the block without the step, or without time is the Load error; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the Summary Cards, their skeleton, the Attention Comparison, its version pills and its no-plan block are parts of `components/ui` typed on `ComparedVersion` (`lib/api/version-attention.ts`), shared with `reflections` (US-08-02-web); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Previous Week by its status (US-07-07-web): `finalization` as the api gives it (an answer whose value does not fit its period is the Load error) alone selects the title badge (`PastWeekBadgeGate`) and the notice above the cards (`PastWeekNotice`: the not finalized or finalized banner, or the line of a week before the first week of use), with or without a plan; without a plan and with time its block links to the Contributions of that week (`contributionListHref` of `contributions`); Review Week comes with EPIC-08 (D-07-02); after a save made in this tab (`lib/utils/dashboard-save-store`) the return to the page, Back included, re-reads values asked for before it, and the status line Updated shows for 5 s when what the page draws for the week differs from what this tab last showed (`UpdatedNotice`, `utils/dashboard-read-store`, a server-made `weekSnapshot`; finalization alone does not count); `KeptContent` keeps the output of every gate over a failed background re-read, never over a save or for another week (US-07-08-web) | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D69, D71, D73, D74, D-07-02, D-07-03, D-07-04, D-07-06, D-07-07, D-07-08, D-05-22, D56, D-07-05, D-07-09, D-07-10 |

## For the human

- **Look at:** `week-review-gate.tsx` (one header for both outcomes, which the focus after Try again
  needs) and the two `<Suspense>` boundaries in `reflection/page.tsx`.
- **Full page load:** until the streamed part is swapped in, and always without JavaScript, the page
  column is empty, for the overview too, whose header was in the first flush before. This
  touches web-patterns §6 (a static frame at once) and is no finding: the approved spec sets the empty
  outer fallback, because a static header cannot know which view the URL asks for.
- **Open for US-08-06-web:** a failed background re-read replaces the shown week and drops the focus of
  a pill or link inside it (spec-review F4, C2).
- **Not seen in a browser:** the Finalized state (the web cannot finalize yet) and the week's Load
  error (the read is on the server, so Playwright cannot stub it). Component tests cover them; US-08-01-ops AC-2 has the finalized week at 320 px.
- `tests.md` has no deferred manual check.
