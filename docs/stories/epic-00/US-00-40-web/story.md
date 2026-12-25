---
id: US-00-40-web
epic: EPIC-00
layer: web
title: Make the browser sign-up helper reliable
risk: normal
depends_on: US-00-42-api
brd_refs: [NFR-004, NFR-005]
epic_refs: [ADR-021, D-07-11, EPIC-07 EPIC_REVIEW F5]
version: 2
---

# US-00-40-web — Make the browser sign-up helper reliable

**As** the owner **I want** the helper that signs a test user up to work on every run **so that** a
red browser check of a Reflection page means a defect of that page.

- **AC-1** Given the failures of `signUp` seen in the story reviews, then each cause is reproduced
  and named in the story's artifacts; or, when no failure comes back in 5 full `test:browser` runs
  and 100 sign-ups per browser, the runs are recorded as such and the helper names a refused submit
  by the `code` of the register answer, so that the next failure explains itself.
  _(D-07-11 item 1)_
- **AC-2** Given the web app, the api and the database started locally, when a check that only signs
  up runs 20 times in each of Chromium, Firefox and WebKit with the default workers in one command,
  and 20 times in WebKit with `--workers=1`, then every run passes.
  _(D-07-11 item 1; ADR-021 Decision 4)_
- **AC-3** Given the helper, then no failure is hidden: the Playwright `retries` stay 0, no fixed
  wait, second submit or `force` is added; `workers`, the test timeout or the way the consent box is
  ticked change only when the recorded cause is the load of the machine or the pointer itself, with
  the numbers recorded; a refused submit fails at once. It still signs up through the registration
  page. _(ADR-021; US-00-38-ops AC-2)_
- **AC-4** Given a test that fails inside `signUp`, when the run ends, then no password, token or
  session identifier is printed or written to a file, `test-results/` included; a forced failure
  shows it. _(NFR-004; US-00-38-ops AC-2, spec AC-3)_

Notes:

- Area: `apps/web/e2e/sign-up.ts` and what it touches in `e2e/`. The number 20 is this backlog's
  measure, not a product rule; one sign-up-only check stays in `e2e/`, and the repeats are given on
  the command line.
- If the cause is in the registration page itself, the fix belongs to the feature `auth` and is made
  here only when it changes no authentication, session or cookie code; otherwise, and when the cause
  is in the api, `apps/web` `lib/api` or session code, the story is `BLOCKED` and a story with
  `risk: high` is added by an amend.
- First web story of the epic, as D-07-11 asks. Foundation story: no epic owns the browser test
  tool.
