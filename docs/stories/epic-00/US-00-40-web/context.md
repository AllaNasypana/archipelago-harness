---
artifact_type: context
story: US-00-40-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-25T14:23:08Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
  - { path: docs/architecture/module-map.md, commit: 93270a2edd5d }
---

# US-00-40-web — Context

## Story in one line

Find why the Playwright helper `signUp(page)` fails now and then, fix it at the cause, and show it
by 20 sign-ups in a row in Chromium, Firefox and WebKit, with nothing masked and no credential
written to a file. No EPIC-08 product rule (WR-, WR-AC-) binds it: it is a test-tool story.

If the fix changes the registration page, `apps/web/docs/patterns/` 09, 09a, 10 and 10a apply too:
open them then.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-002

> - **Rule:** 8–128 characters; ≥1 uppercase, ≥1 lowercase, ≥1 digit, ≥1 special character; Confirm must match exactly. Applies to Registration, Reset, Change Password; not validated for strength at Login. Backend authoritative; frontend must accept/reject identically.

#### FR-001 — success

>   - Given valid Full Name, Email, Password, Confirm and consent, when submitted, then User + Workspace + OWNER Membership exist and the user sees Welcome while Unverified.

#### FR-001 — session failure

>   - Given registration committed but session creation fails, when the user retries, then they are offered Login and no duplicate account is created.

#### FR-049 — a failed action (only if the registration page changes)

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-051 — registration is excluded

>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### NFR-005 — Browsers, How it is verified

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006 (only if the registration page changes)

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### D65

> - **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### REG-03

> **REG-03.** User, personal Workspace, OWNER Membership, and outbox event are committed atomically. Email delivery occurs after commit via the configured email provider (SMTP in MVP; AWS SES optional later, D8). A failed BFF session establishment must not repeat registration; provide a path to Login.

#### REG-04

> **REG-04.** Successful registration establishes an authenticated BFF session and opens Welcome without requiring email verification. The account starts Unverified.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision

> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).
> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.
> 4. Delivered by one foundation story (`US-00-<nn>-ops`: the dependency, the config, the seeded
>    sign-in helper _(noted: delivered as `signUp(page)`, a fresh user per test through the register
>    page, no seed — US-00-38-ops, web-patterns §12)_, the `REVIEW` check line in `stage-map.yaml`, the topic in
>    `apps/web/docs/patterns/12-tests.md`), proposed by the next `BACKLOG_SYNC`. Until it is `DONE`
>    the manual checks stay as they are.

#### Answers of the owner — where it runs, scope

> - **Where it runs:** locally only, not in CI.
> - **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
>   stories started after it write browser checks; delivered pages are not backfilled.

### docs/stories/epic-07/decisions.md

#### D-07-11, item 1

>   1. **EPIC-08, before its first web story:** the browser helper `signUp` (`apps/web/e2e/sign-up.ts`)
>      failed now and then in three story reviews, cause not established: a small maintenance story
>      (F5).

### docs/stories/epic-07/epic-review.md

#### F5

> | F5  | non-blocking | Checks    | `apps/web/e2e/sign-up.ts`                                                                                                                                          | The browser helper `signUp` failed now and then in the reviews of US-07-01-web (WebKit), US-07-05-web and US-07-08-web (Chromium). The cause is not established. CI does not run these checks, but any web `REVIEW` can hit it                                                                                                                                                                                                                                                                                                                      | Owner: a small maintenance story, best before the first EPIC-08 web story                                                                         |

### docs/stories/epic-08/decisions.md

#### D-08-01, items 3, 4

>   3. `risk: high` for every api story that spans more than one backend module or writes under the week
>      lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>      outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>      `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.
>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04 — app tables

> `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

#### D-08-06, item 7

>   7. D-07-11: item 1 US-00-40-web; items 2 and 3 US-08-13-web and D-08-03.

### docs/stories/epic-00/US-00-38-ops/story.md

#### US-00-38-ops AC-2

> - **AC-2** Given a browser check that needs a signed-in user, then one shared helper signs up a
>   user created for that test through the registration page a person uses, in the test's own
>   browser context, with a random password and a unique `…@example.test` email; no password, token
>   or session identifier is committed, logged or written to a file (no `storageState`; trace, video
>   and screenshots are off). _(ADR-021 Decision 4 "the seeded sign-in helper";
>   AGENTS.md §3 rule 3, §7; NFR-004)_

### docs/stories/epic-00/US-00-38-ops/spec.md

#### spec AC-3

