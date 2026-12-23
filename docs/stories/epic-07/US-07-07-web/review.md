---
artifact_type: review
story: US-07-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T21:44:38Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-07-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and the diff follows the spec and the plan; no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files pass |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (11 from the cache); web 14204 tests in 767 files, api 3781 in 169; 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 379 tests in 22 files |
| `pnpm --filter @archipelago/web test:browser` | 0 | 201 passed in Chromium, Firefox and WebKit, on the dev server already running from this repository's `apps/web` |
| `node scripts/pattern-check.mjs --gate`, and with `ef81d66` | 0 | nothing found |
| SHA-256 of the 10 test files of `tests.md` | — | all equal; no test repair |

## AC coverage

`an/` = `apps/web/src/features/analytics/components/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `an/past-week-badge-gate/index.spec.tsx` "shows its badge"; `an/dashboard-gate/index.spec.tsx` "shows its banner above the Summary", "has no link that edits in a not finalized week with a plan"; `dashboard-sections.spec.tsx` "keeps the banner of a past week over the version choice"; the delivered tests named in the spec | yes |
| AC-2 | the same badge test (the lock only for `finalized`) and banner test, with and without a plan | yes |
| AC-3 | `an/dashboard-gate/index.spec.tsx` "links to its Contributions only with time", three statuses; browser check "keyboard path to the contributions of the previous week" | yes |
| AC-4 | the badge test; `an/dashboard-gate/index.spec.tsx` "says why a week before the first week of use has no review"; browser check "before the first week of use" at 320 px | yes |
| AC-5 | badge gate "renders nothing for %s"; `an/dashboard-gate/index.spec.tsx` "shows neither banner nor line on %s"; `dashboard/page.spec.tsx` "puts the past week badge in the title in its own PeriodBoundary"; `get-dashboard.spec.ts` "returns unexpected for the %s week with %s" | yes |

The strings of both languages equal the spec (`app-shell-messages.spec.ts`). The test cleanup of the
story is complete: neither browser spec has a red-run comment or a `toBeDefined()` on message keys.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Test design | `an/dashboard-gate/index.spec.tsx:607` | The test of the line before the first week of use also runs with a plan, a state that cannot occur (context R5). It gives no false assurance: the state without a plan is asserted too | Optional: keep only the case without a plan |

The Next.js docs the plan cites exist and mark nothing the diff uses as deprecated. Pattern topics 1 and 4, not in
`rules`, were checked too and hold: the new link goes through the list's own `contributionListHref`.
Nothing to note under Boundaries, Security, Contract, Data access and Concurrency: no write, route handler or
request is added, and the badge shares the cached `requireDashboard` read.

## Promote

No pattern. Module map, web features, replace the `analytics` row with:

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web, US-07-06-web, US-07-07-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan and with time, or in the Previous Week, two disabled pills and a text; in a Current Week without a plan `requireNextStep` (`server-only`) picks the one step that can succeed from `requireEligibleGoals` of `focus`, then `requireAllProjects` and, without time, `requireHasAnyGoal` of `goals`, each read only while the step is open: with time its link and a Contributions link stand in the comparison block, without time the Empty Dashboard replaces every section under the cards (Create Weekly Plan with Add Contribution, Create First Project, Create First Goal, all Goals or all Projects); a failed read leaves the block without the step, or without time is the Load error; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Previous Week by its status (US-07-07-web): `finalization` as the api gives it (an answer whose value does not fit its period is the Load error) alone selects the title badge (`PastWeekBadgeGate`) and the notice above the cards (`PastWeekNotice`: the not finalized or finalized banner, or the line of a week before the first week of use), with or without a plan; without a plan and with time its block links to the Contributions of that week (`contributionListHref` of `contributions`); Review Week comes with EPIC-08 (D-07-02); the Updated notice follows | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D69, D71, D73, D74, D-07-02, D-07-03, D-07-04, D-07-06, D-07-07, D-07-08 |

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
- Not Finalized and Finalized are proven in component tests only: a new account reaches neither in a
  browser check, and no user can finalize a week before EPIC-08 (D-07-02).
- To look at: `dashboard-gate/no-plan-comparison.tsx`, where one link now serves both periods. The Current
  Week's block is unchanged, because it is drawn only with tracked time.
