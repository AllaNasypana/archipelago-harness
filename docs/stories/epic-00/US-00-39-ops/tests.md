---
artifact_type: test_report
story: US-00-39-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T15:05:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-39-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-39-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-39-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
---

# US-00-39-ops — Tests

## Tests

Command checks run from the repository root (spec Design → Verification: V1–V3, cleanup V4). No
test file is added (plan, AC → test matrix). Planted files are temporary.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | none | V1: `test -f apps/web/test-results/.last-run.json`, then `pnpm format:check`, nothing planted. Green: exit 0, no file named, `.last-run.json` still there | command check |
| AC-2 | none | V2: plant valid, badly formatted JSON as `apps/web/playwright-report/planted.json`, then `pnpm format:check`. Green: exit 0, no file named | command check |
| AC-3 | none | V3: plant valid, badly formatted TypeScript as `apps/web/e2e/planted.ts`, then `pnpm format:check`. Green: exit 1, `planted.ts` the only file named | command check (guard) |

V4 (cleanup, after every run that plants): remove `apps/web/e2e/planted.ts` and the whole
`apps/web/playwright-report/` folder; `test ! -e` on both (the folder is git-ignored, so
`git status` does not show it).

## Stubs

None.

## Red run

Before the change to `.prettierignore`; `apps/web/playwright-report/` did not exist, and
`.last-run.json` (left by an earlier browser run) did. `pnpm format` was not run.

| Check | Exit | Files named by `pnpm format:check` | Result |
| --- | --- | --- | --- |
| V1 (AC-1) | 1 | `apps/web/test-results/.last-run.json` | red: the output folder is not ignored |
| V2 (AC-2) | 1 | `apps/web/playwright-report/planted.json`, `apps/web/test-results/.last-run.json` | red: the report folder is not ignored |
| V3 (AC-3) | 1 | `apps/web/e2e/planted.ts`, `apps/web/test-results/.last-run.json` | no red run by design (spec V3): `planted.ts` is already named; the green condition "only file named" does not hold yet |

After the runs: both planted paths absent, `.last-run.json` present, `git status --porcelain` shows
paths under `docs/` only. `node scripts/pattern-check.mjs --gate`: exit 0, nothing found.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| none (command checks only) | — |
