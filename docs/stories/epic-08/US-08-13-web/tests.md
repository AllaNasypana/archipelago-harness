---
artifact_type: test_report
story: US-08-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T15:11:25Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-13-web — Tests

## The A1 decision: **Red**

Both AC-1 browser checks were run on unchanged code without "the marker is gone after the submit", with a one-off 3 s wait for the line, `--repeat-each=3`, Chromium, Firefox and WebKit.

| Fact | Result |
| --- | --- |
| Way | 1 (saved row shown, no `/api/` request running, marker, cookies cleared, Projects at once). Way 2 was not needed |
| Marker lost before the submit | 0 of 18 |
| Line appeared | 18 of 18 (3 per check and browser) |

So plan Changes 4 and 5 are made and rows 3 to 7 are written. The finding of D-07-11 item 2 is reproduced.

Both checks carry the marker step: the marker is there just before the submit (else another document would make the check green for nothing) and is gone after it (`expect.soft`, so the line is still asserted).

## Tests

`auth/` = `src/features/auth/`. All paths under `apps/web/`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 (row 1) | `e2e/dashboard-updated.browser-spec.ts` | A signs in again after the session ended: current values, no line | browser, update |
| AC-1 (row 2) | same | another user registers after the session ended: no line | browser, update |
| AC-1 (row 3) | `auth/hooks/use-sign-in-form.spec.tsx` | opens the right path as a new document after 204 with … (4 cases); disarms the guard before the new document is opened; existing "does not navigate after a failed sign-in" now watches `location.replace` | unit, update |
| AC-1 (row 4) | `auth/hooks/use-register-form.spec.tsx` | sends nothing after a successful registration and stays loading; disarms the guard before …; "session_not_established" watches `location.replace` | unit, update |
| AC-1 (row 5) | `auth/components/sign-in-form/index.spec.tsx` | replaces the URL with en / uk dashboard on 204 and stays loading; existing failure cases | component, update |
| AC-1 (row 6) | `auth/components/register-form/index.spec.tsx` | replaces the URL with the en / uk welcome page on 204; shows "Creating account…" …; existing failure cases | component, update |
| AC-1 (row 7) | `auth/components/session-recovery/index.spec.tsx` | goes to returnTo …; goes to the Dashboard for an external returnTo; stays loading after a 204 | component, update |
| setup only | `auth/components/google-sign-in/index.spec.tsx`, `auth/components/google-sign-in-alert/index.spec.tsx` | `LeaveGuardProvider` in the wrapper; no case changed | component, update |
| AC-2 (row 10) | `src/features/analytics/utils/dashboard-read-store.spec.ts` | 7 cases of "a new entry and the navigation" | unit, update |
| AC-2 (row 11) | `src/instrumentation-client.spec.ts` | has noted nothing before the first navigation; notes the current count on push / replace; notes the earliest date on traverse | unit |
| AC-2 (row 13) | `e2e/dashboard-updated.browser-spec.ts` | a Delete that ends before the Dashboard is first shown: new time and the line | browser, update |
| support | `e2e/sign-up.ts` | `registerHere`, `signInHere` with `beforeSubmit`; `signUp`, `signIn` behave as before | browser helper, update |

Rows 8, 9, 12, 14 to 18 are existing tests, unchanged; the unit and component ones pass in the run below, `e2e/dashboard.browser-spec.ts` (row 18) was not run at this stage.

In the five auth specs the `location.replace` spy took over from the router mock, whose `replace` is now a dead stub.

## Stubs

| File | Stub |
| --- | --- |
| `src/lib/utils/dashboard-save-store.ts` | `noteNavigationStart`, `getNavigationNote` throw `not implemented` |
| `src/instrumentation-client.ts` (new) | `onRouterTransitionStart` with an **empty body**, so the running app does not throw on every navigation |

## Red run

`pnpm --filter @archipelago/web test` — exit 1: 7 files, **26 failed**, 15083 passed.

