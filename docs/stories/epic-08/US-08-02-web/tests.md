---
artifact_type: test_report
story: US-08-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T09:12:19Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-02-web — Tests

Paths are under `apps/web/`. `U/` = `src/components/ui/`, `R/` = `src/features/reflections/`,
`P/` = `src/app/[locale]/(protected)/reflection/`, `G/` = `R/components/reflection-view/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1, 2, 4 | src/lib/api/get-week-review.spec.ts | "request and body" (3) | unit |
| 5, 6 | src/lib/api/get-week-review.spec.ts | "failures" (16) | unit |
| 1, 5, 6 | R/utils/require-week-review.spec.ts | read, `400` on `week`, `session_*`, other failure | unit |
| 5, 6 | G/index.spec.tsx | no week (header `en`/`uk`), no-date values, date, boundary key and fallback | component |
| 6 | R/components/reflection-fallback/index.spec.tsx | by URL: date; none, malformed, repeated | component |
| 1, 2, 3, 4 | G/week-review-gate.spec.tsx | "header and cards", "versions", "shares", "without a value" | component |
| 6, 7 | G/week-review-gate.spec.tsx | "load error", "focus after Try again" | component |
| 1-4, 6 | U/{no-value,summary-grid,summary-cards,summary-skeleton,comparison-section,version-pills,no-plan-comparison}/index.spec.tsx | one contract case each | component |
| 3 | U/comparison-table/index.spec.tsx | moved from `dashboard-gate/comparison-table.spec.tsx`: `period` → `isPast`, new imports, same expectations | component, update |
| 3 | U/comparison-table/deviation-tone.spec.ts | moved from `features/analytics/utils/`, unchanged | unit, update |
| 1, 5 | P/page.spec.tsx | two boundaries, `searchParams` passed unawaited; tab title and unknown locale kept | component, update |
| 5 | e2e/reflection-week.browser-spec.ts | "replaces … with the overview, and Back leaves" (2) | browser |
| 1, 2, 7 | e2e/reflection-week.browser-spec.ts | "opens a past week and compares its versions with the keyboard" | browser |
| 4, 7 | e2e/reflection-week.browser-spec.ts | "reaches the contributions of a week without a plan by keyboard" | browser |
| 1 | e2e/reflection-week.browser-spec.ts | "shows a Contribution added later and keeps the Original chosen" | browser |
| 7 | e2e/no-horizontal-scroll.browser-spec.ts | "Reflection week …" 320 px, `en`/`uk`: two versions, no plan with/without time, no actual data, Needs Review + archived Project, loading | browser, update |
| 1 | e2e/reflection-overview.browser-spec.ts | "pages through a year…": the opened week shows its `h1` and back link, no table | browser, update |

Existing, unchanged and green: `dashboard-gate/` and `dashboard-fallback/` specs (AC-2, 3, 4),
`reflection-overview/index.spec.tsx` (AC-7), `weekly-focus-query-schema.spec.ts` (AC-5),
`messages.spec.ts` (AC-1).

Helpers: `src/test/fixtures/week-review.ts`; `e2e/past-weeks.ts` gains `lastWeek`, `pastWeekData`,
`holdLoading`; `dashboardData` also returns `projectId`.

**Loading in the browser (plan → Decisions):** the HTML cut was tried first on
`/en/projects/<id>` with a temporary spec (deleted): 3 passed in Chromium, Firefox and WebKit,
skeleton status shown and no `h1`. No product code is needed for it.

## Stubs

Throw `not implemented` (IMPLEMENTATION fills them):

- `src/lib/api/get-week-review.ts` (with the type `WeekReview`), `R/utils/require-week-review.ts`
- `G/index.tsx`, `G/week-review-gate.tsx`, `R/components/{reflection-fallback,week-review-fallback,overview-header}/index.tsx`
- `U/{no-value,summary-grid,summary-cards,summary-skeleton,comparison-section,comparison-table,version-pills,no-plan-comparison}/index.tsx`, `U/comparison-table/deviation-tone.ts`

Real, not stubs: types `ComparedGoal`, `ComparedVersion` (`lib/api/version-attention.ts`),
`ReflectionViewProps`, `WeekVersionView` (`R/types.ts`); two new exports in `R/index.ts` (the old
two stay for the current page); `COMPARISON_TITLE_ID` in `U/comparison-section` (a second copy
until the `analytics` constant is removed).

For IMPLEMENTATION: the old production files in `features/analytics` are still in place and, for the
table and the tone, have no spec until they are deleted (plan → Changes #5-#12).

## Red run

- `pnpm --filter @archipelago/web test` (`vitest run`): exit 1; 112 failed, 14334 passed. All
  failures are in the new, moved and updated specs; no test of an untouched file fails.
  - 110 fail at the stub call (`not implemented: <name>`): adapter 19, `require-week-review` 8,
    view 8, gate 18, fallback 5, `comparison-table` 32, `deviation-tone` 10, the seven `U/` specs 10.
  - 2 fail at the assertion: `P/page.spec.tsx` "passes searchParams unawaited…" (`en`, `uk`):
    expected the outer fallback to be `null`, received the current table skeleton element.
- Browser, `playwright test reflection-week reflection-overview no-horizontal-scroll -g
  "reflection-week|pages through a year|US-08-02-web"`, against the running `pnpm dev`: exit 1,
  54 of 54 failed (18 tests in three browsers), each after its data setup:

| Test | Fails at |
| --- | --- |
| replaces a value that is no date / the current week | URL keeps `?week=…`, expected `/en/reflection` |
| opens a past week… ; pages through a year… | `h1` is "Weekly Reflection", expected the week's dates |
| reaches the contributions… | no link "View the contributions of that week" |
| shows a Contribution added later… | no pill "Original Plan v1" (re-run alone after adding that `expect`: 3 failed) |
| 320 px, five shown states × `en`/`uk` | no region "Summary" / "Підсумок" |
| 320 px, loading × `en`/`uk` | one `h1` found, expected none |

- `pnpm typecheck`: exit 0. `pnpm lint`: 0 errors, 3 warnings, none in this story's files.
  `node scripts/pattern-check.mjs --gate`: nothing found.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| e2e/dashboard-data.ts | f3a6c3bb938b0187b2c0738c674240782110899b9f8745f6e7b29264e1405b15 |
| e2e/no-horizontal-scroll.browser-spec.ts | d9c864ca2090dac6e035b85f2614eeab2d66447ce40ba1d4abab7c7a9ae7207e |
| e2e/past-weeks.ts | e9cdd0b9315f41e523645295c57fd14dca394ebb6693af11131cc04669a762c8 |
| e2e/reflection-overview.browser-spec.ts | ca62658b4019f66097176ffb2cc7df53597a405f09717817858bdb6382fbc6e1 |
| e2e/reflection-week.browser-spec.ts | a21ae9549f44034b3feda4f69da36658f852dc7742ed92a2928c5a4b7313bdab |
| P/page.spec.tsx | 01bfcc18b2980c27b43298f9769dbebb5e17c89e78a8a787dbe4e94f3bda8882 |
| U/comparison-section/index.spec.tsx | 3bed13269cf5285ad192b7149b29650f40def04107c234d9dae6ea73f3e0da5a |
| U/comparison-table/deviation-tone.spec.ts | b97758f2778b36953d63d81dd81fd8d9e7b0bacafe52b91303d7f53e3122e4c3 |
| U/comparison-table/index.spec.tsx | 43f6e61d34c8d3754e20543d820be49c18dccdd75f14b1b5cad57bfd04040e78 |
| U/no-plan-comparison/index.spec.tsx | b0d85a637d64f1294339c30d610cd74e9b18d5c52221ad90fe112138a549e794 |
| U/no-value/index.spec.tsx | 8dd08bffee15e535e60611a36cf646f495b8a77e02c1468c94f9407d294fda8f |
| U/summary-cards/index.spec.tsx | d1100bac5b6511e79f28b5aac6cb7148d1e044aff06d485c545c615cdfe21607 |
| U/summary-grid/index.spec.tsx | 214f7f2cf1c636e2b7c27bcfbb9a9a9ee1c5fd4dfb7a2819e5101a9ebf5f3435 |
| U/summary-skeleton/index.spec.tsx | 0d4921632595248fd892d8ec87e4f9680b75fd1b1290360986883d1a041d2545 |
| U/version-pills/index.spec.tsx | e614a0c994c8f217c1d412185b12807436e5c8308e4bfb02749f0e47b790e827 |
| R/components/reflection-fallback/index.spec.tsx | df9888ae8d732ff0a61452afac31246ddfaf0613e3350c5324f7b0300a4dbd02 |
| R/components/reflection-view/index.spec.tsx | db091e2fcb195aa73a2cd6fe72d296654ad2033958f3763e2522a6d7d4972230 |
| R/components/reflection-view/week-review-gate.spec.tsx | a22dd9888e951be54afc873089f1efae14084e3553b5bfb5494e9f3506376442 |
| R/utils/require-week-review.spec.ts | f89547ee33fa6a45ddc65a38407c5616fd28afe0153fac71a977fe655b1bc73b |
| src/lib/api/get-week-review.spec.ts | d48ae76ffbe4834ec4ffe21893fb784504ee630f25b522cf280ecac635fe0c9e |
| src/test/fixtures/week-review.ts | 7625fa5045400702054837e50ebc1ed8c55e782b04a28973cb8b7a2fe4e20e2b |
