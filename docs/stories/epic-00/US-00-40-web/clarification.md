---
artifact_type: clarification
story: US-00-40-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-25T14:26:34Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
---

# US-00-40-web — Clarification

## Questions

### Q1 [acceptance] — How the 20 runs are loaded (blocking)

- **Status:** answered
- **Question:** AC-2 says "20 times in a row in each" browser. One after another (`--workers=1`), or
  with the default workers, as `test:browser` runs?
- **Why it matters:** the Chromium failures were seen in full parallel runs and one WebKit failure
  with one worker, so either way alone can pass and miss a cause.
- **Recommended:** both: 20 per browser with the default workers in one command (the binding proof),
  and 20 in WebKit with `--workers=1`.
- **Answer:** "Both (Recommended)" (option picked).
- **Decision:** C1: AC-2 is proven by two commands: 20 sign-ups per browser (Chromium, Firefox, WebKit) with the default workers in one command, the binding proof, and 20 in WebKit with `--workers=1`.

### Q2 [acceptance] — Which fixes count as masking (blocking)

- **Status:** answered
- **Question:** AC-3 forbids retries and fixed waits. May the fix lower `workers`, raise the test
  timeout, submit the form again, use `force`, or tick the box with focus + Space?
- **Why it matters:** each can turn the runs green while the cause stays.
- **Recommended:** never a second submit or `force`. A lower `workers`, a longer timeout or the
  keyboard only when the recorded cause is the load or the pointer itself, with the numbers in
  `implementation.md`. A refused submit fails at once and names the answer's `code`.
- **Answer:** "As recommended" (option picked).
- **Decision:** C2: never a second submit or `force`. A lower `workers`, a longer test timeout or focus + Space instead of the click only when the recorded cause is the load or the pointer itself, with the numbers in `implementation.md`. A refused submit makes the helper fail at once and name the `code` of the register answer.

### Q3 [scope] — A cause outside e2e/ and the auth page (blocking)

- **Status:** answered
- **Question:** The story covers causes in `e2e/` and in the page of `auth`. What if the cause is in the
  api (throttle, slow hashing), `lib/api` (the 5 s limit) or the dev server?
- **Why it matters:** R4 and R5 point there; the story is `web`, `risk: normal`.
- **Recommended:** a defect in the api, `lib/api` or session code: `BLOCKED`, and a story by a backlog
  amend. Only load of the local machine: solved here in the Playwright config, by Q2.
- **Answer:** "As recommended" (option picked).
- **Decision:** C3: a defect in the api, `apps/web` `lib/api` or session code makes the story `BLOCKED`, with a new story by a backlog amend. A cause that is only the load of the local machine is solved here in the Playwright config, under C2.

### Q4 [scope] — The password in files on a failed sign-up (blocking)

- **Status:** answered
- **Question:** Does this story also close R6, the password in `error-context.md` and in the printed
  `fill("…")` line?
- **Why it matters:** AC-3 already says no password is stored in a file, and today's helper does not
  meet that when it fails. It adds a check: a failure forced inside `signUp`.
- **Recommended:** yes. It is the same file and an AC of this story.
- **Answer:** "Yes (Recommended)" (option picked).
- **Decision:** C4: in scope. A failure forced inside `signUp` leaves no password in the printed output or in any file under `test-results/` (`error-context.md` and the `fill("…")` call log included); a check proves it.

### Q5 [acceptance] — When the search stops

- **Status:** answered
- **Question:** When does the search stop if the failure does not come back, and what is delivered then?
- **Why it matters:** AC-1 allows "the runs are recorded", but AC-2 can then pass with nothing fixed,
  and `TEST_FIRST` needs a red run that an intermittent failure may not give.
- **Recommended:** stop after 5 full `test:browser` runs and 100 sign-ups per browser. Then deliver
  the recorded runs, the R6 fix (its forced failure is the red run) and a helper that names the
  refusal, so the next failure explains itself.
- **Answer:** "As recommended" (option picked).
- **Decision:** C5: the search stops after 5 full `test:browser` runs and 100 sign-ups per browser without a failure. The story then delivers the recorded runs, the C4 fix (its forced failure is the red run of `TEST_FIRST`) and a helper that names the refusal.

### Q6 [scope] — Keeping the sign-up-only check

