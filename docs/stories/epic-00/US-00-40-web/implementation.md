---
artifact_type: implementation_report
story: US-00-40-web
layer: web
version: 1
status: DRAFT
updated_at: 2026-12-25T15:34:30Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-40-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/tests.md, version: 1 }
---

# US-00-40-web — Implementation

## Result

**BLOCKED** (spec → Causes: `rate_limited`, C3). The helper is done and green. The search brought back a
`signUp` failure whose cause is in the api, which this story may not change. **AC-2 is not met.**

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/web/e2e/sign-up.ts` | 10 s step limits; reports each register outcome; click facts with a pointer check; page snapshot off until success; rethrows a new error with the password replaced. Signature and `SIGN_UP_FULL_NAME` unchanged | AC-1, AC-3, AC-4 |

Config and register page unchanged. No `retries`, `force`, second submit or `waitForTimeout`.

## Cause found

| Item | Value |
| --- | --- |
| Reported | `sign-up: register answered 429 rate_limited after <n> ms` (refused at once) |
| Seen | 1 of 261 tests in full run 4 (chromium, 53 ms); 1 of 300 sign-ups in the repeat run (webkit, 98 ms) |
| Component | api registration throttle, client scope |
| Cause, read in the code (not instrumented) | `AccountRegistration.begin` reads `clock.now()` **before** `AttemptThrottle.reserve` takes the counter row lock. A free reservation writes `waitUntil` = its own `now`. A concurrent request with an earlier `now` that locks later finds `waitUntil - now > 0`, and `decide` (`domain/attempt-counter.ts`) refuses it, however few failures are counted |
| Race, not used-up failures | each failing run had exactly one refusal while the other workers kept signing up; a real wait (30 s in `.env.example`) would have refused every sign-up of that client. No `REGISTRATION_*` line was found in the local `.env`; the effective defaults were not read |
| Consistent with | the dev counter, read every 2 s during the repeat run (read-only), showed at most 1 counted failure and no live wait (samples can miss a few ms); 9 workers stay under the 10 free failures of `.env.example` |
| Effect beyond the tests | two sign-ups from one client within milliseconds: one can get `429`. Sign-in and Google sign-in also read the clock before `reserve`; their behaviour under it was not examined |

**For the amend** (story Notes: `risk: high`, api): in `apps/api` identity throttle, a concurrent free
reservation must not refuse another (for example: take `now` after the lock, or have `decide` treat a
counter within its free failures as not waiting), with a test of two reservations whose clock order
differs from their lock order. After it: repeat the whole Search and both proof commands.

## Search (AC-1)

9 workers (default), local stack and dev server up, times local (2026-12-25).

| # | Command (`pnpm --filter @archipelago/web ...`) | Start-end | Passed / failed | `signUp` failure |
| --- | --- | --- | --- | --- |
| 1 | `test:browser` | 17:21:36-17:23:54 | 261 / 0 | none |
| 2 | `test:browser` | 17:23:54-17:26:20 | 261 / 0 | none |
| 3 | `test:browser` | 17:26:20-17:28:42 | 261 / 0 | none |
| 4 | `test:browser` | 17:28:42-17:31:05 | 260 / 1 | chromium, `offline-actions.browser-spec.ts:53`, stopped at the register answer: `429 rate_limited`, 53 ms |
| 5 | `test:browser sign-up.browser-spec --repeat-each=100` | 17:31:37-17:33:02 | 299 / 1 | webkit, stopped at the register answer: `429 rate_limited`, 98 ms |

- Full run 5 was not made: the counts restart after a fix.
- Run 5 of this table was made after the failure, to reproduce it.
- No pointer fault, `no request sent`, `request failed`, `request pending` or step limit appeared:
  the signatures of the earlier reviews are **not reproduced**; no fix was made for them. Whether
  any of them was this throttle is not known.
- After each failure `test-results/` and the output had no match for the two patterns.

## Proof commands (AC-2)

Not run: AC-2 is not met while `BLOCKED`, and a later fix makes them run again. The repeat run above
(299 / 300) shows a single pass would not prove it.

## Test-timeout run (AC-4)

Throwaway `e2e/tmp-sign-up-timeout.browser-spec.ts` (register never answered, then `signUp`), by name,
17:20:58-17:21:29: 3 failed as expected; each browser prints `Test timeout of 30000ms exceeded` and
`sign-up: request pending`. Matches of `[0-9a-f]{12}Aa1!` or `__Host-session`: 0 in the output, 0 files
under `test-results/`. Spec, output and `test-results/` removed.

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/web test:browser sign-up` | 0 | 42 passed (6 are the expected `test.fail()` halves) |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0 | 5 tasks; 772 files, 14318 tests passed |
| `pnpm exec eslint e2e`; `pnpm typecheck` (in `apps/web`) | 0; 0 | no findings |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `node scripts/pattern-check.mjs --gate` | 0 | counted 0 files, so it did not check `sign-up.ts`; its width was checked with `awk` (no line over 100), its lint by ESLint |

Test file hashes equal those in `tests.md`.

## Deviations from the plan

- The click facts read the box with `boundingBox`; every reading is bounded by 1 s.
- Order, step 4: ends in `BLOCKED`, so step 5 (proof commands) did not run.

## Test repairs

None.

## Notes for review

- The runs created local users (about 1,100); they stay until `pnpm db:reset`.
- The throttle cause is a finding about `apps/api`; nothing there was changed or tested here.
