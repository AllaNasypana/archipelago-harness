---
artifact_type: specification
story: US-00-38-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-21T22:02:28Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-21T22:01:59Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-00-38-ops — Add Playwright browser checks to the web app

## Summary

`apps/web` gets Playwright with Chromium, Firefox and WebKit projects, run only by
`pnpm --filter @archipelago/web test:browser` against the locally started stack. One shared
helper signs a fresh user up through the register page; one sample check proves the Dashboard has
no horizontal scroll at 320 px in `en` and `uk`. No application code changes; CI is untouched.

## Acceptance criteria

- **AC-1** Given the database (`pnpm db:up`), the api and the web dev server (`pnpm dev`,
  `APP_ORIGIN`) started and the browsers installed, when
  `pnpm --filter @archipelago/web test:browser` runs, then every `apps/web/e2e/*.browser-spec.ts`
  runs in the `chromium`, `firefox` and `webkit` projects and the command exits 0; `pnpm test`,
  `test:int` and `.github/workflows/ci.yml` run no browser spec, and `lint`, `typecheck` and
  `format:check` pass with `e2e/` and the config. _(ADR-021 Decision 1, D65, D-06-39, C4)_
- **AC-2** Given a check that needs a signed-in user, then it calls the one helper `signUp(page)`,
  which registers a new user through `/en/register` in the test's own browser context, with the
  email `browser-check-<uuid>@example.test` and a password generated at run time, and resolves
  once the browser is on `/en/welcome` (session established, US-01 register flow). _(ADR-021
  Decision 4, C1)_
- **AC-3** Given any run, passing or failing, then no password, token or session identifier is
  committed, printed or written to a file: the config sets trace, video and screenshot to `off`
  (on failure too) and the `list` reporter only; no `storageState` is saved or read; the submit
  is sent only after hydration (Steps → Helper), so the password never reaches a URL; after a run
  the working tree has no new path outside the two git-ignored output folders, and no file under
  them contains the password suffix `Aa1!` or the cookie name `__Host-session`
  (`SESSION_COOKIE`, `lib/auth/constants.ts`). _(NFR-004; AGENTS.md §3 rule 3, §7; C1, C2)_
- **AC-4** Given the sample check, then for each locale `en` and `uk` it signs a user up, opens
  `/<locale>/dashboard` at a 320 × 640 viewport, waits for the Unverified banner region (proof
  that the session was accepted, C3) and passes when
  `document.documentElement.scrollWidth <= clientWidth`, in all three projects (6 passing runs).
  _(ADR-021 Decision 2, NFR-006, D65 "one sample check", C3)_
- **AC-5** Given the same check with a wide element injected into the Dashboard by the check
  (one-off local edit, not committed), then the run fails at the scroll assertion with a non-zero
  exit; the failing assertion line and the exit code are recorded in `implementation.md`.
  _(story AC-3, C5)_
- **AC-6** Given a person sets up the repository, then `README.md` names `test:browser`, the
  one-time browser install, the local services it needs, and that test users stay in the local
  database until `pnpm db:reset`; no browser binary is committed. _(ADR-021 Decision 1, C6)_

Story AC → spec AC: story AC-1 → AC-1; story AC-2 → AC-2, AC-3; story AC-3 → AC-4, AC-5;
story AC-4 → AC-6.

## Out of scope

| Item                                                                                                                         | Reason                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The `REVIEW` check line in `docs/workflow/stage-map.yaml` (ADR-021 Decision 4)                                               | `docs/workflow/` is written by the owner or the harness (story Notes, R5); until then `REVIEW` of web stories does not run `test:browser`                                               |
| The `12-tests.md` topic and the AGENTS.md §6 `test:browser` row                                                              | promoted at this story's `HUMAN_ACCEPTANCE` (AGENTS.md §8, R5)                                                                                                                          |
| NFR-005 keyboard-path checks, ADR-021 Decision 2 rows for other pages, Decision 3 (TEST_FIRST / IMPLEMENTATION / REVIEW use) | D65: the tool and one sample check; stories started after this one write them; delivered pages are not backfilled (R7). This story delivers the three projects NFR-005 "Browsers" needs |
| ADR-001 Decision 3 end-to-end journeys                                                                                       | added by the first story that delivers such a journey                                                                                                                                   |
| CI run of browser checks                                                                                                     | D65 "locally only, not in CI"                                                                                                                                                           |
| `next start` over HTTPS, a `webServer` in the config                                                                         | C4                                                                                                                                                                                      |
| Traces, videos, screenshots, a saved session for debugging                                                                   | C1                                                                                                                                                                                      |
| Deleting test users (code or endpoint), writes to `app` / `bff` tables                                                       | C6; AGENTS.md §3 rule 4 (R8)                                                                                                                                                            |
| A test-only sign-in endpoint or seed                                                                                         | not needed: registration establishes the session at once (R1, `app/api/auth/register/route.ts`)                                                                                         |

