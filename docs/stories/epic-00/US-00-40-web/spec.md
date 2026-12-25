---
artifact_type: specification
story: US-00-40-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-25T15:00:29Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-25T14:41:05Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-25T14:58:19Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-00-40-web — Make the browser sign-up helper reliable

## Summary

The Playwright helper `signUp(page)` names why a sign-up was refused, writes no password anywhere when
it fails, and passes repeated runs in Chromium, Firefox and WebKit. The cause of the failures seen in
earlier reviews is searched for by a fixed procedure and fixed only where this story may fix it. No
cause is established yet; this spec claims none.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F7 | (a), (b) A submit click that reaches its limit gives the same facts as the checkbox, with a Tests row, and the facts now hold a **pointer check**. (c) Causes tells a pointer that misses everything from one that misses only the checkbox; the first, and any pointer fault at the submit, is `BLOCKED` with the question in Open points. A submit click that fails for another reason has its row too |
| F8 | not decided here: it is the owner's, and stands in Open points with its options |
| F9, F10 | the start and end time of each run are recorded; the "load" action says what a step limit needs. The 5 runs are not spread: C5 sets their number only |

## Acceptance criteria

- **AC-1** Given the final diagnostics of the helper (Design → Helper), when the search (Design →
  Search) is run, then each `signUp` failure that comes back has its cause reproduced, named and
  handled by Design → Causes; or, when 5 full `test:browser` runs and 100 sign-ups per browser give no
  `signUp` failure, `implementation.md` records those runs as such. _(D-07-11 item 1, F5, C3, C5)_
- **AC-2** Given the web app, the api and the database started locally, when the sign-up-only check
  runs 20 times in each of Chromium, Firefox and WebKit with the default workers in one command, and
  20 times in WebKit with `--workers=1`, then every run passes on the final code.
  _(D-07-11 item 1, ADR-021 Decision 4, C1, C6)_
- **AC-3** Given the register answer is not `204`, then `signUp` fails at once, after one submit, with
  an error that names the HTTP status, the `code` and the time of the answer and holds nothing else of
  it; and nothing in the story hides a failure (Design → Limits). _(ADR-021, US-00-38-ops AC-2 and "retries", C2)_
- **AC-4** Given a test that fails inside `signUp`, at any step, when the run ends, then no password,
  token or session identifier is in the printed output or in a file under `test-results/`; a forced
  failure shows it for the page snapshot, for the call log of a password field and for a run that ends
  by the test timeout.
  _(NFR-004, US-00-38-ops AC-2 and spec AC-3, C4)_

## Out of scope

- A fix in the api, `apps/web` `lib/api`, or authentication, session or cookie code: `BLOCKED` (C3).
- Browser checks in CI, and the manual pass in real Safari (D65, D-08-01 item 4).
- Removing the users the runs create; they stay until the owner runs `pnpm db:reset`.
- The page snapshot of a test that fails **after** `signUp` returned: it stays as it is today.
- Quotes of `context.md` that bind only a changed registration page: FR-049, FR-051, NFR-006, BR-002,
  FR-001 (success, session failure), REG-03, REG-04. The page is not changed unless Design → Causes
  leads there; its behaviour then stays exactly as these rules state.
- NFR-005: no page or dialog is added, so no keyboard check. D-08-01 item 3: the risk stays `normal`, as a cause
  that would raise it is `BLOCKED`. D-08-04: the helper writes no table; it
  signs up through the page. D-08-06 item 7: items 2 and 3 of D-07-11 belong to other stories.

## Design — web

| Section       | Content                                                                                            |
| ------------- | -------------------------------------------------------------------------------------------------- |
| Route         | none: no route is added or changed                                                                 |
| Components    | none under `src/`; files below                                                                     |
| Form          | none: the helper fills the existing `RegisterForm`                                                 |
| UI states     | none                                                                                               |
| Design        | none: no mockup (`context.md` → Mockups)                                                           |
| Strings       | none: the helper locates by the existing `en.auth.register` keys; its error text is for developers |
| BFF and data  | reads the answer of `POST /api/auth/register`; no route handler or api client change               |
| Accessibility | none: no UI                                                                                        |

### Files