- **Status:** answered
- **Question:** Is the sign-up-only check kept in `e2e/`?
- **Why it matters:** `REVIEW` of every web story runs all of `e2e/`.
- **Recommended:** keep one short test; give the 20 repeats on the command line only.
- **Answer:** "Keep one test (Recommended)" (option picked).
- **Decision:** C6: one short sign-up-only browser check stays in `apps/web/e2e/`; the 20 repeats are given on the command line (`--repeat-each=20`), not in the spec file.

## Decisions

- C1 (Q1): AC-2 is proven twice: 20 sign-ups per browser with the default workers in one command (binding), and 20 in WebKit with `--workers=1`.
- C2 (Q2): never a second submit or `force`. A lower `workers`, a longer test timeout or focus + Space only when the recorded cause is the load or the pointer itself, with the numbers in `implementation.md`. A refused submit fails the helper at once and names the `code` of the register answer.
- C3 (Q3): a defect in the api, `apps/web` `lib/api` or session code makes the story `BLOCKED`; a backlog amend adds the story. Local machine load alone is solved here in the Playwright config, under C2.
- C4 (Q4): the password written or printed when a test fails inside `signUp` (context.md R6, R7) is closed in this story and proven by a forced failure.
- C5 (Q5): the search stops after 5 full `test:browser` runs and 100 sign-ups per browser without a failure; the story then delivers the recorded runs, the C4 fix and a helper that names the refusal.
- C6 (Q6): one sign-up-only check stays in `e2e/`; the repeats are a command-line option.

## Assumptions

- None.

## Out of scope

- A fix in the api, `apps/web` `lib/api`, or authentication, session or cookie code (C3; story Notes).
- Running the browser checks in CI (D65).
- Removing the test users the runs create (context.md R11: `pnpm db:reset`).

## Needs an ADR

- None.

## Spec checklist

- The files touched in `apps/web/e2e/` and, only under C2, `apps/web/playwright.config.ts`; the signature of `signUp(page)` and its end on `/en/welcome` stay for the five callers.
- The search for the cause: what is run, in which order and load, what is recorded per run (the status and `code` of the register answer; never the request body, a cookie or a field value), the stop rule of C5.
- How each of the two recorded failures (WebKit checkbox click; Chromium submit that never reaches Welcome) is told apart and what the fix of each may be under C2 and C3.
- How the helper reports a refused submit: fails at once, names the `code`, prints no credential.
- How a failure inside `signUp` keeps the password out of the output and of `test-results/` (R6, R7), and the forced-failure check that proves it, with the grep for `Aa1!` and `__Host-session`.
- The sign-up-only check and the two proof commands of C1.
- AC → check rows for AC-1 to AC-4; which rows are recorded runs and not automated tests.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given the failures of `signUp` seen in the story reviews, then each cause is reproduced and named in the story's artifacts; or, when no failure comes back in 5 full `test:browser` runs and 100 sign-ups per browser, the runs are recorded as such and the helper names a refused submit by the `code` of the register answer, so that the next failure explains itself. _(D-07-11 item 1)_
- AC-2 changed to: Given the web app, the api and the database started locally, when a check that only signs up runs 20 times in each of Chromium, Firefox and WebKit with the default workers in one command, and 20 times in WebKit with `--workers=1`, then every run passes. _(D-07-11 item 1; ADR-021 Decision 4)_
- AC-3 changed to: Given the helper, then no failure is hidden: the Playwright `retries` stay 0, no fixed wait, second submit or `force` is added; `workers`, the test timeout or the way the consent box is ticked change only when the recorded cause is the load of the machine or the pointer itself, with the numbers recorded; a refused submit fails at once. It still signs up through the registration page. _(ADR-021; US-00-38-ops AC-2)_
- AC-4 added: Given a test that fails inside `signUp`, when the run ends, then no password, token or session identifier is printed or written to a file, `test-results/` included; a forced failure shows it. _(NFR-004; US-00-38-ops AC-2, spec AC-3)_
- Notes, first bullet: "CLARIFICATION may change it" replaced by "one sign-up-only check stays in `e2e/`; the repeats are given on the command line".
- Notes, second bullet extended: a cause in the api, `apps/web` `lib/api` or session code also makes the story `BLOCKED`.
