---
artifact_type: test_report
story: US-00-40-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-25T15:15:46Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-40-web/plan.md, version: 1 }
---

# US-00-40-web — Tests

## Tests

All run in Chromium, Firefox and WebKit: 14 tests per project, 42 in all. F = `apps/web/e2e/sign-up-failure.browser-spec.ts`, S = `apps/web/e2e/sign-up.browser-spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-2 | S | signs a new user up through the registration page | e2e (browser) |
| AC-3 | F | names a refused submit that has a code / no code, and nothing else of the answer (2) | e2e (browser) |
| AC-1 | F | reports a register request that got no HTTP answer | e2e (browser) |
| AC-1 | F | reports a register request that stays unanswered | e2e (browser) |
| AC-1 | F | names the refused field when the form sends no request | e2e (browser) |
| AC-1 | F | gives the click facts when the checkbox / submit button is covered (2) | e2e (browser) |
| AC-4 | F | throws an error without the password after a refused submit / a failed password fill (2) | e2e (browser) |
| AC-4 | F | fails inside signUp after ... (2, `test.fail()`: the first of each serial pair) | e2e (browser) |
| AC-4 | F | writes no password or session identifier after ... (2, reads the pair's `error-context.md`) | e2e (browser) |

Notes:

- Each forced case first asserts that the forced state was reached (request count, `aria-invalid`,
  cover attached, `readonly` confirm field), so a load timeout cannot pass for the expected red.
- Text that could hold a password is asserted by booleans, or with the value replaced first.
- The file pairs can turn green: with `PLAYWRIGHT_NO_COPY_PROMPT=1` set in the shell, the
  refused-submit pair still wrote `error-context.md` in all three projects and failed only on `429`
  and `rate_limited`, no longer on the password.
- The recorded runs of the plan's matrix (AC-1 search, AC-2 proof commands, AC-4 test-timeout run)
  belong to IMPLEMENTATION. None is a deferred manual check.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/web test:browser sign-up` (default workers, local stack and dev server
running): exit 1, 33 failed, 9 passed (3 are S; 6 are the `test.fail()` halves, expected failures
that the list reporter marks ✘). Each row below failed at the same assertion in all three projects.

| Failing test (F) | Fails at: expected → received |
| --- | --- |
| refused submit, code / no code | `register answered 429 rate_limited after` / `500 no code after` → `page.waitForURL: Timeout` |
| no HTTP answer | `/^sign-up: request failed .../` → `page.waitForURL: Timeout` |
| stays unanswered | `sign-up: request pending` → `page.waitForURL: Timeout` |
| no request sent | `no request sent; invalid fields: fullName` → `page.waitForURL: Timeout` |
| checkbox / submit covered | `/^topmost: div#test-cover$/m` → `locator.check` / `locator.click` timeout (`intercepts pointer events`), no facts |
| error after a refused submit | own properties `message, stack` → more (the password assertion passes today: a URL wait holds none) |
| error after a failed fill | password in message or stack: false → true; own properties → more (the `fill("` line assertion holds today) |
| files after a refused submit | `# Error details` names `429`, `rate_limited`: true → false; password in the file: false → true |
| files after a failed fill | password in the file: false → true |

The cookie-name assertion holds today in both pairs: it guards a regression and was not seen red.
`apps/web/test-results/` and the saved output, which held generated passwords, were removed.

## Green on entry

| Test | Reason |
| --- | --- |
| S, three projects | by design (plan → TEST_FIRST): it is the repeat target of AC-2, and today's helper signs up when nothing goes wrong |

The six `test.fail()` halves are expected failures both before and after the change.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/e2e/sign-up.browser-spec.ts` | `144575799528926f81c7c595cb838f51666ef17779a04be47223ae8dfdc57edb` |
| `apps/web/e2e/sign-up-failure.browser-spec.ts` | `5be80f9b1df28ba94ebe18f0ac8b43fd548626730563c159bc395e24a34b2fbd` |
