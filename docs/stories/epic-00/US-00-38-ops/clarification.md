---
artifact_type: clarification
story: US-00-38-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-21T21:55:11Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
---

# US-00-38-ops — Clarification

## Questions

### Q1 [secrets] — Where the helper's password and session may live (blocking)

- **Status:** answered
- **Question:** Where may the helper's secrets live? A saved `storageState` file holds the session cookie; a Playwright trace or HTML report records request bodies (the password) and cookies.
- **Why it matters:** AC-2 ("no password, token or session identifier is committed or logged"; NFR-004) is decided by the config and the helper.
- **Recommended:** a random password and a unique `…@example.test` email per user, created in memory and never printed; no `storageState` file on disk — the helper signs a user up in the test's own browser context (a fixture), so nothing holds a session after the run; trace, video and screenshots off by default (`retain-on-failure` would capture the sign-up); the report directories git-ignored (Q2).
- **Answer:** "yes, accept your recommendation"
- **Decision:** A random password and a unique `…@example.test` email per user, created in memory and never printed; no `storageState` file on disk (the helper signs the user up in the test's own browser context); trace, video and screenshots off, including on failure.

### Q2 [scope] — Git-ignoring Playwright's output folders (blocking)

- **Status:** answered
- **Question:** May the story add `test-results/` and `playwright-report/` (Playwright's output folders) to `apps/web/.gitignore`? The Area of the story does not list it.
- **Why it matters:** without it a run leaves untracked output that could be committed; adding it outside the Area would be a stray change.
- **Recommended:** yes, two lines in `apps/web/.gitignore` (root tooling configuration, ops scope).
- **Answer:** "yes, add both lines to apps/web/.gitignore"
- **Decision:** The story adds `test-results/` and `playwright-report/` to `apps/web/.gitignore`; that file joins the story's Area.

### Q3 [verification] — Page of the sample check

- **Status:** answered
- **Question:** Which signed-in page does the sample check open?
- **Why it matters:** AC-3 says "one signed-in page the spec names".
- **Recommended:** the Dashboard (`/en/dashboard`, `/uk/dashboard`) of the fresh user: NFR-006 names it, it is protected and needs no data.
- **Answer:** "yes, the Dashboard"
- **Decision:** The sample check opens `/en/dashboard` and `/uk/dashboard` of the freshly signed-up (unverified) user; the unverified-email banner is part of the checked page.

### Q4 [environments] — Server, origin and TLS

- **Status:** answered
- **Question:** Against which server and origin do the checks run, and how is TLS handled?
- **Why it matters:** the session cookies are `__Host-` + `Secure`; WebKit drops them on `http://localhost` (README), so a plain-HTTP `next start` breaks the WebKit sign-in; the mkcert CA is likely not trusted by Playwright's own browsers. US-00-37-web wants to reproduce under `next start` too.
- **Recommended:** the base URL is `APP_ORIGIN` (`https://localhost:3000`, the started `pnpm dev`), with `ignoreHTTPSErrors` for the local certificate; no `webServer` in the config (AC-1: the stack is started by the person); `next start` over HTTPS is left to the story that needs it.
- **Answer:** "yes, agree with your recommendation"
- **Decision:** The checks run against the started `pnpm dev` at `APP_ORIGIN` (`https://localhost:3000`) with `ignoreHTTPSErrors`; the config has no `webServer` (the person starts the stack); `next start` over HTTPS is left to the story that needs it.

### Q5 [verification] — Showing the failing run of AC-3

- **Status:** answered
- **Question:** How is AC-3's failing run shown once, given no application code may change?
- **Why it matters:** AC-3 asks for one red run with the failing line recorded.
- **Recommended:** a one-off local run with a wide element injected into the page by the check (or a temporary local edit), not committed; the failing assertion line and exit code recorded in `implementation.md`.
- **Answer:** "yes, agree with the injected wide element"
- **Decision:** The failing run is a one-off local run in which the check injects a wide element into the Dashboard; the injection is not committed, and the failing assertion line and exit code are recorded in `implementation.md`.

### Q6 [environments] — Test users left in the local database

- **Status:** answered
- **Question:** Test users accumulate in the local dev database and `apps/web` cannot delete them (root §3 rule 4). Accept?
- **Why it matters:** each run adds one user per test (3 browsers × 2 locales).
- **Recommended:** accept; `pnpm db:reset` (human) clears them; the README line says so.
- **Answer:** "yes, accept, db:reset clears them"
- **Decision:** Test users stay in the local dev database; `pnpm db:reset`, run by a person, clears them, and the `README.md` section for `test:browser` says so. No clean-up code or endpoint.

## Decisions

- C1 (Q1): each user gets a random password and a unique `…@example.test` email, held in memory and never printed; no `storageState` file; the helper signs the user up in the test's own browser context; trace, video and screenshots are off, on failure too.
- C2 (Q2): `test-results/` and `playwright-report/` are added to `apps/web/.gitignore`, which joins the story's Area.
- C3 (Q3): the sample check opens the Dashboard (`/en/dashboard`, `/uk/dashboard`) of the freshly signed-up, unverified user.
- C4 (Q4): base URL `APP_ORIGIN` (`https://localhost:3000`, the started `pnpm dev`), `ignoreHTTPSErrors`, no `webServer` in the config.
- C5 (Q5): AC-3's failing run is a one-off local run with a wide element injected by the check, not committed; the failing line and exit code go to `implementation.md`.
- C6 (Q6): test users accumulate in the local database; `pnpm db:reset` clears them; the README says so.

## Assumptions

- None.

## Out of scope

- Running the checks against `next start` (a production build over HTTPS): left to the story that needs it (Q4).
- Traces, videos, screenshots or a saved session for debugging a failed check (Q1).
- Deleting test users, by code or by an endpoint (Q6).
- A `webServer` that starts the stack from the Playwright config (Q4).

## Needs an ADR

- None.

## Spec checklist

- Files: the dev dependency and the `test:browser` script in `apps/web/package.json` (exact pin, version from the lockfile), the Playwright config (three projects; `testMatch` `e2e/*.browser-spec.ts`; base URL from `APP_ORIGIN`; `ignoreHTTPSErrors`; trace, video, screenshot off; no `webServer`), `apps/web/e2e/` (helper, sample check), `apps/web/.gitignore`, `README.md`.
- Environments: local only; what must be started (database, api, `pnpm dev` over HTTPS) and what a run against a stopped stack shows.
- The helper: the sign-up path through the register page (fields by label, locale prefix), how the email and password are generated, and how none of them reaches the output, a report or a file (AC-2, NFR-004).
- The sample check: Dashboard at 320 px in `en` and `uk`, the `scrollWidth <= clientWidth` assertion, in three browsers; the one-off failing run and where it is recorded (AC-3).
- Verification that `pnpm test`, `test:int` and CI do not run the browser specs, and that `lint`, `typecheck` and `format:check` pass with `e2e/` and the config (AC-1).
- README: `test:browser`, the one-time browser install, the services it needs, the accumulating test users and `pnpm db:reset` (AC-4).
- Rollback: removing the dependency, the script, the config, `e2e/`, the two ignore lines and the README section.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given a browser check that needs a signed-in user, then one shared helper signs up a user created for that test through the registration page a person uses, in the test's own browser context, with a random password and a unique `…@example.test` email; no password, token or session identifier is committed, logged or written to a file (no `storageState`; trace, video and screenshots are off).
- AC-3: "on one signed-in page the spec names" changed to "on the Dashboard of that user"; "(shown once, with the failing line recorded)" changed to "(shown once by a local run with a wide element injected by the check, not committed, with the failing line recorded)".
- AC-4: after "the local services it needs" added "and that test users stay in the local database until `pnpm db:reset`".
- Notes → Area: `apps/web/.gitignore` (`test-results/`, `playwright-report/`) added to the listed files.
- Notes → Sign-in path: "SPECIFICATION names the path" changed to "the path is the registration page, which signs the user in at once (no email verification, no Mailpit)"; the test-only-endpoint condition stays.
- Notes added: the checks run against the started `pnpm dev` at `APP_ORIGIN` with `ignoreHTTPSErrors`; the config starts no server; `next start` is out of scope.
