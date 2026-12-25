---
artifact_type: test_report
story: US-07-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T21:33:38Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-07-web — Tests

## Tests

Paths under `apps/web/`. `an/` = `src/features/analytics/components/`, `dg/` = `an/dashboard-gate/`.
Component rows that check a text run in `en` and `uk`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1, 2, 4 | `src/lib/api/get-dashboard.spec.ts` | "returns the %s week finalization %s unchanged, with and without a plan"; `mapped` carries `finalization`, and "asks for the %s period" sends and expects a status | unit, update |
| 5 | same | "returns unexpected for the %s week with %s" (8 cases) | unit, update |
| 1, 2, 4 | `an/past-week-badge-gate/index.spec.tsx` | "in %s for a %s week %s shows its badge" | component |
| 5 | same | "renders nothing for %s" | component |
| 1, 2 | `dg/index.spec.tsx` | "in %s for a %s week %s shows its banner above the Summary" | component, update |
| 1 | same | "has no link that edits in a not finalized week with a plan" | component, update |
| 4 | same | "in %s says why a week before the first week of use has no review" (with and without a plan) | component, update |
| 5 | same | "shows neither banner nor line on %s" (first draws a previous week's banner as a positive control) | component, update |
| 3 | same | "in %s on the previous week, %s, links to its Contributions only with time" (1230 min and 0 min in one test; replaces the delivered "two disabled pills" case) | component, update |
| 1 | `dg/dashboard-sections.spec.tsx` | "keeps the banner of a past week over the version choice" | component, update |
| 5 | `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | "puts each read in a PeriodBoundary with its fallback" (now two boundaries) | component, update |
| 5 | same | "puts the past week badge in the title in its own PeriodBoundary" | component, update |
| 1-4 | `src/features/i18n/utils/app-shell-messages.spec.ts` | "has the spec texts in %s" (seven new keys) | unit, update |
| 3 | `e2e/dashboard.browser-spec.ts` | "keyboard path to the contributions of the previous week" | browser check, update |
| 3, 4 | `e2e/no-horizontal-scroll.browser-spec.ts` | "Dashboard before the first week of use %s has no horizontal scroll at 320 px (%s)" | browser check, update |
| story, Test cleanup | both browser specs | red-run comments and `toBeDefined()` on message keys removed at the lines the plan names; no other expectation changed | browser check, update |

Setup only, no expectation changed:

- `src/test/fixtures/dashboard-week.ts`: `dashboardWeek()` takes `finalization` from `period`.
- `dg/index.spec.tsx`, "reads no eligible Goal on the Previous Week without time": the spread week has
  `finalization: 'not_finalized'`.
- `e2e/dashboard-data.ts`: new export `previousWeekTime(page, goalId)`.

## Stubs

| File | Content |
| --- | --- |
| `src/features/analytics/components/past-week-badge-gate/index.tsx` | `PastWeekBadgeGate(props: DashboardGateProps)` throws `not implemented` |
| `src/features/analytics/index.ts` | exports `PastWeekBadgeGate` |

## Red run

`pnpm exec vitest run` in `apps/web`: exit 1, 58 tests fail, all in the files above.

| Failing tests | Count | Fails at |
| --- | --- | --- |
| `get-dashboard`: accepted and updated cases | 12 | `toEqual`/`toStrictEqual`: result has no `finalization` |
| `get-dashboard`: "returns unexpected for the %s week with %s" | 8 | expected `unexpected`, received `ok: true` |
| badge gate: all | 13 | stub throws `not implemented` |
| dg: banner (8), no editing link (1), neither (3, positive control), version choice (1) | 13 | `getByRole('status')`: none |
| dg: line before the first week | 2 | `getByText` of the line: none |
| dg: links only with time | 6 | links expected the one Contributions link, received `[]` |
| page: two boundaries; badge in the title | 2 | length 2, received 1; length 1, received 0 |
| `app-shell-messages` en, uk | 2 | `dashboard` lacks the new keys |

`pnpm --filter @archipelago/web test:browser dashboard.browser-spec.ts no-horizontal-scroll.browser-spec.ts`
(dev servers already running): exit 1, 129 pass, 33 fail.

| Failing tests | Runs | Fails at |
| --- | --- | --- |
| "keyboard path to the contributions of the previous week" | 3 (all engines) | links in the comparison region: expected 1, received 0 |
| "before the first week of use" (`en`/`uk`, with/without time) | 8 (Chromium, Firefox) | `TypeError` reading `dashboard.pastWeek.beforeFirstWeek`: the key is missing (after sign-up, seeding and the Summary) |
| WebKit, `no-horizontal-scroll`: 18 delivered and the 4 new | 22 | environment, not the story: 30 s test timeout with parallel workers, in the delivered ones at `signUp` (`locator.check` on the terms checkbox) |

For the last row: `--project=webkit --workers=1` on `no-horizontal-scroll.browser-spec.ts` gives 38
pass and the 4 new tests fail at the same `TypeError`. Run WebKit with `--workers=1` if the timeouts
return.

Other checks: `pnpm --filter @archipelago/web lint` has 0 errors and 3 warnings, none in a file of
this story. `node scripts/pattern-check.mjs --gate` finds nothing. `typecheck` fails in these test
files until IMPLEMENTATION adds `finalization` and the message keys.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-1 | Sign in with an account created before the previous week, whose previous week has a confirmed plan and is not finalized. Set the viewport to 320 px. Open `/en/dashboard?period=previous`, then `/uk/dashboard?period=previous`, and scroll to the end. | The badge "Past week · Not finalized" / «Минулий тиждень · Не фіналізовано», the not finalized banner and every figure of the cards, comparison, Focus Goals and Insights are readable; the page has no horizontal scroll. | One screenshot per language, and `scrollWidth` and `clientWidth` of the document |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/test/fixtures/dashboard-week.ts` | `93f456eba606100dacfbf0e548980218e5bc629184b5dc7b245fc1d2608d5b59` |
| `apps/web/src/lib/api/get-dashboard.spec.ts` | `edb2f9fbc3744b377c71552b86b3e2b78c3510bd8efdeb51fb85d98cea913e18` |
| `apps/web/src/features/analytics/components/dashboard-gate/index.spec.tsx` | `7bde6db6bdf46f9093c34de26beb0222456ec48c84c381ab471e4ca77bb4dd88` |
| `apps/web/src/features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx` | `0b9ff80d1df1dc96c038fc39e1450dfedb062aadfc05e4c16ab610c4e4461082` |
| `apps/web/src/features/analytics/components/past-week-badge-gate/index.spec.tsx` | `2e9e7dc0021d320cbbcc05a60ebc1eb2fee4e7d84c0faa7489f22131df2b95b3` |
| `apps/web/src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `9250a8aa89bc7bc440add8b2f457a43ef1b52d5476d9e6861ef59c0510d7eb5d` |
| `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts` | `cf7613df2e07cee033127be286b9fd6bf55affcead0c58c4a38c76b6cbbaee78` |
| `apps/web/e2e/dashboard-data.ts` | `f727ea664e4530647351c95753de50e624791ddf28ac1a1ac361a0a127a15954` |
| `apps/web/e2e/dashboard.browser-spec.ts` | `5cc9a2e9a4c17b7bf9531efa4667615965c84d197b496af4d739147ce7f1326b` |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `c0b01471af3a69681a36d6a3c0a7dc6accaeae9428d9ae5b54ac92f82d1f55d5` |
