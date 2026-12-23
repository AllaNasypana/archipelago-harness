---
artifact_type: test_report
story: US-07-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T12:54:45Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-01-web — Tests

Paths are under `apps/web/`; **A/** = `src/features/analytics/`; **D/** = `src/app/[locale]/(protected)/dashboard/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1 | `D/page.spec.tsx` | header, pills and cards in order; tab title; unknown locale | component, update |
| 5 | `D/page.spec.tsx` | each read in a `PeriodBoundary`; frame while URL and reads never settle | component, update |
| 4 | `D/layout.spec.tsx` | banner gate in its own Suspense before the page; account left to the gate | component |
| 1 | `A/components/current-week-badge/index.spec.tsx` | badge by period, no api read | component |
| 1, 6, 7 | `A/components/week-range-gate/index.spec.tsx` | the answer's week; period asked; nothing on a failed read | component |
| 1, 7 | `A/components/period-pills/index.spec.tsx` | named nav, hrefs, one selected pill | component |
| 2, 3, 7 | `A/components/summary-gate/index.spec.tsx` | values, zero, `<0.1%`, week wording, period asked, dash and reason | component |
| 6 | `A/components/summary-gate/index.spec.tsx` | Load error in place of the cards | component |
| 6 | `A/components/summary-gate/dashboard-load-error.spec.tsx` | one refresh, pending, failed again, focus to title, focus elsewhere | component |
| 5 | `A/components/period-boundary/index.spec.tsx` | fallback on a new period; old content on the same key | component |
| 5 | `A/components/summary-fallback/index.spec.tsx`, `week-range-fallback/index.spec.tsx` | busy skeleton cards with status; hidden skeleton line | component |
| 7 | `A/schemas/dashboard-query-schema.spec.ts` | missing, both values, invalid values | unit |
| 1, 6, 7 | `A/utils/require-dashboard.spec.ts` | invalid replaced with no read; period read; session redirect; `null` | unit |
| 1, 2, 3, 6 | `src/lib/api/get-dashboard.spec.ts` | URL, bearer, `no-store`, timeout; listed fields; Body check refusals; failures | unit |
| 1 | `src/components/ui/page-header/index.spec.tsx` | subtitle slot as given | component, update |
| 5 | `src/components/ui/pill-link-skeleton-row/index.spec.tsx` | two pills on request | component, update |
| 1–6 | `src/features/i18n/utils/app-shell-messages.spec.ts` | `dashboard` strings in both locales | unit, update |
| — | `src/components/component-folders.spec.ts` | new guarded root | unit, update |
| 1 | `e2e/dashboard.browser-spec.ts` | period kept by refresh, Back and Forward | browser |
| 1, 4 | `e2e/dashboard.browser-spec.ts` | keyboard path; banner above the title and stays away | browser |
| 7 | `e2e/dashboard.browser-spec.ts` | invalid period ends on the bare URL; Back | browser |
| 2, 3, 5 | `e2e/no-horizontal-scroll.browser-spec.ts` | 320 px: plan and time (with Previous Week), plan and no time, Loading | browser, update |
| 2 | `e2e/dashboard-data.ts`, `src/test/fixtures/dashboard-week.ts` | data helper and fixture | helper |

Unchanged existing tests of the matrix (AC-1 sign-in lands on `/dashboard`, AC-4 dismiss): green.

Dropped from `D/page.spec.tsx` as the plan says: the placeholder, raw `h1`/`p` class and `tabIndex` cases, the two account-branch cases; the banner cases moved to `D/layout.spec.tsx`.

## Stubs

Filled or replaced by IMPLEMENTATION.

| File | Stub |
| --- | --- |
| `src/lib/api/get-dashboard.ts` | types; `getDashboard` throws |
| `A/types.ts`, `A/index.ts` | gate props type; exports without `SummaryCards` internals |
| `A/schemas/dashboard-query-schema.ts`, `A/utils/require-dashboard.ts` | throw |
| `A/components/{period-boundary/{index,keyed-by-period},current-week-badge,week-range-gate,week-range-fallback,period-pills,summary-gate/{index,dashboard-load-error},summary-fallback}` | planned names and props; throw |
| `D/layout.tsx` | returns `children` (a throwing layout would break the page for every browser check) |
| `src/components/ui/page-header/index.tsx` | prop type `subtitleSlot` only |
| `src/components/ui/pill-link-skeleton-row/index.tsx` | prop type `count` only (`void props`) |
| `src/features/i18n/messages/{en,uk}.json` | new `dashboard` keys with `stub…` values, so browser locators resolve; `pageTitle`, `heading`, `placeholder` untouched. Replace with spec → Strings, remove `placeholder` |
| `A/.gitkeep` | deleted (plan #5) |

## Red run

`pnpm --filter @archipelago/web test` (`vitest run`): exit 1; 105 failed, 13827 passed. Every failure is in a file of the table above.

| Failing tests (count) | Where it fails |
| --- | --- |
| `get-dashboard.spec.ts` (23) | stub: `not implemented: current` / `previous` |
| `dashboard-query-schema.spec.ts` (9) | stub: `not implemented` |
| `require-dashboard.spec.ts` (10) | stub throws; redirect and session cases: `NEXT_REDIRECT` expected, `not implemented` received |
| badge (8), range gate (6), pills (7), summary gate (16), load error (4), period boundary (6), fallbacks (3) | stub call |
| `D/page.spec.tsx` (6 of 7) | no `PageHeader`, `PeriodPills` or boundary (length 1 → 0); pills fallback undefined; old tab title |
| `D/layout.spec.tsx` (3) | `'div'` expected, `'p'` received; no banner gate |
| page header slot (1) | `slot` not found |
| skeleton row `count` (1) | 2 expected, 3 received |
| `app-shell-messages.spec.ts` (2) | `dashboard` object differs |

Browser: `pnpm exec playwright test e2e/dashboard.browser-spec.ts e2e/no-horizontal-scroll.browser-spec.ts --project=chromium --project=firefox` against the running `pnpm db:up` + `pnpm dev`: 18 failed, 4 passed.

| Failing test (both browsers) | Where it fails |
| --- | --- |
| period kept | Current Week link not found |
| keyboard path | Current Week link not visible |
| invalid period | URL keeps `?period=next` |
| 320 px plan and time, plan and no time (`en`, `uk`) | Summary region not found (the data helper succeeded) |
| 320 px Loading (`en`, `uk`) | no "Loading" status |

Green on entry, expected: the unknown-locale case; the new guarded root (the stub folders are already compliant); the two existing 320 px banner checks.

**WebKit** (same command, `--project=webkit --workers=1`): with `sign-up.ts` as it is, `signUp` times out on the register checkbox (`<html> intercepts pointer events`), also in unchanged tests; cause not established. For one red run the line was temporarily changed to focus the checkbox and press Space, then restored (no diff): the 9 new tests fail at the same places as above, the 2 banner checks pass. The keyboard path needs `Alt+Tab` there: a probe on today's page passed with `Alt+Tab` and failed with `Tab`. REVIEW's browser run will hit the `signUp` problem.

The Tab path up to the focus on the title was also probed on today's page in Chromium and Firefox with plain `Tab`. `page.evaluate` with JavaScript off (Loading at 320 px) works in all three.

Second search for existing tests the change breaks (dashboard texts, `/dashboard`, the banner, the skeleton row): none beyond the table; "Dashboard" in the sidebar and brand specs stays.

Also run: `typecheck` passes; `lint` 0 errors, 3 warnings in files this story does not touch; `node scripts/pattern-check.mjs --gate`: nothing to fix; `pnpm format:check` passes.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 6 | Run `pnpm db:up` and `pnpm dev`; sign in with an account that has a confirmed plan this week. Set the window to 320 px wide. Stop only the api, reload `/en/dashboard`. Tab to "Try again" and press Enter. Start the api again, return to the browser and press Enter on "Try again" once the api is up (a return to the window may re-read first; then stop the api and repeat). Repeat on `/uk/dashboard` ("Спробувати ще раз"). | Load error: title, text, Try again, no date range, no value, no toast; no horizontal scroll. After the failed retry the focus stays on Try again. After the api is back the three cards show and the focus is on the page title. | A screenshot and the focused element after each step, per locale |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `e2e/dashboard-data.ts` | `a9ea2e6572b5b2b9eaa0752cda1c4af9d8a187f4dffc8c90e0dbe3d13fb4b98f` |
| `e2e/dashboard.browser-spec.ts` | `d34980a877d61c55c1f33ea72bdb445ac2535c00e525f6e2c90469e7caeebeba` |
| `e2e/no-horizontal-scroll.browser-spec.ts` | `dd2afc56e292df71413fba980bbc953c807fbd55da16909684e3da70133d3a4c` |
| `src/app/[locale]/(protected)/dashboard/layout.spec.tsx` | `70b8b6c27279393dd23d4d2a7dfd936aeeb6820330669d5b3fbdfb1aebf73818` |
| `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `86eb51143df034ece3d0d126aea80cf50919c79f0dd6511928f36ca0aa4c004b` |
| `src/components/component-folders.spec.ts` | `bacc62b0f3e5418f3c6fc329538cc9acf813d0e55eb061735206f576bbd49128` |
| `src/components/ui/page-header/index.spec.tsx` | `df3dfa9e95c380b10326a0e5f199db859ba28b340a749c91f9a345c3f5a73cba` |
| `src/components/ui/pill-link-skeleton-row/index.spec.tsx` | `b0cdeba89334bd1114bf0c5a5d9cdd727155b6c0a4ff268e28cff0a3bfd2a5f9` |
| `src/features/analytics/components/current-week-badge/index.spec.tsx` | `eee771920347a3f9a18fd6b94eec5eaace95b7ffe4f7c4b953e8962dcb2f3389` |
| `src/features/analytics/components/period-boundary/index.spec.tsx` | `a1b3a8b260358f898277cf23a4bebf4a31452186387466f827668c6c255b9b20` |
| `src/features/analytics/components/period-pills/index.spec.tsx` | `e6df336f9086d6b4b79f0f3d1aa408b1b66c30ce9fb71ec556764aeaf11098ce` |
| `src/features/analytics/components/summary-fallback/index.spec.tsx` | `b4eeddaec17756d8f74eba1132e5123379f1810616eb30d43ddf57f83b743285` |
| `src/features/analytics/components/summary-gate/dashboard-load-error.spec.tsx` | `fbf11a446832c6a7142724f97d4c3018376cde4efbf3539ec0232a95754faff9` |
| `src/features/analytics/components/summary-gate/index.spec.tsx` | `37bf376e76e9d782eb3428a8bd12caeb2a8ff966551a8bebf5218d2d1b93636f` |
| `src/features/analytics/components/week-range-fallback/index.spec.tsx` | `75894c5c9e346a311a339b24a50e2de7e80146692daf66f447c45648b017af26` |
| `src/features/analytics/components/week-range-gate/index.spec.tsx` | `844eb9131eb6f5722618811ebaa28d02f0ad9d795dbf08e356db9ed4a3b9138e` |
| `src/features/analytics/schemas/dashboard-query-schema.spec.ts` | `ebbce1922e9db20b2279d97b66ca9541a667a38469c97c561a588dc47efcb2af` |
| `src/features/analytics/utils/require-dashboard.spec.ts` | `93649b89ec1b66140f204519a5bc8a6a77958116ac4f62e9dd89af96b941ef96` |
| `src/features/i18n/utils/app-shell-messages.spec.ts` | `94012482d1fb25b121d05abf472d75ab0eb41934e27a38dbaff45ffe21c8a798` |
| `src/lib/api/get-dashboard.spec.ts` | `217ce7a56c74a97ba862a47a2a75d7887eccdcef1ce6e00ab796c4f08577aa1f` |
| `src/test/fixtures/dashboard-week.ts` | `bb2cfdf91cc94372d2e513f3b8422e50b535848e941159073f85ab63e92436c8` |
