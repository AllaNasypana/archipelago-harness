---
artifact_type: specification
story: US-00-39-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T15:01:59Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-39-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-39-ops/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-39-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
risk: normal
---

# US-00-39-ops — Keep Playwright output out of the format check

## Summary

The root `.prettierignore` lists the two Playwright output folders of `apps/web`, so
`pnpm format:check` no longer fails on files a local `test:browser` run left behind. Every other
file stays checked.

## Acceptance criteria

- **AC-1** Given `apps/web/test-results/.last-run.json` left by a `test:browser` run, when
  `pnpm format:check` runs from the repository root, then it exits 0 and names no file under
  `apps/web/test-results/`. _(F9, ADR-021 Decision 1, C1)_
- **AC-2** Given a badly formatted `.json` file planted in `apps/web/playwright-report/`, when
  `pnpm format:check` runs, then it exits 0. _(F9)_
- **AC-3** Given a badly formatted file planted in `apps/web/e2e/`, when `pnpm format:check` runs,
  then it exits 1 and names that file. _(AGENTS.md §6 Formatting)_

## Out of scope

| Item | Reason |
| --- | --- |
| The globs of `format` and `format:check`, `apps/web/.gitignore`, `apps/web/playwright.config.ts`, `.github/workflows/ci.yml` | unchanged (clarification) |
| An automated test of `.prettierignore` | clarification; the ACs are command checks (context R4) |
| NFR-005, NFR-006, D-06-39, ADR-021 "Where it runs" | quoted as background of the tool; this story changes no page, no browser check and not where they run |

## Design — ops

### Scope

| File | Change | Environment |
| --- | --- | --- |
| `.prettierignore` (root) | append the three lines below | local; CI reads it too, with no effect (a clean checkout has neither folder) |

```text
# Playwright output, git-ignored in apps/web/.gitignore, which Prettier does not read from the root
apps/web/test-results/
apps/web/playwright-report/
```

- `apps/web/.gitignore` does not help: `.last-run.json` is git-ignored there and
  `pnpm format:check` still names it.
- `playwright-report/` is not written with the current `reporter: 'list'`
  (`apps/web/playwright.config.ts`); it is listed because F9 and AC-2 ask for it.
- `pnpm format` uses the same ignore file, so it stops rewriting these files as well.

### Steps

1. Red runs of V1 and V2, before the change. `pnpm format` is not run before them: it would rewrite
   `.last-run.json` and remove the evidence.
2. Append the three lines.
3. Green runs V1 and V2, then V3, then the cleanup V4.

Trigger: unchanged (`pnpm format:check` by hand and in CI). Prettier is the version pinned in the
root `package.json`.

Commit (C2, applied by the orchestrator): trailers `Story: US-00-38-ops` and `Defect: escaped`, no
`Missed-by`.

### Configuration

No variable and no secret.

### Failure

| Failure | What it shows | Blocks | Recovery |
| --- | --- | --- | --- |
| A pattern is wrong or missing | `format:check` exits 1 and names the output file | the local check only | correct the pattern |
| A pattern is too wide | V3 exits 0, or does not name the planted file | the story | narrow it to the two folders |
| `.last-run.json` is gone before a V1 run | `test -f` fails; an exit 0 would prove nothing | V1 | run `pnpm --filter @archipelago/web test:browser` again (C1) |

Rollback: remove the three lines. Nothing is deployed.

### Verification

All commands run from the repository root. Evidence is the exit code and the files named.

| ID | AC | Command or check | Before the change (red) | After the change |
| --- | --- | --- | --- | --- |
| V1 | AC-1 | `test -f apps/web/test-results/.last-run.json`, then `pnpm format:check`; no planted file present | exit 1, names `apps/web/test-results/.last-run.json` | file still there; exit 0, no file named |
| V2 | AC-2 | plant valid, badly formatted JSON as `apps/web/playwright-report/planted.json`, then `pnpm format:check` | exit 1, names `planted.json` (and `.last-run.json`) | exit 0, no file named |
| V3 | AC-3 | plant valid, badly formatted TypeScript as `apps/web/e2e/planted.ts`, then `pnpm format:check` | no red run: a guard against a too wide pattern, it exits 1 before the change as well | exit 1; `apps/web/e2e/planted.ts` is the only file named |
| V4 | AC-1–AC-3 | remove `planted.ts` and the whole `playwright-report/` folder; `test ! -e` on both paths; `pnpm format:check`; `git status --porcelain` | the same removal ends a stage that planted a file | both paths absent; exit 0; outside `docs/` only `.prettierignore` is changed |

`test ! -e` is needed because `git status` does not show the git-ignored `playwright-report/`.

### Security

No permission, secret, log or production change; no separate review needed (AGENTS.md §7, §9).

## Open points

None.
