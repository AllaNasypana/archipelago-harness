---
artifact_type: test_report
story: US-00-38-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T22:05:40Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/plan.md, version: 1 }
---

# US-00-38-ops — Tests

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1, AC-2, AC-4 | apps/web/e2e/no-horizontal-scroll.browser-spec.ts | Dashboard has no horizontal scroll at 320 px (en) (AC-4) | e2e browser x3 projects |
| AC-1, AC-2, AC-4 | apps/web/e2e/no-horizontal-scroll.browser-spec.ts | Dashboard has no horizontal scroll at 320 px (uk) (AC-4) | e2e browser x3 projects |
| AC-2 | apps/web/e2e/sign-up.ts | helper `signUp(page)`, exercised by both tests (ends on /en/welcome) | e2e helper |
| AC-5 | same spec, V8 | negative run with a local 1000 px injection, reverted | command (IMPLEMENTATION) |
| AC-1 | V2, V3, V4, V5 | list shows 2 tests x 3 projects; `test`/`test:int` list no e2e file; ci.yml and turbo.json unchanged; format, lint, typecheck | command (IMPLEMENTATION) |
| AC-3 | V6, V7, V8 | config reads trace/video/screenshot off, reporter list; no storageState; output grep for `Aa1!` / `__Host-session` is 0 | command (IMPLEMENTATION) |
| AC-6 | V9 | README names test:browser, install line, services, user retention; no browser binary tracked | command (IMPLEMENTATION) |

The command rows have no file of their own: they are spec Verification V2-V9, run by IMPLEMENTATION
(they need the config, the README and the stack), and are not hashed. No row is a manual-only check.

## Stubs

None. `playwright.config.ts`, the dependency, the script, `.gitignore` and README rows are
IMPLEMENTATION's (plan Changes #1, #2, #5, #6).

## Red run

- `pnpm --filter @archipelago/web test:browser`: exit 1, `Command "test:browser" not found` (script missing, plan #1).
- `tsc --noEmit` in `apps/web`: both new files fail with TS2307 `Cannot find module '@playwright/test'`
  (package not installed, plan #1). Both tests are red for that reason; they cannot reach their
  `expect` until the dependency, config and script exist, and the browser run needs the owner's local stack.
- Not run: `playwright test` itself (no package), V1 (needs stack and browsers).
- `prettier --check` on both files: clean; `node scripts/pattern-check.mjs --gate`: nothing found.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/web/e2e/no-horizontal-scroll.browser-spec.ts | d730bd65ff0ca56dd10d0f4c1100e9920f8210a99972671b898681c7944c7963 |
| apps/web/e2e/sign-up.ts | bf5a3509946e18998fd9507632de9a43851349f8acfb4affeef9db083b792111 |
