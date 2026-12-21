---
artifact_type: test_report
story: US-00-37-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-21T23:19:41Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-37-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
---

# US-00-37-web — Tests

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-4 (U1) | apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx | on %s offline invalidates the queries and holds the refresh (focus, visibilitychange, pageshow persisted) | hook |
| AC-4 (U2) | same | does not refresh when the last hold ends while offline | hook |
| AC-4 (U3) | same | refreshes once when the connection returns | hook |
| AC-4 (U4) | same | after the connection returns waits for a hold, then refreshes once | hook |
| AC-6 (U5) | same | re-reads on online although a listener that re-renders the hook ran first | hook |
| AC-1, AC-3, AC-4 (B1) | apps/web/e2e/offline-actions.browser-spec.ts | Restore goal / Restore project fails in place offline and nothing is sent after the connection returns | browser x3 |
| AC-2, AC-3, AC-4 (B2) | same | Log out fails in place offline, can be chosen again, and the session is kept | browser x3 |
| AC-6 (B3) | same | re-reads once after a real reconnect with no other trigger | browser x3 |
| AC-5 (E1-E4) | existing, unchanged | pass unchanged (plan matrix) | existing |
| - | apps/web/e2e/sign-up.ts | helper update: exports `SIGN_UP_FULL_NAME` | update |
| - | apps/web/e2e/archived-contribution.ts | helper: `archivedContribution(page, target)` (BFF steps 1-5) | new |

U5 re-renders the hook with `flushSync` inside a `window` `online` listener registered before
`mount()`, which stands for the commit the browser allows between listeners.

## Stubs

None. No production code is needed to compile the tests.

## Red run

- `pnpm --filter @archipelago/web exec vitest run use-page-reread.spec.tsx`: exit 1, 7 failed
  (the 7 new cases), 54 existing passed.
  - U1 x3 (focus, visibilitychange, pageshow): `refresh` not.toHaveBeenCalled, called 1 time.
  - U2: `refresh` not.toHaveBeenCalled, called 1 time.
  - U3: `refresh` toHaveBeenCalledTimes(1), received 2 (the offline trigger already refreshed).
  - U4: first `refresh` not.toHaveBeenCalled, called 1 time (offline refresh already ran).
  - U5: `invalidate` toHaveBeenCalledTimes(1), received 0 (listener removed mid-dispatch, skipped).
- `pnpm exec playwright test offline-actions` against `pnpm dev` (https://localhost:3000, started
  by this stage and stopped): exit 1, 12 failed of 12 (4 tests x chromium, firefox, webkit).
  - B1 goal and project, all three projects: `navigations` toEqual([]), received
    `GET /en/contributions` (main-frame load after the offline focus), line 70.
  - B2 chromium: `navigations` toEqual([]), received `GET /en/dashboard`, after the Log out click.
  - B2 firefox, webkit: no navigation was recorded on the Dashboard in this run; fails at
    `refreshes` toHaveLength(1), received 0 (no soft refresh after the reconnect, AC-4).
  - B3, all three projects: `refreshes` toHaveLength(1), received 0 (AC-6, no `RSC` request).
- Observation for the implementor and reviewer: on the Dashboard, Firefox and WebKit did not load a
  document after the offline focus in this run (spec Cause says Chromium and Firefox do); B2 is red
  there on the missing refresh only. B1 is red on the navigation in all three.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-1, AC-2, AC-3, AC-6 (M1) | OF-2 again in Chrome and Firefox, once under `pnpm dev` and once under `next start`: DevTools Offline, click back into the page, Restore Goal from a Contributions row with an archived Goal, then Log out, then Online. Keep the Network panel open for each action. | Each action fails at once with the `errors.unexpected` toast and no reload. No document request in the Network panel; after Online no `POST` and one `?_rsc=` `GET` of the page. The Goal is still archived and the session is alive. OF-4 (offline focus, no action) is expected to show no page load either. | Per browser and mode: the Network panel rows per action and the page after Online. Run by US-06-27-ops. |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx | 28c0d571bf6afa190a43f4ed0e8d6a82b0d6f1184125f79fd2a9eba3dc177d1b |
| apps/web/e2e/offline-actions.browser-spec.ts | ef381f2e65ccbc7c25e22e08e6db3ac8bd1f123d3cb0040f9d2f96dc81417dc4 |
| apps/web/e2e/archived-contribution.ts | f298d937854d93fdabcd53a89cc1bb51adad66a646df9e10a5726e754a4c685d |
| apps/web/e2e/sign-up.ts | a5d27c8b57dd9f1ec3c2b3bd3306f3a8d3c5ad36415aa19cc60bf450b4ee108e |
