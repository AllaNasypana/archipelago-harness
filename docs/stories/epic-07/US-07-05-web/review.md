---
artifact_type: review
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T19:10:55Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
---

# US-07-05-web — Review

## Verdict

PASS — every AC has a passing test and nothing is blocking; the first full browser run had one
sign-up timeout in a test of US-07-04-web, and an unchanged second full run passed.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 11 from the cache; web 14129 tests, api 3781; web lint 3 warnings, none in a file of this story |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm --filter @archipelago/web test:browser`, run 1 | 1 | 140 passed, 1 failed: Chromium, `add-contribution-link.browser-spec.ts:76` (US-07-04-web), 30 s timeout in `signUp` waiting for `/en/welcome`, before the test reached its own steps. All 21 runs of this story's cases passed |
| that spec file alone | 0 | 27 passed |
| `pnpm --filter @archipelago/web test:browser`, run 2, nothing changed | 0 | 141 passed in Chromium, Firefox and WebKit, against the `pnpm dev` already running from this repository's `apps/web` |
| `node scripts/pattern-check.mjs fab4bf3`, and `--gate` | 0 | nothing found |
| SHA-256 of the 11 files in `tests.md` | - | all equal; no test repaired |

## AC coverage

Paths under `apps/web/`; `gate/` is `src/features/analytics/components/dashboard-gate/`.

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `insight-view.spec.ts`; `gate/insights-section.spec.tsx` (list, order); `gate/index.spec.tsx`, "draws the Insights after the Focus Goals"; `get-dashboard.spec.ts`, insights block; `app-shell-messages.spec.ts`; 320 px, two versions (en, uk) | yes |
| 2 | `gate/dashboard-sections.spec.tsx`, "shows the chosen version's insights with its values", "shows the new insights of the chosen Original after a re-read" | yes |
| 3 | `gate/insights-section.spec.tsx`, "says so in one line" (4); `gate/index.spec.tsx`, "draws no Insights ... without a plan" (2); 320 px, no insight (en, uk) | yes |
| 4 | `gate/dashboard-sections.spec.tsx`, two Edit Plan cases; `gate/index.spec.tsx`, Add Contribution under both versions; `gate/insights-section.spec.tsx`, links block; `e2e/dashboard.browser-spec.ts`, keyboard path; 320 px, both links (en, uk) | yes |
| 5 | `gate/index.spec.tsx`, "keeps the text without a link ..." (empty, failed) and the "reads no eligible Goal" cases; ended session: existing `require-eligible-goals.spec.ts` | yes |
| 6 | `dashboard-fallback/index.spec.tsx` (en, uk); existing loading case at 320 px | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `e2e/dashboard.browser-spec.ts:240-241`, `e2e/no-horizontal-scroll.browser-spec.ts:223, 229` | The `toBeDefined()` checks on the message keys and their two comments served the red run only and are redundant now; they hide nothing, since the steps after them assert the behaviour. Not blocking: the same lines of US-07-03-web were accepted, and removing an assertion is not a technical test repair | Your choice: remove them here and in the earlier cases together, or leave them |
| F2 | non-blocking | Test design | `gate/index.spec.tsx`, "reads no eligible Goal in a current week with time" | The fixture has no insight, so the case would still pass if the read were made for any insight instead of Missing Activity only. The code is right (`gate/index.tsx` checks the kind), and the case is the one the spec lists | Give that week an `unplanned_attention` insight when the file is next changed |

The one deviation from the plan, `isNumber` in `lib/api/body-checks.ts`, is justified: it replaces the
inline check of `isShare` instead of repeating it.

## Promote

`P1` — `docs/architecture/module-map.md`, web features, replace the `analytics` row with:

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan two disabled pills and a text; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Empty states, the Previous Week by its status and the Updated notice follow | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D71, D73, D74, D-07-03, D-07-06, D-07-07, D-07-08 |

`P2` — `apps/web/docs/patterns/09-styles.md`, append to the `.status-icon` bullet:

A smaller round icon holder beside a text or a figure uses `.icon-circle` (`components.css`: `flex shrink-0 items-center justify-center rounded-full`); the caller adds its size and the token pair. (US-07-05-web)

No index line changes.

## For the human

- **Browser run 1:** I did not establish why the sign-up did not reach Welcome. The page snapshot shows
  the register form still open with the focus in Full name, which suggests a refused submit rather than
  a slow navigation; that is an inference. The story changes neither `signUp` nor registration, and the
  failure did not come back in two later runs. If it returns, it needs its own look.
- **To look at:** `/uk/dashboard` with a plan under 100% and no time: both insights with their links.
- **Accepted by the spec:** in a current week with a plan and no time, the skeleton also waits for the
  eligible Goals, all pages of them, and each page re-read repeats that read.
- The Previous Week with a plan is proven by component tests only: the BFF cannot plan a past week.
- `tests.md` has no deferred manual checks.
