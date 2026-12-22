---
artifact_type: implementation_plan
story: US-00-39-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T15:04:09Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-39-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-39-ops/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-39-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-39-ops/spec-review.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
---

# US-00-39-ops — Plan

## Approach

Append the two Playwright output folders of `apps/web`, with one reason comment, to the root
`.prettierignore`, the only ignore file Prettier reads for `pnpm format:check`. No glob, script,
config or CI change, and no new test file: each AC is an exit code plus the files named (context
R4). This is the smallest change that meets AC-1..AC-3.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `.prettierignore` (modify) | append the comment and the two directory patterns exactly as in spec Design → Scope | AC-1, AC-2, AC-3 |

## Impact

- `pnpm format` reads the same file, so it stops rewriting the two folders too. CI is unaffected (a
  clean checkout has neither).
- Must stay checked: `apps/web/e2e/` and every other file the globs match (AC-3).
- TEST_FIRST writes no file in the repository outside its artifact: its red runs are V1 and V2
  below. Do not run `pnpm format` or delete `.last-run.json` before them (spec Steps 1).
- Planted files are temporary in every stage that plants them: remove `apps/web/e2e/planted.ts` and
  the whole `apps/web/playwright-report/` folder (git-ignored, so `git status` does not show it)
  before the stage ends, also after a failed run (spec V4).

## Patterns

No pattern topic binds this story (no api or web file). The `infra/AGENTS.md` rule that applies is
Scope (no application code, #1); versions stay pinned, nothing is added.

## Migration

None.

## Decisions

None: no library, pattern or ADR-level choice. Prettier stays the pinned 3.9.10.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | command check | none (spec V1) | `.last-run.json` present and nothing planted: red exit 1 naming it; green exit 0, file still there |
| AC-2 | command check | none (spec V2) | badly formatted `.json` planted in `playwright-report/`: red exit 1 naming it; green exit 0 |
| AC-3 | command check | none (spec V3) | badly formatted `.ts` planted in `e2e/`: green exit 1 naming only that file; guard, no red run of its own |

The commands, expected results and the fallback when `.last-run.json` is gone are in spec Design →
Verification and Failure. No existing test reads `.prettierignore`, so none changes.

## Checks

Beyond the baseline, from the repository root:

- V1, V2, V3 green runs, then V4: both planted paths absent (`test ! -e`), `pnpm format:check`
  exits 0, and `git status --porcelain` shows outside `docs/` only `.prettierignore`.
