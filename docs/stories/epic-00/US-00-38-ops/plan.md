---
artifact_type: implementation_plan
story: US-00-38-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T22:04:56Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec-review.md, version: 2 }
---

# US-00-38-ops — Plan

## Approach

Add `@playwright/test` to `apps/web` as an exact-pinned dev dependency with one script,
`test:browser`. A config file defines the three projects, reads `APP_ORIGIN` from `apps/web/.env` and
turns every artifact (trace, video, screenshot, HTML report) off. One plain helper `signUp(page)`
registers a fresh user through the register page; one spec uses it to measure horizontal scroll of
the Dashboard at 320 px in `en` and `uk`. Nothing under `src/`, CI or `turbo.json` changes, so
`pnpm test`, `test:int` and CI cannot pick the specs up (`vitest.config*.ts` include only
`src/**`). This is the least that meets spec AC-1..AC-6 (D65: tool and one sample check).

## Changes

Order: dependency → config → helper → spec → ignore → README. The helper and the spec are the
checks (TEST_FIRST writes them, run red because the package, config and script do not exist yet);
IMPLEMENTATION adds the rest and makes them green.

| #   | File (create / modify)                                    | What and why                                                                                                                                                                                                                           | AC                |
| --- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | `apps/web/package.json`, `pnpm-lock.yaml` (modify)        | `pnpm --filter @archipelago/web add -D --save-exact @playwright/test` (no `^`; version must satisfy next's peer `^1.51.1`); script `"test:browser": "playwright test"`. Lockfile written by pnpm, never by hand                    | AC-1              |
| 2   | `apps/web/playwright.config.ts` (create)                  | `export default defineConfig({...})` exactly per spec Steps → Config: dotenv `config({ quiet: true })`, `baseURL` from `APP_ORIGIN` (throws `APP_ORIGIN is not set (apps/web/.env)`), `ignoreHTTPSErrors`, trace/video/screenshot `'off'`, `reporter: 'list'`, `testDir './e2e'`, `testMatch '*.browser-spec.ts'`, three projects, `retries: 0`, no `webServer` | AC-1, AC-3        |
| 3   | `apps/web/e2e/sign-up.ts` (create)                        | `export async function signUp(page: Page): Promise<void>`; six steps of spec Steps → Helper (labels from `en.json` `auth.register`, exact matches; hydration guard = five `ruleMet` inside the `checklistLabel` list via `expect(...).toPass()`; random email/password; `waitForURL('**/en/welcome')`). Plain function, not a fixture | AC-2, AC-3        |
| 4   | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` (create) | `test.use({ viewport: 320x640 })`; one test per locale `en`, `uk`; `signUp` → `/<locale>/dashboard` → wait for banner region named `auth.unverifiedBanner.title` (locale JSON) → `scrollWidth <= clientWidth` via `page.evaluate`                  | AC-4, AC-5        |
| 5   | `apps/web/.gitignore` (modify)                            | add `/test-results/` and `/playwright-report/` under `# testing` (anchored like `/coverage`)                                                                                                                                         | AC-3              |
| 6   | `README.md` (modify)                                      | Scripts table row for `pnpm --filter @archipelago/web test:browser`; subsection "Browser checks": the command, one-time `pnpm --filter @archipelago/web exec playwright install` (chromium firefox webkit), services needed (`pnpm db:up`, `pnpm dev`, `apps/web/.env`), test users stay until `pnpm db:reset` | AC-6              |

Not changed (spec Scope, verified): `ci.yml`, `turbo.json`, vitest configs, `tsconfig.json` (include
`**/*.ts` covers `e2e/` and the config), `eslint.config.mjs`, everything under `apps/*/src`.

## Impact

- `tsconfig.json` lists `types: ["node", "vitest/globals", ...]`: the new files import `expect`/`test`
  from `@playwright/test` explicitly, so the Vitest globals do not collide; `typecheck` is the proof (V5).
- `next lint`/ESLint now lints `e2e/` and the config: no warning allowed on added lines; `format:check`
  covers them too. If `pattern-check` flags a comment past 100 columns, keep comments short.
- `pnpm test` (`src/**/*.spec.*`) never matches `*.browser-spec.ts` under `e2e/`: V3 confirms.
- Load: one run creates 6 users in the local database (2 tests × 3 projects); each starts its own
  context; no shared state, so parallel workers are safe. Playwright's default worker count is
  kept (no option without a need).
- Failure artifacts: Playwright may write `test-results/` entries even with trace/video/screenshot off
  (spec Open points); V7 after V8 decides. If a file holds `Aa1!` or `__Host-session` and the
  installed version has an option to disable it, set it in the config (#2); otherwise `BLOCKED`.
- The Dashboard banner wait needs the user unverified (fresh user): nothing in this story verifies
  e-mail, so the region stays present.
- Existing tests: none change; none need new setup.

## Patterns

| §                      | Topic                          | How the plan follows it                                                                                                                         |
| ---------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| infra/AGENTS.md        | ops rules (no CI/IAM/secrets)  | no workflow, secret, migration or production file in Changes: #1–#6                                                                              |
| web AGENTS / 12-tests  | web tests topic (Vitest/RTL)   | Vitest topic does not cover the browser tool; spec C4/R5 defer promotion to HUMAN_ACCEPTANCE. Specs live outside `src/` so Vitest globs ignore them: #3, #4 |
| web AGENTS / 10-localization | en/uk keys, no copied text | texts read from `en.json` / `uk.json` (imported JSON), never copied: #3, #4                                                                      |
| web AGENTS / 11-bff-session | session in HttpOnly cookie  | session created by the real register flow; no `storageState`, no cookie read or printed: #2, #3, #4                                               |
| AGENTS §5.2 Simplicity | no speculative layers          | one helper (second real use is each later check), no fixture, no `webServer`, no HTML reporter: #2, #3                                          |

## Migration

None (no Prisma change, no `app`/`bff` write; users come through the api's registration).

## Decisions

- **Tool:** Playwright (`@playwright/test`), fixed by ADR-021 Decision 1 (Accepted); exact pin per
  AGENTS §2 "pinned repository files".
- **Run mode:** by hand against the already running stack, no `webServer` (spec C4: the dev server is
  HTTPS via mkcert; `ignoreHTTPSErrors` limited to the local `APP_ORIGIN`).
- **Sign-in:** register through the UI, not a test endpoint or seed (spec Out of scope).
- **Config load:** `dotenv` already a dev dependency (used by `vitest.config.integration.ts`); no new
  library besides Playwright. No Next.js API is used, so no Next guide citation applies.

## AC → test matrix

Ops checks (commands V1–V9 of spec → Verification; evidence goes to `implementation.md`). The two
e2e files are the executable checks; the rest are commands. No manual-only AC: all six are
automated or command-checked. No row marked deferred.

| AC   | Level           | Test / check                                                                         | Cases                                                                                                                                                                       |
| ---- | --------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | e2e (browser)   | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` via `test:browser` (V1)           | 6 runs pass, exit 0; `playwright test --list` shows 2 tests × chromium/firefox/webkit (V2)                                                                                 |
| AC-1 | command         | V3, V4, V5                                                                           | `test` and `test:int` list no `e2e/` file; `git diff 67e1b35 -- ci.yml turbo.json` empty; `format:check`, web `lint`, `typecheck` exit 0, no warning on new files          |
| AC-2 | e2e (browser)   | `apps/web/e2e/sign-up.ts` exercised by the spec (V1)                                  | ends on `/en/welcome` for each project; email `browser-check-<uuid>@example.test`; password generated per call; hydration guard (count 5 of exact `ruleMet`)              |
| AC-3 | command         | V6, V7, V8 (capture `tee` outside repo, `grep -cE 'Aa1!\|__Host-session'` = 0)        | config reads trace/video/screenshot `off`, reporter `list`; no `storageState` match; `git status --porcelain` after V1 and V8 shows only story files; grep in output folders none |
| AC-4 | e2e (browser)   | `no-horizontal-scroll.browser-spec.ts` (V1)                                           | `en`, `uk`; viewport 320×640; banner region visible before measuring; `scrollWidth <= clientWidth`                                                                       |
| AC-5 | e2e, negative   | same spec with a 1000 px `div` appended to `body` locally, reverted (V8)               | non-zero exit; `toBeLessThanOrEqual` failure line with both numbers recorded; `git diff` clean of the injection                                                           |
| AC-6 | command         | V9: README diff; `git ls-files` filtered for `ms-playwright`                          | command, install line, local services, test-user retention all present; no browser binary tracked                                                                          |

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/web`):

- With the stack up (`pnpm db:up`, `pnpm dev`) and browsers installed: capture
  `set -o pipefail; pnpm --filter @archipelago/web test:browser 2>&1 | tee <file outside repo>`, then
  `grep -cE 'Aa1!|__Host-session' <file>` (expect 0) — V1.
- `pnpm --filter @archipelago/web exec playwright test --list` (V2); `pnpm format:check`;
  `node scripts/pattern-check.mjs --gate`.
- REVIEW cannot start the stack without the owner's environment: if the stack is down, V1/V8 are
  judged from `implementation.md` evidence, not claimed as re-run.
