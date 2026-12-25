---
artifact_type: implementation_plan
story: US-00-40-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-25T15:09:16Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-40-web/spec-review.md, version: 3 }
---

# US-00-40-web — Plan

## Approach

Only test-tool code changes first: `e2e/sign-up.ts` keeps its signature and learns to report each
outcome and to keep the password out of errors and files (spec → Design → Helper). A new failure spec
forces each outcome through page stubs and init scripts, so it is red on today's helper and creates no
user. Then the search of spec → Design → Search runs on the final helper, and only its recorded result
may change the config or the register page (spec → Causes). No new module, dependency or option.

## Changes

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/web/e2e/sign-up.browser-spec.ts` (create; TEST_FIRST) | one test: `signUp(page)`, then the URL is `/en/welcome`; no loop (C6) | AC-2 |
| 2 | `apps/web/e2e/sign-up-failure.browser-spec.ts` (create; TEST_FIRST) | the forced failures of the matrix; how they are forced: Test mechanics | AC-1, AC-3, AC-4 |
| 3 | `apps/web/e2e/sign-up.ts` (modify) | `signUp(page: Page): Promise<void>` and `SIGN_UP_FULL_NAME` unchanged; private helpers below | AC-1, AC-3, AC-4 |
| 4 | `apps/web/playwright.config.ts` (modify, **only** for a recorded cause of load) | `workers` or the test timeout (C2, C3); otherwise untouched | AC-1, AC-2 |
| 5 | `features/auth/components/register-form/` (modify, **only** for a recorded cause in the page) | the fix spec → Causes names; first read patterns §9, §9a, §10, §10a; behaviour of FR-049, FR-051, NFR-006, REG-03, REG-04 unchanged | AC-1 |

A page fix (#5) that `jsdom` or a browser check can observe and no existing row covers is
`CHANGES_REQUIRED` + `test_gap`, not an untested change.

### #3: inside `sign-up.ts`

| Private part | Does |
| --- | --- |
| `STEP_LIMIT_MS = 10_000` | the limit of confirm, name, email, `check()`, submit `click()` and "request is sent" |
| `clickWithFacts(page, control: Locator, act: () => Promise<void>): Promise<void>` | for the checkbox and the submit: on a `TimeoutError` throws a new `Error` of its message plus the click facts; any other error passes through |
| `clickFacts(page, control: Locator): Promise<string>` | the box, viewport, scroll, topmost element, then the pointer check (move listener installed, one `page.mouse.move(10, 10)`, read). Every reading is bounded; a failed one gives `unavailable`, never a new throw |
| `submitRegistration(page): Promise<void>` | starts the watchers (register request seen; response; `requestfailed`), each with a `catch` attached; one submit click; polls "request sent" (`expect.poll`, step limit); then response or failure with no limit of its own; reports by spec → the outcome table; on `204` returns |
| `redacted(error: unknown, password: string): Error` | a **new** `Error` with only message and stack, the password replaced by `<password>` in both |

Order in `signUp`: make the password; set `process.env.PLAYWRIGHT_NO_COPY_PROMPT`; inside one `try`:
the existing steps with their limits, `submitRegistration`, `waitForURL`; `catch` throws
`redacted(...)`; after the `try` succeeds, delete the variable (never in a `finally`).

In `submitRegistration`: the three watchers match only `POST` `/api/auth/register` (other requests of
`next dev` may fail on their own); the clock starts immediately before `click()`; "request sent" is
awaited **before** the response and failure watchers are raced, so an unsent form is never reported
as pending, also when a page default timeout applies to those watchers.

Message forms (fixed here so tests and helper agree; all start with `sign-up:`):

| Outcome | Message |
| --- | --- |
| refusal | `sign-up: register answered <status> <code or "no code"> after <n> ms` |
| no HTTP answer | `sign-up: request failed (<failure text>) after <n> ms` |
| not sent | `sign-up: no request sent; invalid fields: <names, comma-separated, or "none">` |
| no answer | `sign-up: request pending`, then the waiter's message |
| click facts, one line each | `control box: x= y= w= h=`, `viewport: <w>x<h>; scroll: <x>,<y>`, `topmost: <"the control" or tag#id.class>`, `pointer check: <"landed" or "missed"> <x>,<y>` or `pointer check: not received` |

## Test mechanics (#2)

All cases run in the three projects, use `page.route('**/api/auth/register', ...)` and
`page.addInitScript`, and set `page.setDefaultTimeout(10_000)` so today's helper fails inside the test
timeout. A rejected `signUp` is caught as a value. Assertions about secrets compare **booleans**
(`pattern.test(text)` is `false`), so a failing run never prints what it found.

| Forced case | How |
| --- | --- |
| refusal | the route waits a known delay, then fulfils; the marker sits in `fieldErrors`, another body field and a header (`429`), or is the whole non-JSON body (`500`); requests counted with `page.on('request')` |
| request failed / pending | the route aborts / never answers |
| no request sent | a capture `pointerdown` listener on the submit button empties `input[name=fullName]` (native value setter + `input` event) |
| failed password fill (F12) | a capture `input` listener on `password` sets `readOnly` on `passwordConfirmation`, which has the step limit |
| covered checkbox / submit | on the first `input` of `email`, an element with id `test-cover` is placed absolutely over the control, inside its parent |
| file check | a `serial` pair per case (refusal, failed fill): the first is `test.fail()`, calls `signUp` and keeps `testInfo.outputPath('error-context.md')`; the second reads that file |

