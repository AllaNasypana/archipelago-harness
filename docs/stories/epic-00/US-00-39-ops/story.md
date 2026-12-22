---
id: US-00-39-ops
epic: EPIC-00
layer: ops
title: Keep Playwright output out of the format check
risk: normal
depends_on: US-00-38-ops
brd_refs: [NFR-005, NFR-006]
epic_refs: [ADR-021, EPIC_REVIEW F9]
version: 2
---

# US-00-39-ops — Keep Playwright output out of the format check

**As** the owner **I want** `pnpm format:check` to skip the files a browser run leaves behind **so
that** the check fails only on files of the repository.

- **AC-1** Given `apps/web/test-results/.last-run.json` left by a `test:browser` run (the existing
  file; a new run only if it is gone), when `pnpm format:check` runs from the repository root, then
  it exits 0 and names no file under `apps/web/test-results/`. _(epic review F9; ADR-021 Decision 1)_
- **AC-2** Given a badly formatted `.json` file in `apps/web/playwright-report/`, when
  `pnpm format:check` runs, then it exits 0. The file is planted for the check and not committed:
  the `list` reporter does not write that folder. _(epic review F9)_
- **AC-3** Given a badly formatted file in `apps/web/e2e/` (planted, not committed), when
  `pnpm format:check` runs, then it exits 1 and names that file: only the two output folders are
  skipped. _(AGENTS.md §6, Formatting)_

Notes:

- **Area:** root tooling configuration, `.prettierignore` only. `apps/web/.gitignore` already lists
  both folders, but Prettier run from the root reads only the root ignore files.
- **A fix of an accepted story** (US-00-38-ops, which added the tool): by AGENTS.md §8 its commit
  carries `Story: US-00-38-ops` and `Defect: escaped`. The review names no trailers for F9. The
  owner confirmed them at CLARIFICATION (Q2).
- A clean checkout has neither folder, so CI is not affected.
- Foundation story (no epic owns the browser test tool), tracked in the EPIC-06 backlog.