## Design — ops

### Scope

| File                                                      | Change                                                                                                                                                                                                             | Environment                                      |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `apps/web/package.json`                                   | dev dependency `@playwright/test`, exact pin (no `^`), version as written to `pnpm-lock.yaml` by `pnpm --filter @archipelago/web add -D --save-exact @playwright/test`; script `"test:browser": "playwright test"` | local                                            |
| `pnpm-lock.yaml`                                          | updated by that install                                                                                                                                                                                            | local, CI (`--frozen-lockfile`)                  |
| `apps/web/playwright.config.ts` (new)                     | see Configuration                                                                                                                                                                                                  | local; linted, typechecked, format-checked in CI |
| `apps/web/e2e/sign-up.ts` (new)                           | the helper `signUp(page: Page): Promise<void>`                                                                                                                                                                     | local                                            |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` (new) | the sample check                                                                                                                                                                                                   | local                                            |
| `apps/web/.gitignore`                                     | `test-results/`, `playwright-report/` under `# testing` (C2)                                                                                                                                                       | all                                              |
| `README.md`                                               | Scripts table row and a "Browser checks" subsection (AC-6)                                                                                                                                                         | docs                                             |

Unchanged (verified): `.github/workflows/ci.yml`, `turbo.json` (R3), `apps/web/vitest.config.ts`
(include `src/**/*.spec.{ts,tsx}`, `next.config.spec.ts`), `apps/web/vitest.config.integration.ts`
(include `src/**/*.int-spec.ts`), `apps/web/tsconfig.json` (include `**/*.ts` already covers
`e2e/` and the config), `apps/web/eslint.config.mjs` (lints the whole package), every file under
`apps/*/src`, `packages/*/src`, Prisma schemas and migrations.

### Steps

**Config** `apps/web/playwright.config.ts` (`defineConfig` from `@playwright/test`):

