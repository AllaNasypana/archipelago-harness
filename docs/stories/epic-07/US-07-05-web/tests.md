---
artifact_type: test_report
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T19:01:16Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
---

# US-07-05-web — Tests

## Tests

Paths under `apps/web/`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `src/features/analytics/utils/insight-view.spec.ts` | "gives the title and sentence of %s in en and uk" (5 kinds); "shows an Unplanned share under 0.05 in %s as %s" | unit |
| AC-1 | `src/features/analytics/components/dashboard-gate/insights-section.spec.tsx` | "holds one list with the four insights in the order given" | component |
| AC-3 | same | "says so in one line in %s on the %s week" (4) | component |
| AC-4 | same | "has no link on the Previous Week, with the past text, in %s"; "has no link for Unplanned Attention and deviations in the current week" | component |
| AC-1 | `src/features/analytics/components/dashboard-gate/index.spec.tsx` | "draws the Insights after the Focus Goals" | component, update |
| AC-3 | same | "draws no Insights and reads no eligible Goal without a plan, %s week" | component, update |
| AC-4 | same | "links Missing Activity to Add Contribution under both versions" (also: one read for two versions) | component, update |
| AC-5 | same | "keeps the text without a link and the rest of the page on %s" (empty, failed); "reads no eligible Goal ..." (Previous Week without time, current week with time, failed Dashboard read) | component, update |
| AC-2 | `src/features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx` | "shows the chosen version's insights with its values"; "shows the new insights of the chosen Original after a re-read" | component, update |
| AC-4 | same | "links an underallocated Original to Edit Plan, the Current having none"; "gives an underallocated Current the same Edit Plan link" | component, update |
| AC-1 | `src/lib/api/get-dashboard.spec.ts` | "keeps both versions in the order given, ..."; "returns unexpected for %s" (23); "returns unexpected for %s that is not finite" (3) | unit, update |
| AC-1 | same | `mappedVersion` gains `insights: []` (changes the existing accepted cases) | unit, update |
| AC-1, 3, 4 | `src/features/i18n/utils/app-shell-messages.spec.ts` | "has the spec texts in %s": `dashboard.insights` added | unit, update |
| AC-6 | `src/features/analytics/components/dashboard-fallback/index.spec.tsx` | "shows three skeleton cards then three section skeletons ..." | component, update |
| AC-4 | `e2e/dashboard.browser-spec.ts` | "keyboard path from the Focus Goals through the insight links" | browser, update |
| AC-1, 3, 4 | `e2e/no-horizontal-scroll.browser-spec.ts` | "Dashboard insights with both links ...", "Dashboard without an insight ...", "Dashboard insights of two versions ... at 320 px (%s)" | browser, update |

Existing, unchanged: AC-5 ended session, `require-eligible-goals.spec.ts` "runs the session redirect for %s (AC-7)"; AC-6 at 320 px, "Dashboard loading has no horizontal scroll at 320 px".

Test support: `src/test/fixtures/dashboard-week.ts` (`insights: []`), `e2e/dashboard-data.ts` (`plannedAttention?`, default 100).

## Stubs

| File | Stub |
| --- | --- |
| `src/features/analytics/utils/insight-view.ts` | `insightView` throws `not implemented` |
| `src/features/analytics/components/dashboard-gate/insights-section.tsx` | `InsightsSection` throws `not implemented` |
| `src/features/analytics/types.ts` | `InsightView`, `InsightContext` (types; `DashboardVersionView.insights` not added) |
| `src/lib/api/get-dashboard.ts` | type `DashboardInsight`, `DashboardVersion.insights`; `toDashboardVersion` returns `insights` as `undefined` cast, marked "TEST_FIRST stub" (to be replaced) |

## Red run

`pnpm --filter @archipelago/web test`: exit 1, 62 failed, 14067 passed, 7 files (all listed above).

| Failing tests | Where it fails |
| --- | --- |
| `insight-view.spec.ts` (7) | stub `insightView`: `not implemented` |
| `insights-section.spec.tsx` (8) | stub `InsightsSection`: `not implemented` |
| gate `index.spec.tsx`, 6 new: section order, Add Contribution link, two "keeps the text" cases, Previous Week without time, current week with time | no region "Insights" |
| `dashboard-sections.spec.tsx` (4 new) | no region "Insights" |
| `get-dashboard.spec.ts`: accepted cases (6 existing, 1 new) | expected `insights` in the result → absent |
| `get-dashboard.spec.ts`: refusals (26) | expected `unexpected` → `ok: true` |
| `app-shell-messages.spec.ts` (en, uk) | `dashboard` lacks `insights` |
| fallback `index.spec.tsx` (en, uk) | 6 cards → 5 |

`pnpm test:browser e2e/dashboard.browser-spec.ts e2e/no-horizontal-scroll.browser-spec.ts -g "US-07-05-web"` (running dev server, Chromium, Firefox, WebKit): 21 of 21 failed, each at `expect(insights, 'dashboard.insights messages').toBeDefined()`, after sign-up and data setup. The steps after that line (locators, Tab order, Enter, widths) have not run yet.

`node scripts/pattern-check.mjs --gate`: nothing to fix. `pnpm --filter @archipelago/web lint`: 0 errors, 3 warnings, none in story files.

`pnpm --filter @archipelago/web typecheck`: fails with 5 errors, all `dashboard.insights` missing from the message JSON types in the two browser specs; they go away with the keys.

## Green on entry

Guards that hold before the code (not re-entry; listed for REVIEW): gate "draws no Insights and reads no eligible Goal without a plan" (current, previous) and "reads no eligible Goal after a failed Dashboard read": nothing draws the section or makes the read yet.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/e2e/dashboard-data.ts` | fe4fef4b774cae10e44d102eec2018a8cc2930c5384fcbe677beb15555248c66 |
| `apps/web/e2e/dashboard.browser-spec.ts` | ebefac655e8e3b58a5b413d003db3eb900efd79b33e541868830cce047fb35a2 |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | d37a80d4f8cffaec36a4a9ae26a83c05859b81bb12b34c2b427383c4823795bc |
| `apps/web/src/features/analytics/components/dashboard-fallback/index.spec.tsx` | 89f1260353d9a8823b2c1d22363be14f2e6568c1ef78179eba2d414192f32268 |
| `apps/web/src/features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx` | 5c317151638404e2cb823c58a1e5a56ab36e33d3a11b6558fbe4ed2372feb0a9 |
| `apps/web/src/features/analytics/components/dashboard-gate/index.spec.tsx` | 514691f891ce1f3fe39d36f449c302d56eb50fb42f348cf97c7d57831cb9e076 |
| `apps/web/src/features/analytics/components/dashboard-gate/insights-section.spec.tsx` | 977ded703cc4c295069b536e3b2658709f842a08f723fa3af998a7a03d029183 |
| `apps/web/src/features/analytics/utils/insight-view.spec.ts` | f22d9f503c59bb8484da963191090382cd18ac931006276e47106e0eeb85473d |
| `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts` | 6c45842e94d31d03ad0809b5483c6d3a3c103925177c6f87c5d70e34b1e6a694 |
| `apps/web/src/lib/api/get-dashboard.spec.ts` | d24efb13f21c8408f94f10856f565a54f0b4fc4db0d639fed2de3ec1304d9db9 |
| `apps/web/src/test/fixtures/dashboard-week.ts` | 5b85fa8860c1615d665c09badf9cd98539641509f47034fad5a4802c2dfc1c54 |