| File                                           | Change                                                                                                                             |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/sign-up.ts`                      | the helper below; `signUp(page: Page): Promise<void>`, `SIGN_UP_FULL_NAME` and the end on `/en/welcome` stay, so no caller changes |
| `apps/web/e2e/sign-up.browser-spec.ts`         | new: one test that only signs up (C6); no loop or repeat in the file                                                               |
| `apps/web/e2e/sign-up-failure.browser-spec.ts` | new: the failure checks of AC-1, AC-3 and AC-4 (C4, C5); a separate file, so the repeat commands do not run them                             |
| `apps/web/playwright.config.ts`                | only when the recorded cause is the load of the machine (C2, C3): `workers` or the test timeout                                    |
| the register page of `auth`                    | only by Design → Causes; the plan then reads patterns §9, §9a, §10, §10a                                                           |

### Helper: how each outcome is reported

The helper starts watching `POST /api/auth/register` (request, failure, answer) before the one submit
click. A click that fails leaves no unhandled rejection.

**Step limit.** Each step after the checklist (confirm, name, email, checkbox, submit click, and "the
request is sent" after the click) has its own limit of **10 s**. Reason: in the trial a `fill` or
`check` cut off by the test timeout printed only `Test timeout … exceeded`, with no step and no call
log; with its own limit it ends in an error while the page is still open to be read. A step limit only
makes a run fail sooner; it is not the test timeout of C2. The waits for the answer and for Welcome
get no limit from the helper.

| Outcome | Result |
| --- | --- |
| `204` | wait for `/en/welcome`, then return |
| `204`, but Welcome does not open | the timeout, reported at the wait for the URL |
| any other status, JSON body with a string `code` | throws at once: status, `code`, milliseconds from the click to the answer |
| any other status, no such body | throws at once: status, the fixed words `no code`, the same milliseconds |
| the request fails (no HTTP answer) | throws at once: `request failed`, the browser's failure text, the milliseconds |
| no request within the step limit | throws: `no request sent`, and the `name` attributes of the fields marked `aria-invalid`, or `none` |
| the request was sent and has no answer | the timeout, reported at the wait for the answer, with `request pending` |
| the checkbox click or the submit click reaches its limit | Playwright's error with its call log, redacted, plus the **click facts** below |
| another step reaches its limit | Playwright's error of that step, redacted |
| the test timeout cuts off a step before its limit | the test timeout; the step may be missing (see Causes) |

The error holds nothing else of the answer (body, `fieldErrors`, header, cookie) and no field value.
The codes come from `bffErrorResponse` (`lib/api/errors.ts`) and `withSameOrigin`
(`lib/auth/same-origin.ts`, `403` `origin_not_allowed`).

**Click facts**, read right after the limit, in this order:

1. The box of the control (checkbox or submit button), the viewport size, the scroll offset, and the
   topmost element at the centre of the box (tag, `id`, class; `the control` when it is the control or
   inside it).
2. The **pointer check**: one `page.mouse.move` to (10, 10), and the position where the page received it,
   or `not received`. It **landed** when both coordinates are within 1 px. It presses nothing.

No text or value is read. If a reading fails, the original error is still thrown. The facts stay in the
helper, so the next failure explains itself (C5). Whether the box was moving is in Playwright's call log
(`element is visible, enabled and stable`, or `element is not stable`).

### Helper: how the password stays out

Read in the installed Playwright 1.66.1 (`_takePageSnapshot`, `didFinishTest` in
`playwright/lib/index.js`; `buildErrorContext` in `errorContext.js`; `_fill` in `coreBundle.js`) and
tried on a **stub form** in the three browsers, not on the real page; the checks below cover that.

| Where the password gets out | Closed by |
| --- | --- |
| the page snapshot in `error-context.md` holds the value of a `type=password` input, also when the test ends by the test timeout | `process.env.PLAYWRIGHT_NO_COPY_PROMPT` set in the worker before the first password fill |
| `fill("<value>")` in the call log of a failed fill: in the message, the stack and the error's `log` property | the password replaced in the message and the stack; `log` dropped by the next row |
| the ARIA snapshot on the `matcherResult` of a failed locator assertion, written whatever the variable says | the helper throws a **new** `Error` with only the redacted message and stack: no `cause`, `log` or `matcherResult` |

- The third leak cannot start in today's helper: the snapshot is attached when the asserted element is
  missing (seen with `toBeVisible`), not by `toHaveCount`, and `toPass` drops it. The rule protects a
  later assertion, so its test checks the thrown object.
- The variable is removed only after a successful sign-up, never in a `finally`: Playwright takes the
  snapshot after the test function ended. A failure after `signUp` keeps its snapshot.
- It is set in the helper, not in the config: the config changes only under C2, and other failures
  keep their diagnostics.
- The variable is not in the typed config, so an upgrade may drop it: the committed failure check
  turns red then.
- **What to search for:** the generated value, `[0-9a-f]{12}Aa1!`, and `__Host-session`. The bare
  literal `Aa1!` of the clarification's checklist gives a false match: `error-context.md` quotes the
  source around the failing line, and `sign-up.ts` holds that literal.

### Search (AC-1)

1. The reporting and the password protection above come first; they change no action on the page.
   The step limits only end a step sooner. So a failing run is safe and explains itself.
2. Run, with the local stack up and the default workers:
   - 5 times `pnpm --filter @archipelago/web test:browser`;
   - once `pnpm --filter @archipelago/web test:browser sign-up.browser-spec --repeat-each=100`.
3. A `signUp` failure: name the cause, act by Causes, then start step 2 again. C5 counts runs without
   a failure, so the counts restart after a fix.
4. No `signUp` failure in all of step 2: the search ends. A signature that never came back is recorded
   as not reproduced; no fix is made for it.

A failure outside `signUp` in a full run is recorded by test name and does not restart the counts.

**Recorded per run** in `implementation.md`: the command, start and end time, workers, passed / failed; per `signUp`
failure: browser, the step it stopped at, and what the helper reported: status, `code` and
milliseconds, or `no request sent` with the field names, `request failed` with its text, or
`request pending`; for the checkbox or submit click, its facts and the `stable` and `intercepts` lines
of the call log.
For a cause of load also the numbers: how long the step or the answer took, and failures / runs with
the default workers and with fewer. Never the request body, a cookie or a field value.

### Causes: what each may lead to

"Load" always means: the failure is gone with fewer workers, in the recorded numbers. Its action is
`workers` or the test timeout in the config (C2); for a step that reached its 10 s limit only `workers`
can help.

**The pointer signature** is a checkbox or submit click that reached its limit with
`… intercepts pointer events`. The first four rows split it; the first that fits decides.

| Seen | Cause to confirm | Action |
| --- | --- | --- |
| signature, on either control; the pointer check did not land | the pointer misses every element | `BLOCKED` with the owner's question (Open points): focus + Space on the checkbox would only move the failure to the next click |
| signature, on either control; the box is outside the viewport, not `stable`, or another element is topmost | the layout of the register page | fixed in the page: it touches no authentication, session or cookie code |
| signature, on the checkbox; none of the above | the pointer itself, at the checkbox only | focus + Space instead of the click, with the numbers (C2) |
| signature, on the submit; none of the above | the pointer itself, at the submit | `BLOCKED` with the same question: C2 allows the keyboard for the consent box only |
| `rate_limited` | the throttle of the api | `BLOCKED` (C3) |
| `session_not_established`, `origin_not_allowed` | session or BFF security code | `BLOCKED` (C3) |
| `unexpected` after about `API_TIMEOUT_MS` (5 s, `lib/api/config.ts`) or later | load; the time is only an indication, as it includes the compile by `next dev` | as load; if it also comes with `--workers=1`, `BLOCKED` (C3) |
| `unexpected` sooner | the api or `lib/api` | `BLOCKED` (C3) |
| `validation_failed`, `email_already_registered` | the values the helper typed | fixed in the helper; if the values were valid and new, `BLOCKED` (C3) |
| `no request sent`, with field names | the form refused the values: typed wrong, or lost by the page | fixed in the helper or the page, within story Notes |
| `no request sent`, `none` | the click did not submit the form | as the row above; or load |
| `request failed` | the page was left or reloaded, or the web server dropped the connection | helper or page: fixed there; or load; otherwise `BLOCKED` (C3) |
| `request pending` | the web server or the api does not answer | load; otherwise `BLOCKED` (C3) |
| another step, or the checkbox or submit click without the signature, reaches its limit, or the test timeout comes first | the helper, the page, or load | helper or page: fixed there within story Notes; or load. No step named: repeat that run with `--timeout=60000` on the command line, only to name the step |
| `204`, Welcome does not open | load (the page compiles), or the session | load; session code: `BLOCKED` (C3) |

Anything else outside `e2e/` and the register page: `BLOCKED` (C3). `BLOCKED` names what the
helper reported and the numbers: for (C3), for the amend that adds the `risk: high` story; for the
pointer, for the owner's answer. AC-2 is not met while the story is `BLOCKED`.

### Proof commands (AC-2)

| Command                                                                                                          | Expected                            |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `pnpm --filter @archipelago/web test:browser sign-up.browser-spec --repeat-each=20`                              | 60 passed: 20 per browser (binding) |
| `pnpm --filter @archipelago/web test:browser sign-up.browser-spec --repeat-each=20 --project=webkit --workers=1` | 20 passed                           |

They run last. A later change to the helper, the config or the register page makes them run again.
"Default workers" is what the config gives: Playwright's own default, or the `workers` set under C2.
`--repeat-each` spreads one test over the workers without `fullyParallel` (checked: 20 repeats of one
test used 9 workers).

### Limits

- `retries: 0`, `reporter: 'list'`, and trace, video and screenshot `off` stay in the config; no
  `storageState`.
- No `waitForTimeout`, second submit or `force` in `signUp`. The `1_000` in its `toPass` block is the
  limit of a polling assertion and stays.
- The 10 s step limits are not waits: a step that is done goes on at once.
- The pointer check runs only after a click has failed, and `signUp` still throws: no second try.
- `workers`, the test timeout and the way the consent box is ticked change only by Causes.
- The sign-up still goes through `/en/register`, with a fresh random password and email.

These are read in the diff by `REVIEW`; no test asserts source text.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1 | recorded runs | `implementation.md` holds the runs of Search and, per `signUp` failure, its cause and action |
| AC-2 | e2e (browser), recorded runs | the sign-up-only test ends on `/en/welcome`; both proof commands pass, with their counts recorded |
| AC-3: refusal with a `code` | e2e (browser) | the answer is stubbed as `429` `rate_limited`, sent after a known delay, with a marker text in `fieldErrors`, in another body field and in a header. `signUp` rejects before the test timeout; the error has `429`, `rate_limited` and a number of milliseconds not below the delay, and no marker; one register request was sent |
| AC-3: refusal without a `code` | e2e (browser) | the same with a `500` whose body is marker text, not JSON: `500`, `no code`, the milliseconds, no marker |
| AC-1: request failed | e2e (browser) | with the register request aborted, `signUp` rejects before the test timeout with `request failed` |
| AC-1: no request sent | e2e (browser) | with a submit the form refuses on Full name, the error has `no request sent` and `fullName`; no register request was seen |
| AC-1: request pending | e2e (browser) | with the request never answered and a short default timeout on the page, the error has `request pending` |
| AC-1: click facts, checkbox | e2e (browser) | with an element laid over the checkbox, the error names that element as the topmost and holds the box, the viewport, the scroll offset and a pointer check that landed |
| AC-1: click facts, submit | e2e (browser) | the same with the element laid over the submit button only: the checkbox is ticked, the error names the element and holds the same facts; no register request was seen |
| AC-4: error object, on a refusal and on a failed password fill | e2e (browser) | message and stack hold no generated password; the fill case still has the call-log line `fill("…")`, with the value replaced; the error has no own property but `message` and `stack`, so a rethrown Playwright error (`log`, `matcherResult`) fails |
| AC-4: files, on a refusal and on a failed password fill | e2e (browser) | the `error-context.md` of a test that failed inside `signUp` holds the **expected** failure (`429` and `rate_limited`, or the `fill(` line), so a failure before the password cannot pass; it holds no generated password and no `__Host-session` |
| AC-4: end by the test timeout, whole run | recorded run, three browsers | the register request is never answered, so both password fields are filled and the **test** timeout ends the test: the output has `request pending`, and the saved output and every file under `test-results/` have no match for the two search patterns |

The checks run in all three browsers. The stubbed cases create no user. No case of their own:
"`204`, but Welcome does not open" and "another step reaches its limit" (Playwright's own timeouts; the
failed fill is one of them), `none` (the same report with an empty list), and a pointer check that did
not land (it cannot be produced on demand; the two rows above prove the reading). "Recorded run" is a command
`IMPLEMENTATION` runs, with its result in `implementation.md`; it is not a deferred manual check.

## Open points

- **For the owner (F8), needed only if the pointer fault comes back:** what to do when WebKit's pointer
  misses every element, or the submit. The review saw such an episode of about 4 minutes on a stub page,
  start and end unexplained; it also breaks the callers' clicks after `signUp`. Options: (1) a fault of
  the local tool: name it, record it, rerun later, change no click; (2) the keyboard for the submit too,
  which hides the fault until the caller's first click; (3) decide when it comes back. The review
  suggests (1), which must also say how AC-2 is then proven. Until an answer, (3) holds: `BLOCKED`.
- The pointer check was tried on a stub page in the three browsers, plain and with a covered button: it
  landed each time. What it reads during an episode is not known; if it lands there too, the
  checkbox row applies first and the next failed click, at the submit, is `BLOCKED`.
- The file checks need a test that fails, while `test:browser` stays green. One way that worked in a
  trial: a serial pair, the first test marked `test.fail()`, the second reading its
  `error-context.md`. PLANNING chooses.
- `test.fail()` does not accept a test that ends in the **test** timeout, and the partner is then
  skipped (checked). So a committed forced failure must end in an error; the test timeout is the
  recorded run. Today's helper waits for Welcome after a refusal, so the red run needs a short default
  timeout on the page, which must still leave the register page time to open.
- The output a passing run prints does not show an expected failure, so the pair alone does not prove
  the printed half; the error-object row and the recorded run do.
- How the password fill, the refused submit and the covered controls are forced is left to PLANNING. The
  password field is filled inside `toPass`, which retries; the confirm field has the step limit.
- The WebKit failure went away once with no change to the helper (`context.md` R2): "not reproduced"
  is a possible and valid end of AC-1.
