---
artifact_type: context
story: US-00-38-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T21:51:32Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: f50d890b4edd }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
---

# US-00-38-ops — Context

## Story in one line

Add Playwright (Chromium, Firefox, WebKit) to `apps/web` as the local-only `test:browser` command,
with one shared sign-in helper that creates a user through the real sign-up / sign-in and one
sample check (no horizontal scroll at 320 px, `en` and `uk`, on one signed-in page): the
foundation of ADR-021 (D65, D-06-39). No application code changes.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — requirement and Browsers

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-005 — How it is verified (D65)

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.
> - **Requirement (cont., D66):** The logs of the BFF use the same structured format and the same never-logged list as those of the api (ADR-007).

#### D65

> - **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 1, 2

> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).
> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.

#### Decision 3, 4

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.
> 4. Delivered by one foundation story (`US-00-<nn>-ops`: the dependency, the config, the seeded
>    sign-in helper, the `REVIEW` check line in `stage-map.yaml`, the topic in
>    `apps/web/docs/patterns/12-tests.md`), proposed by the next `BACKLOG_SYNC`. Until it is `DONE`
>    the manual checks stay as they are.

#### Answers of the owner (D65)

> - **Browsers:** a WebKit pass replaces the manual check of each story.
>   `docs/runbooks/keyboard-verification.md` stays for real Safari, run once per epic, before the
>   epic is accepted.
> - **Where it runs:** locally only, not in CI.
> - **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
>   stories started after it write browser checks; delivered pages are not backfilled.

### docs/adr/ADR-001-web-testing.md

#### Decision 3

> 3. **Playwright** for a few end-to-end journeys (sign in, add a Contribution, finalize a week).
>    Added by the first story that delivers such a journey, not before.
>    _Noted 2026-12-21 (owner, BRD D65):_ ADR-021 (Accepted) brings Playwright forward: its
>    foundation story adds the tool for real-browser checks of single pages, before the first
>    end-to-end journey.

### docs/stories/epic-06/decisions.md

#### D-06-39

> - **Decision:** The foundation story ADR-021 Decision 4 asks the next `BACKLOG_SYNC` to propose
>   is sliced in EPIC-06, not EPIC-07: US-00-38-ops (Playwright in Chromium, Firefox and WebKit,
>   `test:browser`, the sign-in helper, one sample check; D65). It comes before US-00-37-web, which
>   names it in `depends_on` and may state its offline checks as browser checks (Decision 3).

## Existing code

| What                                                                                                                                                                 | Where                                                                                          | Use                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `test` (Vitest, jsdom), include `src/**/*.spec.{ts,tsx}`, `next.config.spec.ts`                                                                                      | `apps/web/vitest.config.ts`                                                                    | does not match `e2e/*.browser-spec.ts`: `pnpm test` stays as is (AC-1)                                                                 |
| `test:int`, include `src/**/*.int-spec.ts`                                                                                                                           | `apps/web/vitest.config.integration.ts`                                                        | likewise not matched (AC-1); model for "needs the local stack" wording                                                                 |
| CI steps: install, prisma generate, `format:check`, `lint`, `typecheck`, `test`, `test:scripts`, `build`                                                             | `.github/workflows/ci.yml`                                                                     | no browser step is added (AC-1, D65); CI still lints, typechecks and format-checks `e2e/` and the config                               |
| `tsconfig.json` include `**/*.ts`; `types` has `vitest/globals`                                                                                                      | `apps/web/tsconfig.json`                                                                       | the Playwright config and `e2e/` are typechecked by `pnpm typecheck`                                                                   |
| ESLint: `eslint-config-next` core-web-vitals + typescript, whole package                                                                                             | `apps/web/eslint.config.mjs`                                                                   | `e2e/` is linted; a Playwright fixture's `use(...)` may trip `react-hooks` rules: check `pnpm --filter @archipelago/web lint` warnings |
| `format` / `format:check` cover `apps/**/*.{ts,tsx,mjs,json}`                                                                                                        | root `package.json`                                                                            | new files are Prettier-formatted                                                                                                       |
| Register page → `POST /api/auth/register` → `establishSession` → `204`; the form then opens `/<locale>/welcome`                                                      | `app/api/auth/register/route.ts`, `features/auth/hooks/use-register-form.ts`                   | the helper's path: a fresh signed-in user without email verification or Mailpit                                                        |
| Register form fields `fullName`, `email`, `password`, `passwordConfirmation`, `acceptTerms`                                                                          | `features/auth/constants.ts` (`REGISTER_FIELDS`)                                               | what the helper fills (by label, not by these names)                                                                                   |
| Sign in page → `POST /api/auth/sign-in`                                                                                                                              | `app/api/auth/sign-in/route.ts`                                                                | the alternative path if the spec signs in after registering                                                                            |
| `withSameOrigin`: a mutating BFF handler refuses a request whose `Origin` is not `APP_ORIGIN` (`403 origin_not_allowed`)                                             | `lib/auth/same-origin.ts`                                                                      | a helper that posts to the BFF directly (not through the page) must send `Origin`                                                      |
| Dashboard renders for a signed-in unverified user with `UnverifiedBannerGate`                                                                                        | `app/[locale]/(protected)/dashboard/page.tsx`                                                  | candidate page of the sample check (Q3)                                                                                                |
| Locale is the URL prefix `/en/…`, `/uk/…`                                                                                                                            | web pattern 10                                                                                 | the sample check opens both prefixes                                                                                                   |
| Web dev server: `next dev --experimental-https`, `https://localhost:3000`; `__Host-` + `Secure` session cookies; Safari drops `Secure` cookies on `http://localhost` | `apps/web/package.json`, `README.md` → Getting started, `apps/web/.env.example` (`APP_ORIGIN`) | base URL and the TLS question (Q4)                                                                                                     |
| Registration throttle counts duplicate-email answers per client only; sign-in throttle counts failures                                                               | `apps/api/.env.example` (`REGISTRATION_*`, `SIGN_IN_*`)                                        | a unique email per user never trips it                                                                                                 |
| No Playwright dependency, no `e2e/` folder, no `test:browser` script                                                                                                 | `apps/web/package.json`                                                                        | added by this story; version from the lockfile it writes, exact pin like the other dev dependencies                                    |
| `.gitignore` ignores `.env*`, `certificates`, `/coverage` — not `test-results/` or `playwright-report/`                                                              | `apps/web/.gitignore`                                                                          | see Q2                                                                                                                                 |

