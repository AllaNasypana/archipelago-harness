---
artifact_type: test_report
story: US-07-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T17:09:46Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-web — Tests

Paths are under `apps/web/`; `gate/` is `src/features/analytics/components/dashboard-gate/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1 | `gate/focus-goals-section.spec.tsx` | `FocusGoalsSection table (AC-1)`: names and six columns; rows in order; progress 0 and 100; one badge at most | component, new |
| 1 | `gate/index.spec.tsx` | draws the Focus Goals after the comparison | component, update |
| 1 | `src/features/i18n/utils/app-shell-messages.spec.ts` | has the spec texts in en / uk | unit, update |
| 1 | `e2e/no-horizontal-scroll.browser-spec.ts` | Dashboard Focus Goals show every value once at every width (en, uk) | browser, update |
| 2 | `gate/focus-goals-section.spec.tsx` | `FocusGoalsSection times (AC-2)`: cells and lines, Previous Week, "0 min", week without time | component, new |
| 3 | `gate/dashboard-sections.spec.tsx` | `DashboardSections Focus Goals (AC-3)`: chosen version and number; new values of a re-read | component, update |
| 4 | `gate/focus-goals-section.spec.tsx` | `FocusGoalsSection links (AC-4)` | component, new |
| 4 | `e2e/dashboard.browser-spec.ts` | keyboard path from the comparison through the Focus Goals | browser, update |
| 6 | `src/features/analytics/components/dashboard-fallback/index.spec.tsx` | three skeleton cards then two section skeletons | component, update |
| 6 | `src/lib/api/get-dashboard.spec.ts` | keeps a Focus row (two cases); unexpected for each bad field; mapped rows carry the three fields, outside rows without them | unit, update |
| 5, 6 | rows marked existing in plan → AC → test matrix | unchanged | existing |

Setup only, expectations unchanged:

- `src/test/fixtures/dashboard-week.ts`: Focus rows have `priority`, `progress`, `allTimeMinutes`.
- `gate/dashboard-sections.spec.tsx`: `goalRows()` and `plannedCells()` scoped to the Attention Comparison table.
- `e2e/dashboard-data.ts`: also returns `project`.

## Stubs

- `gate/focus-goals-section.tsx`: `FocusGoalsSection({ locale, period, version })` throws `not implemented`.
- `src/lib/api/get-dashboard.ts`: type only, `DashboardVersion['goals']` also picks `priority`, `progress`, `allTimeMinutes` of `DashboardFocusGoalResponseDto`. The mapper is unchanged: no check and no value.

## Red run

`pnpm --filter @archipelago/web test`: exit 1; 40 failed, 14016 passed (6 files failed).

| Failing tests | Fails at |
| --- | --- |
| `focus-goals-section.spec.tsx`, all 18 | stub: `not implemented: Focus Goals of version 2` |
| `index.spec.tsx`: draws the Focus Goals after the comparison | no region "Focus Goals (v1)" |
| `dashboard-sections.spec.tsx`: shows the chosen version's Goals and number | no region "Focus Goals (v2)" |
| `dashboard-sections.spec.tsx`: shows the new values of a re-read | no region "Focus Goals (v1)" |
| `index.spec.tsx` of the fallback, en and uk | cards: expected 5, got 4 |
| `app-shell-messages.spec.ts`, en and uk | `dashboard` lacks `focusGoals` |
| `get-dashboard.spec.ts`: current and previous period, plan without time, only the listed fields, two "keeps a Focus row" | mapped rows lack the three fields |
| `get-dashboard.spec.ts`: nine "returns unexpected" (priority, progress, all-time) | expected `unexpected`, got `ok: true` |

`pnpm --filter @archipelago/web test:browser -g US-07-03-web` (dev stack already running): exit 1; 9 failed in Chromium, Firefox and WebKit (width test en and uk, keyboard path). Each fails after its arrange steps at `expect(…focusGoals, 'dashboard.focusGoals messages').toBeDefined()`: received `undefined`. The steps after that line have not run yet.

`pnpm --filter @archipelago/web typecheck`: fails only on `focusGoals` missing from the message type in the two browser specs; the message keys clear it. `lint`: 0 errors, no warning in the changed files. `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 6 | Run `pnpm db:up` and `pnpm dev`; sign in with an account that has a confirmed plan this week. Set the window to 320 px wide. Stop only the api and reload `/en/dashboard`. Repeat on `/uk/dashboard`. Same block as the rows of `US-07-01-web/tests.md` and `US-07-02-web/tests.md`: run once. | One Load error (title, text, Try again) in place of cards, comparison and Focus Goals; no table, pill or plan link; no horizontal scroll. After the api is back, Try again shows all three sections. | A screenshot per locale, before and after |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/analytics/components/dashboard-gate/focus-goals-section.spec.tsx` | `185c5e0f480c349030c758c2a37ee4f8f77b8970bec9e985d38cc7a008ab986c` |
| `apps/web/src/features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx` | `0ff06c5e22d2ddaf4e75b677f408797f2a7c6f3891bcc9dc1a13afac00b21aa7` |
| `apps/web/src/features/analytics/components/dashboard-gate/index.spec.tsx` | `152a902bce2ebc52774505d45545f9070a3edd23d5dae7ac4505fd370e2288e0` |
| `apps/web/src/features/analytics/components/dashboard-fallback/index.spec.tsx` | `78d3cef06679898437397541812e1555e65e281db2ce408e0494dfef0d7af6e3` |
| `apps/web/src/lib/api/get-dashboard.spec.ts` | `0f1c251e06b1a4d8f5523ebcbe3ce3e34fc2b3dc8fdbf98fd57306c2ada3cf1b` |
| `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts` | `122b03712987d5cf6b2f82e0d24853e5cea79c0b59b0dcf1a4b47b5cd108ac9c` |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `48573816f91449044e99343a1e96049e11b42f0c7a956271ac99906835dc3fb8` |
| `apps/web/e2e/dashboard.browser-spec.ts` | `a0b2e8dee8032e3b51d7dafb49872bda3753aeca972e31ac41a94ef8d6f6874e` |
| `apps/web/e2e/dashboard-data.ts` | `964f64494181c40159175b440e7b8798de4742af61413fc639d28b4eb17cfba2` |
| `apps/web/src/test/fixtures/dashboard-week.ts` | `22b4519678869a852ed1c99ab7b7b1cb2a6564d2eee3c23edddf597047f2fc70` |
