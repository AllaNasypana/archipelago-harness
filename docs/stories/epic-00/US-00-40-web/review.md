---
artifact_type: review
story: US-00-40-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-12-25T18:04:59Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-40-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
---

# US-00-40-web — Review

## Verdict

PASS — every check passes with the Mac's display held on, every AC is covered, and no blocking
finding is open.

## Checks

Browser checks used the dev server already listening on port 3000 (its directory is `apps/web`) and ran
under `caffeinate -d -u`, the run condition of `implementation.md`. The display stayed on.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api; web) | 0; 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; web 14318 and api 3792 tests passed; 3 lint warnings in web, none in a file of this story |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `... test:browser` | 0 | 261 passed, 87 per browser (6 are the expected `test.fail()` halves) |
| `... test:browser sign-up.browser-spec --repeat-each=20` (plan) | 0 | 60 passed, 20 per browser |
| `... --repeat-each=20 --project=webkit --workers=1` (plan) | 0 | 20 passed |
| `... sign-up-failure -g "stays unanswered" --timeout=8000` (extra, AC-4) | 1, expected | 3 failed by the **test** timeout; no match for the two secret patterns in the output or in `test-results/`. The output does not show the step reached, so this only supports the recorded run |
| `node scripts/pattern-check.mjs dbc0f72` | 0 | nothing found, but 0 files: it does not read `e2e/` |
| `eslint e2e --max-warnings=0`; lines over 100 in the three files | 0; 0 | none, which covers the row above |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `sign-up-failure.browser-spec.ts` (request failed, pending, not sent, click facts); recorded search | yes; the search (5 full runs, 300 repeats, no failure) is the implementor's record, one more full run passed here |
| AC-2 | `sign-up.browser-spec.ts`; both proof commands | yes, repeated here, with the display on |
| AC-3 | `sign-up-failure.browser-spec.ts` (`429` with a code, `500` without); Limits read in the diff | yes |
| AC-4 | `sign-up-failure.browser-spec.ts` (error object, two file pairs); recorded test-timeout run | yes; the timeout case rests on the implementor's run, made on the same `sign-up.ts` (SHA-256 `453a8d71…` checked) |

Both spec files match the hashes in `tests.md`; there are no test repairs. The config, the register page
and every caller of `signUp` are unchanged.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Correctness | `apps/web/e2e/` | The story's files were missing from the working tree | All three are back |
| F2 | resolved | Correctness | `implementation.md` → Search | AC-1 search incomplete, `BLOCKED` on `429` | Repeated from zero on `dbc0f72`, causes and runs recorded |
| F3 | resolved | Correctness | `implementation.md` → Proof commands | AC-2 proof commands not run | Recorded, and repeated here |
| F4 | non-blocking | Correctness | `README.md` → Browser checks, step 3 | The steps do not say that the display must stay on, so a person who follows them can still get the WebKit failure | Owner: at acceptance, add to step 3 "on macOS as `caffeinate -d -u <command>` (web-patterns §12)" |

## Promote

- **P1** — `apps/web/docs/patterns/12-tests.md`, a new sub-bullet under "Browser checks (ADR-021)".
  No index line: the topic exists.

  ```markdown
  - Browser checks need the Mac's display on: with it off, WebKit gets no pointer events, and `signUp`
    fails at the checkbox with `pointer check: not received`. On macOS run them as
    `caffeinate -d -u pnpm --filter @archipelago/web test:browser`, with the screen unlocked and the
    lid open. (US-00-40-web)
  ```

No row of the module map changes.

## For the human

- **Confirm your answer "A".** The report reads it as: hold the display on as a condition of the run, and
  change no code or config. AC-2 is proven under that condition only.
- **The harness does not apply the condition by itself.** The `REVIEW` command in `stage-map.yaml` is
  plain `test:browser`. P1 reaches later web reviews through their `rules`; changing the command is a
  harness decision.
- **What to look at:** `submitRegistration` and `redacted` in `sign-up.ts`. Only the status, the `code` and
  the time are taken from the answer, and the thrown error is a new one without the password.
- **Residual risks:** the display as the cause rests on the timing in the power log and on failing with it
  off and passing with it on; a locked screen was not tested apart. The cause in the EPIC-07 reviews
  stays unknown. `PLAYWRIGHT_NO_COPY_PROMPT` is not a typed option: if an upgrade drops it, the file
  checks turn red.
- The browser runs left more local users; they stay until `pnpm db:reset`.
