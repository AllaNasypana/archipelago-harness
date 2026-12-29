---
artifact_type: implementation_report
story: US-00-40-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-25T17:59:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-40-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-25T16:57:19Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-25T17:42:03Z, from: HUMAN_INPUT, comment: "A" }
---

# US-00-40-web — Implementation

## Result

**PASS.** The `429` is gone, the WebKit pointer fault is traced to **the Mac's display being off**,
and with the display held on the whole search and both proof commands pass (AC-1, AC-2).

## Feedback addressed

| Item | What changed |
| --- | --- |
| F8 (owner: **A**) | the browser checks ran under `caffeinate -d -u`: a condition of the run, as the local stack is. No code, config or script change |
| F2 | the whole search repeated from zero under that condition: 5 full runs and 300 repeats, no failure |
| F3 | both proof commands run last on the final code: 60 passed and 20 passed |

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/web/e2e/sign-up.ts` | 10 s step limits; reports each register outcome; click facts with a pointer check; page snapshot off until success; rethrows a new error with the password replaced. Signature and `SIGN_UP_FULL_NAME` unchanged | AC-1, AC-3, AC-4 |

Config and register page unchanged. No `retries`, `force`, second submit or `waitForTimeout`.

## Causes (AC-1)

### Pointer signature: display off (handled by the run condition)

Seen in the previous round: 8 of 100 WebKit repeat sign-ups. All 8 stopped at the checkbox after
10 s with `<html> intercepts pointer events`, element `visible, enabled and stable`, box 437,565
16x16 in a 1280x720 viewport, `topmost: the control`, **`pointer check: not received`**. Chromium
and Firefox had finished before the display went off, so whether they are affected is not known.

| Evidence (2026-12-25, local time) | Value |
| --- | --- |
| `pmset -g log` | display off at **19:34:12**; the 8 failures are the last 8 tests, about 11 s each, of a run that ended 19:34:23; every sign-up before them passed |
| Display off, WebKit `--workers=1` | 0 / 5, then 0 / 2 passed, same facts: not load |
| Then held on, `caffeinate -d -u`, `--workers=1` | 20 / 20 passed |
| Why it happens during a run | `displaysleep` is 10 minutes here, and a run is not user activity |

- Display off and **screen locked** were not separated.
- The 4-minute episode of SPEC_REVIEW (F8) is consistent with it, not proven (review
  16:50:40-16:58:19, display off 16:47:06-16:55:23). The cause in the EPIC-07 reviews is not known.
- Not covered by the condition: a manual lock or a closed lid.

### `429 rate_limited` (fixed by US-00-42-api, `dbc0f72`)

Seen in version 1: 1 of 261 tests in a full run (chromium, 53 ms) and 1 of 300 repeats (webkit,
98 ms). Cause: the api throttle refused an attempt that read the clock before another and took the
counter lock after it, with no wait started (reproduced in US-00-42-api). None since the fix.

`no request sent`, `request failed` and `request pending` never appeared in a search: not reproduced.

## Search (AC-1) and proof commands (AC-2)

Each command: `caffeinate -d -u pnpm --filter @archipelago/web test:browser <arguments>`, one after
another, default workers unless given. Times local, 2026-12-25.

| Run | Arguments | Start-end | Workers | Passed / failed |
| --- | --- | --- | --- | --- |
| 1 | none | 19:43:04-19:45:36 | 9 | 261 / 0 |
| 2 | none | 19:45:36-19:48:14 | 9 | 261 / 0 |
| 3 | none | 19:48:14-19:50:50 | 9 | 261 / 0 |
| 4 | none | 19:50:51-19:53:30 | 9 | 261 / 0 |
| 5 | none | 19:53:30-19:56:11 | 9 | 261 / 0 |
| 6 | `sign-up.browser-spec --repeat-each=100` | 19:56:11-19:57:44 | 9 | 300 / 0 |
| Proof 1 | `sign-up.browser-spec --repeat-each=20` | 19:57:44-19:58:04 | 9 | **60 / 0** (20 per browser) |
| Proof 2 | the same with `--project=webkit --workers=1` | 19:58:05-19:58:25 | 1 | **20 / 0** |

Condition held: `PreventUserIdleDisplaySleep 1` read during run 1; `pmset -g log` has no "Display is
turned off" after 19:36:16; the console was unlocked after every run. One api process (started
18:54, after the `dbc0f72` build) served all runs.

## Test-timeout run (AC-4)

Previous round (19:19:42-19:20:13), on the same `sign-up.ts` (SHA-256 `453a8d71…`, unchanged), with
the throwaway spec of the plan: 3 failed as expected, each browser with `Test timeout of 30000ms
exceeded` and `sign-up: request pending`. Matches of `[0-9a-f]{12}Aa1!` or `__Host-session`: 0 in the
output, 0 of 4 files under `test-results/`. Spec and `test-results/` removed.

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `test:browser` (runs 1-5 above) | 0 | 261 passed each (each run includes the 6 expected `test.fail()` halves) |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0 | 5 tasks, all from the cache; 772 files, 14318 tests; 3 lint warnings, none in `e2e/` |
| `eslint e2e`; `prettier --check apps/web/e2e` | 0; 0 | no findings |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `node scripts/pattern-check.mjs --gate` | 0 | nothing found, but it counted 0 files: it does not check `e2e/` |

The test files match the hashes in `tests.md`.

## Deviations from the plan

- The click facts read the box with `boundingBox`; every reading is bounded by 1 s.
- Every search and proof command runs under `caffeinate -d -u` (owner's answer A).

## Test repairs

None.

## Notes for review

- **To promote at `HUMAN_ACCEPTANCE`** (patterns §12): browser checks need the display on and
  unlocked; on macOS run them as `caffeinate -d -u <command>`. A replay without it can fail in WebKit
  with `pointer check: not received` once the display sleeps.
- The runs of all rounds created local users (roughly 2,700, estimated); they stay until
  `pnpm db:reset`. No system setting was changed.
