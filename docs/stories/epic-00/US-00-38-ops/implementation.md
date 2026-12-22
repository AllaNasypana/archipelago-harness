---
artifact_type: implementation_report
story: US-00-38-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T22:12:09Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/tests.md, version: 1 }
---

# US-00-38-ops — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| apps/web/package.json, pnpm-lock.yaml | dev dependency `@playwright/test` 1.66.1 (exact, via pnpm); script `test:browser` | AC-1 |
| apps/web/playwright.config.ts | new: three projects, `APP_ORIGIN` baseURL (throws if unset), trace/video/screenshot off, `list` reporter, `retries: 0`, no webServer | AC-1, AC-3 |
| apps/web/.gitignore | `/test-results/`, `/playwright-report/` | AC-3 |
| README.md | Scripts row for `test:browser`; "Browser checks" subsection (install, services, user retention) | AC-6 |
| apps/web/e2e/*.ts | written by TEST_FIRST; one technical repair, see Check repairs | AC-2, AC-4 |

## Deviations from the plan

None.

## Green run

Stack up (local, `https://localhost:3000`), browsers installed with `playwright install chromium firefox webkit`.

| ID | Command | Result |
| -- | ------- | ------ |
| V1 | `set -o pipefail; pnpm --filter @archipelago/web test:browser 2>&1 \| tee <file outside repo>` | `6 passed (2.9s)`, exit 0; `grep -cE 'Aa1!\|__Host-session'` = 0 |
| V2 | `playwright test --list` | `Total: 6 tests in 1 file` (en, uk x chromium, firefox, webkit) |
| V3 | `pnpm --filter @archipelago/web test` | exit 0, 740 files / 13822 tests; `vitest list --filesOnly` shows no `e2e/` file; `test:int` include is `src/**/*.int-spec.ts` (not run, needs no change) |
| V4 | `git diff 67e1b35 -- .github/workflows/ci.yml turbo.json` | empty |
| V5 | `pnpm format:check`; web `lint`; web `typecheck` | exit 0 each; lint: 3 warnings, all in untouched `edit-goal.spec.tsx` / `edit-project.spec.tsx` files, none in new files |
| V6 | config read; `grep -rn storageState apps/web/e2e apps/web/playwright.config.ts` | trace/video/screenshot `'off'`, reporter `'list'`; no match |
| V7 | after V1: `git status --porcelain`; after V8: `find apps/web/test-results`, grep for `Aa1!\|__Host-session` | after V1 no `test-results/` written, only story files; after V8 Playwright wrote `.last-run.json` and six `error-context.md` (git-ignored); grep: no match; folder removed afterwards |
| V8 | spec with a 1000 px `div` appended to `body`, `test:browser` | exit 1, `6 failed`; `Error: expect(received).toBeLessThanOrEqual(expected)`, `Expected: <= 320`, `Received: 1000` at the `toBeLessThanOrEqual` line; capture grep = 0; injection reverted (spec hash back to d730bd65…, `grep createElement` = 0) |
| V9 | README diff; `git ls-files \| grep -c ms-playwright` | command, install line, services, user retention present; 0 tracked binaries |
| gate | `node scripts/pattern-check.mjs --gate` | nothing found |

## Check repairs

| Check file | What changed | Why it is technical |
| ---------- | ------------ | ------------------- |
| apps/web/e2e/sign-up.ts | four `getByLabel(x, { exact: true })` became `getByRole('textbox', { name: x, exact: true })` | First run: all 6 timed out in the hydration guard. `getByLabel` exact matches the label text content, which includes the required ` *` (spec Helper step 2 assumed the aria-hidden span is ignored); the accessible name does not. Same labels, same texts, same assertions; a selector the spec does not fix |

TEST_FIRST hash of `sign-up.ts` changed to 71c72349…; the spec file hash is unchanged.

## Manual checks

None (all ACs automated or command-checked).

## Left for the human

- One-time `pnpm --filter @archipelago/web exec playwright install chromium firefox webkit` on other machines.
- Local test users created by V1 and V8 (12 users) stay until `pnpm db:reset`.
- Spec Out of scope items stay for HUMAN_ACCEPTANCE (stage-map `REVIEW` line, `12-tests.md`, AGENTS.md §6 row).

## Notes for review

- `playwright install` downloaded browsers into `~/Library/Caches/ms-playwright` (outside the repo).
- A dev-only console error (`Could not validate instant ... useGoogleSignInAlert`) appears on `/en/register`; it does not affect the checks and is existing app code, not touched.
- Spec Helper step 2 wording (labels match without the ` *`) is inaccurate for `getByLabel`; the repair uses role and name.