The file quotes about 100 source lines around the failing line, so: the expected failure
(`429` and `rate_limited`, or `fill(`) is searched **only in the `# Error details` section**; the two
forbidden patterns are searched in the whole file; the cookie name is built from parts
(`['__Host', 'session'].join('-')`), so no quoted source line holds the literal: `lib/auth/constants`
starts with `import 'server-only'` and cannot be imported by a Playwright spec.

**TEST_FIRST:** #1 passes on today's helper (it is the repeat target of AC-2, not a red case); #2 is
red. The red run prints the password and writes it under `test-results/`: keep the output in a file
outside the repository, quote no line that holds a value, and remove `test-results/` and that file
afterwards.

## Order of IMPLEMENTATION

| Step | Do |
| --- | --- |
| 1 | #3 until #1 and #2 are green in three browsers; lint, typecheck, `pattern-check --gate` |
| 2 | the recorded test-timeout run (matrix, AC-4 whole run): a throwaway file `e2e/tmp-sign-up-timeout.browser-spec.ts` (never-answering route, then `signUp`; no TEST_FIRST file is edited), run by name in the three browsers, deleted before any count; search output and `test-results/`, then remove them |
| 3 | spec → Search step 2: 5 full runs and 100 sign-ups per browser, with the fields of "Recorded per run"; after any failure, search `test-results/` for the two patterns before anything else |
| 4 | per `signUp` failure: spec → Causes (#4, #5 or `BLOCKED`), then step 3 again. F11: a topmost element that is not the page's own (for example `nextjs-portal` of `next dev`) falls under the last rule of Causes, not the layout row. F8: no owner answer, so a pointer fault at every element or at the submit is `BLOCKED` |
| 5 | both proof commands last; again after any later change to #3, #4 or #5 |

## Impact

- Five specs call `signUp` (`context.md` → Existing code): no change to them, no existing expectation changes.
- A step that took over 10 s but finished within the 30 s test now fails. That is a recorded failure
  for Causes (load: only `workers` helps), never a longer step limit.
- A failure inside `signUp` no longer has a page snapshot; a later failure of the same test keeps it.
  In a worker the variable stays set after a caught or expected failure until the next successful sign-up.
- Runs: each sign-up leaves a local user (about 60 per proof run); the stubbed cases create none. The
  two click-facts cases add about 10 s each per browser to `test:browser`.
- No product code, BFF route, api contract or database change, unless #5 applies.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| §8 | File roles | check files and their helper stay in `e2e/`; diagnostics are private to the one helper (#1–#3) |
| §12 | Tests | fresh user through the register page, no `storageState`, seed or table write; trace, video, screenshot off; locate by role and name from the message files, except the init scripts and the `aria-invalid` reading, which need `name` attributes (#1–#3) |

## Migration

None.

## Decisions

| Decision | Choice and why |
| --- | --- |
| Where the diagnostics live | in `sign-up.ts`: one user; spec → Files lists no second module |
| Waiting for "request sent" | `expect.poll` with the step limit: no timer and no fixed wait, and the limit starts after the click |
| Page snapshot switch | `PLAYWRIGHT_NO_COPY_PROMPT` in the worker, as the spec states (untyped; the failure spec turns red if an upgrade drops it) |
| Test-timeout case | a recorded run: `test.fail()` does not accept a test timeout (spec → Open points). That the helper's `catch` still runs then, also for a pending response, was tried on a stub page in Chromium and WebKit |

No Next.js API is relied on; no ADR is needed beyond ADR-021.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | recorded runs | `implementation.md` | Search runs; per `signUp` failure its cause and action, or "not reproduced" |
| AC-1 | e2e (browser) | `apps/web/e2e/sign-up-failure.browser-spec.ts` | request failed; no request sent names `fullName` and no request seen; request pending; covered checkbox: `test-cover` topmost, box, viewport, scroll, pointer check landed; covered submit: the same, checkbox ticked, no request seen |
| AC-2 | e2e (browser) | `apps/web/e2e/sign-up.browser-spec.ts` | sign-up ends on `/en/welcome` |
| AC-2 | recorded runs | `implementation.md` | proof commands: 60 passed (20 per browser); WebKit `--workers=1` 20 passed |
| AC-3 | e2e (browser) | `apps/web/e2e/sign-up-failure.browser-spec.ts` | `429 rate_limited` and non-JSON `500` (`no code`): status, code, ms not below the delay, no marker, one request, rejects before the test timeout |
| AC-4 | e2e (browser) | `apps/web/e2e/sign-up-failure.browser-spec.ts` | error object on refusal and failed fill: no password in message or stack, `fill("` line kept on the fill case, own properties only `message` and `stack`; the two file pairs: expected failure present, no `[0-9a-f]{12}Aa1!`, no session cookie name |
| AC-4 | recorded run, three browsers | `implementation.md` | register never answered until the **test** timeout: from a throwaway spec (Order, step 2): output has `request pending`; output and `test-results/` match neither pattern |

Limits of spec → Design (no retry, no `force`, no second submit, no `waitForTimeout`) are read in the diff.

## Checks

Beyond the baseline (`test:browser` is part of the web checks; local stack and `pnpm dev` up):

- `pnpm --filter @archipelago/web test:browser sign-up.browser-spec --repeat-each=20`
- `pnpm --filter @archipelago/web test:browser sign-up.browser-spec --repeat-each=20 --project=webkit --workers=1`