| Failing tests | Where |
| --- | --- |
| `dashboard-read-store.spec.ts`: dates a new entry before a save …; is not outdated after a save that settled before the press; keeps the date of a known entry over a later push; … over a later traverse; is outdated by Back to a Dashboard pressed and never shown; is not outdated by Back without a save; gives no line on the first switch to the other period (7) | stub call `noteNavigationStart`: `not implemented` |
| `instrumentation-client.spec.ts` (4 cases) | stub call `getNavigationNote`: `not implemented` |
| `use-sign-in-form.spec.tsx`: 4 destination cases, disarms the guard (5) | `location.replace` expected 1 call, got 0 |
| `use-register-form.spec.tsx`: stays loading; disarms the guard (2) | `location.replace` not called |
| `sign-in-form`: en, uk dashboard (2) | `location.replace` not called with the path |
| `register-form`: en, uk welcome; stays loading (3) | `location.replace` not called |
| `session-recovery`: returnTo; external returnTo; stays loading (3) | `location.replace` not called |

Plan (D)/(G): the three (D) unit cases (late save; pressed, never shown, then Back; first switch to the other period) stop at the stub, not yet at their behaviour; the browser check of row 13 shows today's behaviour. The four (G) cases (save before the press; known entry with `push`; with `traverse`; Back without a save) are guards: red only because the new function does not exist yet, as are the four of `instrumentation-client.spec.ts`.

Guards that **pass today**: "not called after a failure" and `session_not_established`, now on the `location.replace` spy.

`caffeinate -d -u pnpm exec playwright test dashboard-updated -g "US-08-13-web"` (in `apps/web`, against the already running dev server) — exit 1: **9 failed** (3 checks × 3 browsers).

| Check | Where |
| --- | --- |
| AC-1, both | marker after the submit expected `undefined` → received `"yes"` (soft), then line count expected 0 → received 1; the same-document check before the submit passed |
| AC-2 | tracked time expected "1 h 30 min" → received "2 h"; every precondition of the order passed |

`playwright test dashboard-updated sign-up reflection-answers`: the existing cases, `sign-up`, `sign-up-failure` and `reflection-answers` (uses `signIn`) passed, 81 in total; the failures were the new cases only. The last run of `dashboard-updated` alone: 18 existing passed, 9 new failed.

Other checks: `lint` 0 errors (3 warnings in files this story does not touch), `typecheck` passed, `format:check` passed, `pattern-check --gate` 0 lines to fix.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/e2e/dashboard-updated.browser-spec.ts` | `6386b3b5a47f72b031587b043fbc66677d7ae982f095094b8c86a25ade621fd5` |
| `apps/web/e2e/sign-up.ts` | `ffb14cacfb88d02ee4d20ccfc2047fe3deadb35c7750879bbc57a1e7bbca8254` |
| `apps/web/src/features/analytics/utils/dashboard-read-store.spec.ts` | `02b4d76ef656199a2c503cda5537244eecb5764c1a3816764ef1d7e4fed6d567` |
| `apps/web/src/features/auth/components/google-sign-in-alert/index.spec.tsx` | `af2266778f25a6b7ef98cf131bd0014d65ae0db836a8797eff82092599788ad2` |
| `apps/web/src/features/auth/components/google-sign-in/index.spec.tsx` | `14ed5ea8b1cc129b21ba9c5cd8ef074fbe52dd7e5c1413970eff26739063b8bf` |
| `apps/web/src/features/auth/components/register-form/index.spec.tsx` | `d9cff1700a94846eb0b71d1bc93c4628323710a216f1826b3296deedc5285527` |
| `apps/web/src/features/auth/components/session-recovery/index.spec.tsx` | `7ea10ba55320aecbbef5b9f7cf51e47c3eb13265d285be6e0b941aadeabb8960` |
| `apps/web/src/features/auth/components/sign-in-form/index.spec.tsx` | `dcfbe586ef67b859551ff531b2b32cce8f7a4929e8e6e254639509d7b67a10ca` |
| `apps/web/src/features/auth/hooks/use-register-form.spec.tsx` | `6cfc2522076bfca09fe18c2b96c000ffcb7dde68ca47be6885f91e5391783de0` |
| `apps/web/src/features/auth/hooks/use-sign-in-form.spec.tsx` | `3f171800e9b1e18c21568d70a9b7cf813db7ea622054c07afd98670ddd3e57cc` |
| `apps/web/src/instrumentation-client.spec.ts` | `4edd63a210df535931a58cbfcc867d6b1724630e6c9f6f8cabbc9eeb2ac509f5` |