| Key                                  | Value                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| env                                  | `config({ quiet: true })` from `dotenv` (already a dev dependency, as in `vitest.config.integration.ts`) loads `apps/web/.env` |
| `use.baseURL`                        | `process.env.APP_ORIGIN`; when unset the config throws `APP_ORIGIN is not set (apps/web/.env)`                                 |
| `use.ignoreHTTPSErrors`              | `true` (mkcert CA not trusted by Playwright's browsers, C4)                                                                    |
| `use.trace` / `video` / `screenshot` | `'off'` each (C1)                                                                                                              |
| `reporter`                           | `'list'` (no HTML report written)                                                                                              |
| `testDir` / `testMatch`              | `'./e2e'` / `'*.browser-spec.ts'`                                                                                              |
| `projects`                           | `chromium` (`devices['Desktop Chrome']`), `firefox` (`devices['Desktop Firefox']`), `webkit` (`devices['Desktop Safari']`)     |
| `webServer`                          | absent (C4)                                                                                                                    |
| `retries`                            | `0` (a flaky check is a defect, not retried)                                                                                   |

**Helper** `e2e/sign-up.ts` → `export async function signUp(page: Page): Promise<void>`:

1. `page.goto('/en/register')`.
2. Labels: texts from `src/features/i18n/messages/en.json` → `auth.register` (imported as JSON,
   `resolveJsonModule`), matched exactly. `Field` (`components/ui/field/index.tsx`) renders the
   required `' *'` in an `aria-hidden` span, so the accessible names are the plain texts; exact
   matching keeps `password` off "Confirm password", the checklist's `aria-label` "Password
   requirements" and the "Show password" button.
3. Wait for hydration, then fill the password: retry with `expect(…).toPass()` — fill
   `password` with `${crypto.randomUUID()}Aa1!` (40 chars, meets BR-002 by construction:
   `passwordChecks`, `features/auth/utils/password-checks.ts`) until the list named
   `checklistLabel` holds five elements whose text is exactly `ruleMet`
   (`getByText(ruleMet, { exact: true })` inside that list, count 5). Each rule item carries an
   sr-only span reading exactly `ruleMet` or `ruleNotMet` ("met" / "not met",
   `password-checklist/index.tsx`); a substring match would already count the server-rendered
   "not met" spans, so the exact match is what proves hydration. The checklist reads `useWatch` in
   `use-register-form.ts`, so it updates only once React owns the form. Before hydration the
   form (`noValidate`, no `action`) would submit as a native GET with the password in the URL.
4. Fill `confirmPassword` with the same value, `fullName` → fixed `Browser Check`, `email` →
   `browser-check-${crypto.randomUUID()}@example.test` (accepted by `EMAIL_PATTERN`, the same
   string in `apps/api/src/modules/identity/domain/email.ts` and `features/auth/constants.ts`).
5. Check the consent checkbox (`getByRole('checkbox')`), click the button named
   `auth.register.submit`.
6. `await page.waitForURL('**/en/welcome')`: `use-register-form.ts` navigates there only on
   `outcome.ok`; `session_not_established` stays on the page, so the wait fails the test.

`signUp` is a plain exported function, not a Playwright fixture.

**Sample check** `e2e/no-horizontal-scroll.browser-spec.ts`:

- `test.use({ viewport: { width: 320, height: 640 } })`.
- One test per `locale` of `['en', 'uk']`, titled "Dashboard has no horizontal scroll at 320 px
  (<locale>)": `signUp(page)` → open `/<locale>/dashboard` → expect the region named
  `auth.unverifiedBanner.title` of that locale to be visible → read `scrollWidth` and
  `clientWidth` of `document.documentElement` with `page.evaluate` →
  `expect(scrollWidth).toBeLessThanOrEqual(clientWidth)` (both numbers appear in a failure).
- The region is the banner `<section aria-labelledby>`
  (`unverified-banner-gate/unverified-banner.tsx`); `UnverifiedBannerGate` renders it only after
  `requireAccount` returns the account, and `isUnverifiedBannerShown`
  (`features/auth/utils/is-unverified-banner-shown.ts`) is true for `emailVerified === false` and
  not dismissed — a fresh user. A rejected session redirects to login and fails the wait.
- Messages from `src/features/i18n/messages/{en,uk}.json`; no copied text.

**Failing run (AC-5)**, local, not committed: before the measure, the check appends to `body` a
`div` 1000 px wide via `page.evaluate`; run `test:browser`; record the failing assertion line
(`expect(received).toBeLessThanOrEqual(expected)` with the two numbers) and the exit code; revert.

**Trigger:** a person or a stage runs `test:browser` by hand. One run creates 6 users (2 tests ×
3 projects).

### Configuration

| Name                       | Where the value lives                                                            | Holder        |
| -------------------------- | -------------------------------------------------------------------------------- | ------------- |
| `APP_ORIGIN`               | `apps/web/.env` (exists; placeholder `https://localhost:3000` in `.env.example`) | the developer |
| test user email / password | generated in memory per test, discarded at the end                               | nobody        |

No new key, no secret. Browser binaries: Playwright's user cache outside the repository
(`playwright install`), never committed.

### Failure

| Failure                | What it shows                                                | Blocks                     | Recovery                       |
| ---------------------- | ------------------------------------------------------------ | -------------------------- | ------------------------------ |
| Browsers not installed | Playwright's "Executable doesn't exist … playwright install" | the run                    | run the install line of README |
| `APP_ORIGIN` unset     | the config error above                                       | the run                    | create `apps/web/.env`         |
| Web server down        | `page.goto` connection refused, exit 1                       | the run                    | `pnpm dev`                     |
| Api or database down   | `waitForURL('**/en/welcome')` times out, exit 1              | the run                    | `pnpm db:up`, `pnpm dev`       |
| Page scrolls at 320 px | `toBeLessThanOrEqual` fails with both widths                 | the story whose page it is | fix in that web story          |

Nothing in CI or production depends on it. Re-running is safe: each run uses new users.
**Rollback:** remove the dev dependency (`pnpm --filter @archipelago/web remove @playwright/test`),
the `test:browser` script, `playwright.config.ts`, `e2e/`, the two `.gitignore` lines and the
README additions; test users already created stay until `pnpm db:reset`.

### Verification

| ID  | AC         | Command or check                                                                                                                           | Expected / evidence in `implementation.md`                                                         |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| V1  | AC-1–AC-4  | stack up, `pnpm --filter @archipelago/web test:browser`, output captured (below)                                                           | `6 passed`, exit 0; the summary line; capture grep count `0`                                       |
| V2  | AC-1       | `pnpm --filter @archipelago/web exec playwright test --list`                                                                               | 2 tests × `[chromium]`, `[firefox]`, `[webkit]`; the count line                                    |
| V3  | AC-1       | `pnpm --filter @archipelago/web test`, `… test:int`                                                                                        | exit 0; no `e2e/` file in either file list                                                         |
| V4  | AC-1       | `git diff 67e1b35 -- .github/workflows/ci.yml turbo.json`                                                                                  | empty                                                                                              |
| V5  | AC-1       | `pnpm format:check`, `pnpm --filter @archipelago/web lint`, `… typecheck`                                                                  | exit 0; no lint warning on the new files                                                           |
| V6  | AC-3       | read `playwright.config.ts`; `grep -rn storageState apps/web/e2e apps/web/playwright.config.ts`                                            | trace/video/screenshot `off`, reporter `list`; grep: no match                                      |
| V7  | AC-3       | after V1 and again after V8: `git status --porcelain`; `grep -rlE 'Aa1!\|__Host-session' apps/web/test-results apps/web/playwright-report` | no path beyond the story's files; grep: no match (list the files Playwright wrote)                 |
| V8  | AC-3, AC-5 | the failing run of Steps, output captured (below)                                                                                          | non-zero exit; the failing assertion line; capture grep count `0`; no injection left in `git diff` |
| V9  | AC-6       | read the README diff; `git ls-files` filtered for `ms-playwright`                                                                          | the four items present; no match                                                                   |

Capture (V1, V8, AC-3): the run's stdout and stderr go `2>&1 | tee` to a file outside the repository, under `set -o pipefail` so the exit code is Playwright's; `grep -cE 'Aa1!|__Host-session'` on it.

### Security

- No CI job, permission, secret, IAM, migration or production change (AGENTS.md §7, §9: no separate
  review needed).
- Credentials: random, in memory, never printed or saved (AC-3); the session cookie lives only in
  the test's browser context, discarded at its end; no `storageState` (AGENTS.md §3 rule 3).
- `@example.test` is a reserved domain: the verification email goes to local Mailpit only.
- `ignoreHTTPSErrors` applies to the local `APP_ORIGIN` only; nothing points at a non-local host.
- The helper writes no table; users are created through the api's own registration (§3 rule 4).

## Feedback addressed

| Finding | Change                                                                                                                                                                                    |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Stray fragment after Helper step 6 removed; the rule it pointed at is stated: `signUp` is a plain function, not a fixture.                                                                |
| F2      | Helper step 3: the guard counts five elements whose text is exactly `ruleMet` inside the `checklistLabel` list; why substring matching would pass on the server-rendered "not met" spans. |
| F3      | V1 and V8 capture stdout/stderr outside the repository and grep it for `Aa1!` and `__Host-session`, expected count `0`; both rows now trace AC-3.                                         |
| F4      | Non-blocking, no change: `retries: 0` and `reporter: 'list'` left for the owner at `HUMAN_SPEC_APPROVAL`.                                                                                 |

## Open points

- `@playwright/test` is not in `pnpm-lock.yaml` yet (only `next`'s optional peer range
  `^1.51.1`); the installed version must satisfy it.
- On failure Playwright may write per-test files (such as an error context with a page snapshot)
  under `test-results/`; V7 after V8 shows what the installed version writes. If a file holds a
  credential and the installed version has an option to turn it off, the config sets it; if not,
  `BLOCKED` with the finding.
