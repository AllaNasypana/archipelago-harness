---
artifact_type: implementation_report
story: US-00-37-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-21T23:23:19Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-37-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-37-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
---

# US-00-37-web — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| apps/web/src/components/layout/page-reread-listener/use-page-reread.ts | (a) `refreshIfFree` returns while `!getOnline()` (read at call time), the phase stays `due`. (b) Trigger handlers live in a ref refreshed after every render; the four listeners are added once (`[]` deps) and call the latest handlers. (c) `onTrigger` calls `refreshIfFree()` when `startReread()` returns false, so a re-read held offline runs on `online`. | AC-1 to AC-4, AC-6 |

Test and helper files (`use-page-reread.spec.tsx`, `e2e/offline-actions.browser-spec.ts`, `e2e/archived-contribution.ts`, `e2e/sign-up.ts`) are from TEST_FIRST, unchanged. No stub existed.

## Deviations from the plan

- Plan #1(b) (an unused `useSyncExternalStore(subscribeOnline, …)` to re-render on `online`) is not used. U3 sets `navigator.onLine` with no `offline` event, so the store snapshot never changes and no re-render happens; the held refresh did not run. Replaced by (c): `onTrigger` runs `refreshIfFree()` itself. It is simpler (no dead subscription, no dependence on render order), the gates are the same (offline, hold, mutation), and one refresh per reconnect holds because `refreshIfFree` sets the phase to `running`. `getServerOnline` / `subscribeOnline` are not imported.

## Green run

- `pnpm --filter @archipelago/web exec vitest run page-reread-listener`: red first (U3 failed with the plan's (b)), then green.
- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 740 files, 13829 tests passed, 0 failed.
- `pnpm --filter @archipelago/web test:int`: 22 files, 379 tests passed.
- `pnpm --filter @archipelago/web test:browser -- offline-actions` (against `pnpm dev`, started and stopped by this stage): 18 passed (B1 goal and project, B2, B3 and `no-horizontal-scroll`, each in chromium, firefox, webkit). Red before the change (tests.md).
- `node scripts/pattern-check.mjs --gate`: nothing found, 0 lines to fix.
- Prettier on `use-page-reread.ts`: unchanged (already formatted).

## Test repairs

None.

## Notes for review

- No §8 / §9 exception is needed.
- M1 (Deferred manual checks in tests.md) is left to US-06-27-ops.
- `onTrigger` also calls `refreshIfFree()` on `focus` / `visibilitychange` / `pageshow` while a re-read is `due`; the same gates apply, so it runs the refresh the "last hold ended" effect would run, no earlier than that effect allows.
- Commit trailers for the orchestrator (plan → Impact): `Story: US-00-36-web`, `Story: US-05-16-web`, `Story: US-05-15-web`, `Defect: escaped`.