## Answered by the repository

| #   | Question                                                                                                | Answer                                                                                                                                                      | Source                                      |
| --- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| R1  | Is a test-only endpoint or a seed needed to get a signed-in user?                                       | No: registration through the page establishes the session at once; no email verification is needed to open a protected page. The story stays `risk: normal` | register route, dashboard page, story Notes |
| R2  | Does `pnpm test` / `test:int` / CI pick up `*.browser-spec.ts`?                                         | No, by their include globs and the CI step list; nothing there changes                                                                                      | vitest configs, `ci.yml`, AC-1              |
| R3  | Is `test:browser` a Turborepo task?                                                                     | No: it runs with `pnpm --filter @archipelago/web test:browser` as `test:int` does; `turbo.json` is unchanged                                                | ADR-021 Decision 1, `turbo.json`            |
| R4  | Which browsers?                                                                                         | Playwright projects Chromium, Firefox, WebKit, all three in every run                                                                                       | ADR-021 Decision 1, D65                     |
| R5  | Is the `REVIEW` line in `stage-map.yaml`, the `12-tests.md` topic or the AGENTS.md §6 row written here? | No: `docs/workflow/` is the owner's or the harness's; the topic and the row are promoted at `HUMAN_ACCEPTANCE`                                              | story Notes, root AGENTS.md §8              |
| R6  | Are browser binaries committed?                                                                         | No: a one-time `playwright install` named in `README.md`                                                                                                    | AC-4                                        |
| R7  | Backfill checks for delivered pages?                                                                    | No: the tool and one sample check only                                                                                                                      | D65, ADR-021 Answers                        |
| R8  | Does the helper write to `app` or `bff` tables?                                                         | Never (root §3 rule 4); it uses the UI and the BFF only                                                                                                     | story Notes                                 |

## Questions for the human

### Q1 [secrets] — blocking

- **Question:** Where may the helper's secrets live? A saved `storageState` file holds the session cookie; a Playwright trace or HTML report records request bodies (the password) and cookies.
- **Why it matters:** AC-2 ("no password, token or session identifier is committed or logged"; NFR-004) is decided by the config and the helper.
- **Recommended:** a random password and a unique `…@example.test` email per user, created in memory and never printed; no `storageState` file on disk — the helper signs a user up in the test's own browser context (a fixture), so nothing holds a session after the run; trace, video and screenshots off by default (`retain-on-failure` would capture the sign-up); the report directories git-ignored (Q2).

### Q2 [scope] — blocking

- **Question:** May the story add `test-results/` and `playwright-report/` (Playwright's output folders) to `apps/web/.gitignore`? The Area of the story does not list it.
- **Why it matters:** without it a run leaves untracked output that could be committed; adding it outside the Area would be a stray change.
- **Recommended:** yes, two lines in `apps/web/.gitignore` (root tooling configuration, ops scope).

### Q3 [verification]

- **Question:** Which signed-in page does the sample check open?
- **Why it matters:** AC-3 says "one signed-in page the spec names".
- **Recommended:** the Dashboard (`/en/dashboard`, `/uk/dashboard`) of the fresh user: NFR-006 names it, it is protected and needs no data.

### Q4 [environments]

- **Question:** Against which server and origin do the checks run, and how is TLS handled?
- **Why it matters:** the session cookies are `__Host-` + `Secure`; WebKit drops them on `http://localhost` (README), so a plain-HTTP `next start` breaks the WebKit sign-in; the mkcert CA is likely not trusted by Playwright's own browsers. US-00-37-web wants to reproduce under `next start` too.
- **Recommended:** the base URL is `APP_ORIGIN` (`https://localhost:3000`, the started `pnpm dev`), with `ignoreHTTPSErrors` for the local certificate; no `webServer` in the config (AC-1: the stack is started by the person); `next start` over HTTPS is left to the story that needs it.

### Q5 [verification]

- **Question:** How is AC-3's failing run shown once, given no application code may change?
- **Why it matters:** AC-3 asks for one red run with the failing line recorded.
- **Recommended:** a one-off local run with a wide element injected into the page by the check (or a temporary local edit), not committed; the failing assertion line and exit code recorded in `implementation.md`.

### Q6 [environments]

- **Question:** Test users accumulate in the local dev database and `apps/web` cannot delete them (root §3 rule 4). Accept?
- **Why it matters:** each run adds one user per test (3 browsers × 2 locales).
- **Recommended:** accept; `pnpm db:reset` (human) clears them; the README line says so.

## Needs an ADR

None. ADR-021 is Accepted (D65).

## Drift

None. D65 supersedes D39's "considered at EPIC-11" explicitly; ADR-001 Decision 3 carries the note.