> - **AC-3** Given any run, passing or failing, then no password, token or session identifier is
>   committed, printed or written to a file: the config sets trace, video and screenshot to `off`
>   (on failure too) and the `list` reporter only; no `storageState` is saved or read; the submit
>   is sent only after hydration (Steps → Helper), so the password never reaches a URL; after a run
>   the working tree has no new path outside the two git-ignored output folders, and no file under
>   them contains the password suffix `Aa1!` or the cookie name `__Host-session`
>   (`SESSION_COOKIE`, `lib/auth/constants.ts`). _(NFR-004; AGENTS.md §3 rule 3, §7; C1, C2)_

#### spec — retries

> | `retries`                            | `0` (a flaky check is a defect, not retried)                                                                                   |

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `signUp(page)`, `SIGN_UP_FULL_NAME` | `apps/web/e2e/sign-up.ts` | the file to repair. Password guarded by `toPass` (five "met" rules prove hydration), then confirm, name, email, `getByRole('checkbox').check()`, submit click, `waitForURL('**/en/welcome')` |
| Callers of `signUp` | `e2e/`: `add-contribution-link`, `dashboard`, `dashboard-updated`, `no-horizontal-scroll`, `offline-actions` (`*.browser-spec.ts`) | the signature and the end on `/en/welcome` stay. `no-horizontal-scroll` signs up at 320 × 640 |
| Playwright config | `apps/web/playwright.config.ts` | `retries: 0`, `list`, trace / video / screenshot `off`; sets no `workers` and no `timeout`, so the defaults hold: half of the logical CPUs (18 here, so 9) and 30 s per test. Playwright 1.66.1 |
| Register form | `features/auth/components/register-form/` (`index.tsx`, `terms-consent.tsx`), `features/auth/hooks/use-register-form.ts` | the consent is a native 16 px `<input type="checkbox">` with a sibling `<label>` that holds two links |
| Request path | `requests/post-register.ts` → `app/api/auth/register/route.ts` → `lib/api/register.ts` → api `POST /api/v1/auth/register` → `establishSession` | `API_TIMEOUT_MS` = 5 s (`lib/api/config.ts`); a timeout or a network error becomes `unexpected` |
| Registration throttle | `apps/api/src/modules/identity/application/attempt-throttle.ts`, `domain/attempt-counter.ts` | see R4 |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is it one failure? | The records show **two signatures**; one fix may not cover both (R2, R3) | below |
| R2 | WebKit | `check()` on the Terms checkbox times out, `<html> intercepts pointer events`. Seen with `--workers=1`, so load alone does not explain it; also with parallel workers. Focus + Space instead of the click passed once. It later went away with no change to the helper | US-07-01-web `tests.md`, `review.md`; US-07-07-web `tests.md` |
| R2a | WebKit under load | Tests timed out "mostly in sign-up" in a full run; with `--workers=2` 43 of 43 passed | US-07-06-web `tests.md` |
| R3 | Chromium | 30 s timeout waiting for `/en/welcome`, form still open, focus in Full name (US-07-05-web: 1 of 141 tests). US-07-08-web: 2 of its 5 full runs. EPIC-06 review: 1 of 18, browser not stated there | US-07-05-web, US-07-08-web `review.md`; EPIC-06 `epic-review.md` |
| R3a | What does focus in Full name mean? | `use-register-form.ts` calls `setFocus('fullName')` for `rate_limited` and `unexpected`, with a toast; an error on the Full name field itself also ends there. So a refused submit is likelier than a slow navigation. **Not proven.** Whether `POST /api/auth/register` was sent, and its status and `code`, tells the cases apart | code |
| R4 | Can the throttle refuse a sign-up with a new email? | In principle. Each registration first reserves a failure for the client and releases it on success; local browsers probably share one client key. With the `.env.example` values 10 are free and the 11th open one sets a 30 s wait; duplicate-email answers of the last 15 min count too. `release` keeps `waitUntil` when another attempt wrote in between. 9 workers alone stay under 10. The local `.env` was not read | `attempt-counter.ts`, `apps/api/.env.example` |
| R5 | Other lead for `unexpected` | the 5 s limit of the BFF call, with Argon2 hashing, `next dev` compiling and 9 browsers on one machine. **Not measured** | `lib/api/config.ts` |
| R6 | **Does a failing sign-up keep the password out of files?** | **No, by the installed code.** On a failed test Playwright writes `test-results/<test>/error-context.md` with an ARIA snapshot of the page, although trace and screenshots are off. The snapshot holds the value of every text input, `type=password` included. The error text is written there and printed too, and the call log of a failed `fill` holds `fill("<value>")`. US-00-38-ops found no match only because its forced failure came after sign-up. The folder is git-ignored and the password is random and local, but story AC-3 and US-00-38-ops spec AC-3 forbid it | `playwright/lib/index.js` (`_takePageSnapshot`, `didFinishTest`), `playwright-core/lib/coreBundle.js` (`_fill`, ARIA tree); US-00-38-ops `implementation.md` V7, V8 |
| R7 | Is there a switch for R6? | `_takePageSnapshot` returns early when the environment variable `PLAYWRIGHT_NO_COPY_PROMPT` is set; it is not in the typed config. It does not remove the `fill("…")` line. Prove any choice with a failure forced **inside** `signUp` | same |
| R8 | A check that only signs up? | None exists. `--repeat-each=20` is a Playwright option, no config needed | `apps/web/e2e/` |
| R9 | Who runs these checks? | People, and `REVIEW` of every web story; not CI | `stage-map.yaml`, D65 |
| R10 | Is the `1_000` in the `toPass` block a fixed wait? | No, the limit of a polling assertion. A fixed wait is `waitForTimeout` | code |
| R11 | Do the users pile up? | Yes, 60 per proof run; they stay until `pnpm db:reset` | `README.md` → Browser checks |

