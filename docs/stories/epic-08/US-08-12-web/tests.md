---
artifact_type: test_report
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:30:28Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
---

# US-08-12-web — Tests

## Tests

Paths under `apps/web/`. `gate spec` = `src/features/focus/components/week-banner-gate/index.spec.tsx`; `adapter spec` = `src/lib/api/get-week-planning-state.spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | gate spec | links a reviewable past week to its Reflection page in en / uk | component, update |
| AC-1 | gate spec | links the week on the comparison / history tab too | component, update |
| AC-2 | gate spec | shows the not finalized past banner in en / uk (now `reviewable: false`, no link) | component, update |
| AC-2 | gate spec | shows the finalized banner in en / uk (now `reviewable: true`, no link) | component, update |
| AC-3 | adapter spec | carries reviewable true / false as the api gave it | unit, update |
| AC-3 | adapter spec | returns unexpected for a 200 with a missing / null / string reviewable | unit, update |
| AC-3 | adapter spec | returns the planning state …; keeps null for … (3); shared `body` holds `reviewable: false` | unit, update |
| AC-1 | `src/styles/theme.spec.ts` | primary / primary-active on info-soft reaches 4.5:1 | unit, update |
| AC-1 | `e2e/weekly-focus.browser-spec.ts` | keyboard path through the review link (NFR-005) | browser |
| AC-2 | `e2e/weekly-focus.browser-spec.ts` | Back after the finalization shows the finalized banner without the link | browser |
| AC-1, AC-2 | `e2e/no-horizontal-scroll.browser-spec.ts` | Weekly Focus of a past week, before and after it is finalized … 320 px (en, uk) | browser, update |
| AC-2 | `e2e/no-horizontal-scroll.browser-spec.ts` | Weekly Focus before the first week of use has no link … 320 px (en, uk) | browser, update |

Setup: `src/test/fixtures/week-view.ts` (update) — `weekView` default `reviewable: false` (plan, Changes 2).

## Stubs

None. No production file or message file was touched.

## Red run

1. `pnpm exec vitest run` in `apps/web`: exit non-zero; 2 files failed of 816, 13 tests failed, 15083 passed.

| Failing test | Where it fails |
| --- | --- |
| gate spec: links a reviewable past week (en, uk); links the week on the comparison / history tab (4) | link count: expected 1 → received 0 |
| adapter spec: returns the planning state…; keeps null for both / previous / next (4) | `toEqual`: `reviewable` missing from the result |
| adapter spec: carries reviewable true, false (2) | `toMatchObject`: `data.reviewable` missing |
| adapter spec: 200 with a missing, null, string reviewable (3) | expected `unexpected` → received `ok: true` |

2. `caffeinate -d -u pnpm --filter @archipelago/web test:browser weekly-focus no-horizontal-scroll -g US-08-12-web` (web and api dev servers and the database up): exit 1; 18 tests, 12 failed, 6 passed, in Chromium, Firefox, WebKit.

| Failing test (each in 3 browsers) | Where it fails |
| --- | --- |
| keyboard path through the review link | links in the past-week banner: expected 1 → received 0 |
| Back after the finalization | same, before the click |
| past week before and after finalization, 320 px, en and uk | same, before the scroll check |

The steps after that first link assertion (keys, finalization, Back, finalized banner, scroll checks) have not run yet.

3. `pnpm lint` (web): 0 errors; 3 warnings, none in a changed file. `node scripts/pattern-check.mjs --gate`: nothing to fix.

4. `pnpm typecheck` (web): fails as expected until Changes 1 and 3: `reviewable` is not in `WeekView` (fixture, gate spec) and `focus.page.pastBanner.review` is not in the messages (the two browser specs).

## Green on entry

Green before the code by design (plan → AC → test matrix):

| Test | Reason |
| --- | --- |
| gate spec: not finalized (en, uk) and finalized (en, uk) banners without a link | no link exists today; they guard AC-2 |
| `theme.spec.ts`: the two pairs on `info-soft` | the tokens exist |
| browser: before the first week of use, 320 px, en and uk (3 browsers, 6 tests) | today's banner has no link and already fits |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/test/fixtures/week-view.ts` | `4886018b21b2a05eefe7d7d0856b7bb200bef81bbff2d683813f084686615811` |
| `apps/web/src/lib/api/get-week-planning-state.spec.ts` | `35e7ceb4082a1495dff53dc5e6ee924dd94caf62d755058e1d4522d7208dd66b` |
| `apps/web/src/features/focus/components/week-banner-gate/index.spec.tsx` | `245b49b3671127851d5414d79b4c52fc52ba8313c0f8c746d3902771ad502ffc` |
| `apps/web/src/styles/theme.spec.ts` | `7008f06497f3832ad4ce3a15c01d46c6f4e87ae9f386d9ce5258add24f74bb03` |
| `apps/web/e2e/weekly-focus.browser-spec.ts` | `16732f47c72bfb56132d3543bf986bb72f87798851eda1e86365f4b143f36dd8` |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `3c1e8d46913faa4ded466c6c018d5c084738f9bd7305ce830f132f6aaac69d1f` |