**For the runs that look for the cause:** record the status and the `code` of the register answer,
never the request body, a cookie or the page's field values. Until R6 is settled a failing run
writes the password: grep `test-results/` for `Aa1!` and `__Host-session`, and remove the folder.

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** AC-2 says "20 times in a row in each" browser. One after another (`--workers=1`), or
  with the default workers, as `test:browser` runs?
- **Why it matters:** the Chromium failures were seen in full parallel runs and one WebKit failure
  with one worker, so either way alone can pass and miss a cause.
- **Recommended:** both: 20 per browser with the default workers in one command (the binding proof),
  and 20 in WebKit with `--workers=1`.

### Q2 [acceptance] — blocking

- **Question:** AC-3 forbids retries and fixed waits. May the fix lower `workers`, raise the test
  timeout, submit the form again, use `force`, or tick the box with focus + Space?
- **Why it matters:** each can turn the runs green while the cause stays.
- **Recommended:** never a second submit or `force`. A lower `workers`, a longer timeout or the
  keyboard only when the recorded cause is the load or the pointer itself, with the numbers in
  `implementation.md`. A refused submit fails at once and names the answer's `code`.

### Q3 [scope] — blocking

- **Question:** The story covers causes in `e2e/` and in the page of `auth`. What if the cause is in the
  api (throttle, slow hashing), `lib/api` (the 5 s limit) or the dev server?
- **Why it matters:** R4 and R5 point there; the story is `web`, `risk: normal`.
- **Recommended:** a defect in the api, `lib/api` or session code: `BLOCKED`, and a story by a backlog
  amend. Only load of the local machine: solved here in the Playwright config, by Q2.

### Q4 [scope] — blocking

- **Question:** Does this story also close R6, the password in `error-context.md` and in the printed
  `fill("…")` line?
- **Why it matters:** AC-3 already says no password is stored in a file, and today's helper does not
  meet that when it fails. It adds a check: a failure forced inside `signUp`.
- **Recommended:** yes. It is the same file and an AC of this story.

### Q5 [acceptance]

- **Question:** When does the search stop if the failure does not come back, and what is delivered then?
- **Why it matters:** AC-1 allows "the runs are recorded", but AC-2 can then pass with nothing fixed,
  and `TEST_FIRST` needs a red run that an intermittent failure may not give.
- **Recommended:** stop after 5 full `test:browser` runs and 100 sign-ups per browser. Then deliver
  the recorded runs, the R6 fix (its forced failure is the red run) and a helper that names the
  refusal, so the next failure explains itself.

### Q6 [scope]

- **Question:** Is the sign-up-only check kept in `e2e/`?
- **Why it matters:** `REVIEW` of every web story runs all of `e2e/`.
- **Recommended:** keep one short test; give the 20 repeats on the command line only.

## Needs an ADR

None.

## Drift

- US-00-38-ops spec AC-3 (no password in a file, "on failure too") against the installed Playwright:
  R6, Q4.
- D-07-11 and F5 speak of three story reviews; the EPIC-06 epic review and the `tests.md` of
  US-07-06-web and US-07-07-web record the same kind of failure.

## Mockups (web)

None: no screen is added or redesigned.
