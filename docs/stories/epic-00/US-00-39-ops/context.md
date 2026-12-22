---
artifact_type: context
story: US-00-39-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T14:58:32Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-39-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
---

# US-00-39-ops — Context

## Story in one line

Root `.prettierignore` skips the two Playwright output folders of `apps/web`, so
`pnpm format:check` no longer fails after a local `test:browser` run, and nothing else is skipped.

## Sources

### docs/stories/epic-06/epic-review.md

#### F9

> | F9 | blocking | Checks | root `.prettierignore`; `apps/web/.gitignore` (US-00-38-ops) | After any `test:browser` run, `pnpm format:check` exits 1 on `apps/web/test-results/.last-run.json`. Three story reviews listed it as a follow-up and no story took it. A clean checkout has no such file, so CI is not affected. It blocks because this stage passes only when its checks pass, and the cause came with this epic | **Add an ops story**: list `apps/web/test-results/` and `apps/web/playwright-report/` in `.prettierignore`; `format:check` exits 0 after a `test:browser` run |

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 1

> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).

#### Answers of the owner — where it runs

> - **Where it runs:** locally only, not in CI.

### docs/product/archipelago-business-requirements.md

#### NFR-005 — How it is verified (D65)

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/stories/epic-06/decisions.md

#### D-06-39

> - **Decision:** The foundation story ADR-021 Decision 4 asks the next `BACKLOG_SYNC` to propose
>   is sliced in EPIC-06, not EPIC-07: US-00-38-ops (Playwright in Chromium, Firefox and WebKit,
>   `test:browser`, the sign-in helper, one sample check; D65). It comes before US-00-37-web, which
>   names it in `depends_on` and may state its offline checks as browser checks (Decision 3).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Prettier ignore list: 5 patterns, `#` comment lines give a reason where it is not obvious | `.prettierignore` (root, the only one in the repository) | the one file the story changes |
| `format:check` = `prettier --check` on `apps/**/*.{ts,tsx,mjs,json}`, `packages/**/*.{ts,mjs,json}`, `*.{json,mjs,ts}`; `format` = `--write` on the same globs | root `package.json`; Prettier 3.9.10 | unchanged; both commands read the ignore file |
| `/test-results/`, `/playwright-report/` | `apps/web/.gitignore` (US-00-38-ops) | unchanged; the same two folders |
| `reporter: 'list'`, no `outputDir` (default `test-results`) | `apps/web/playwright.config.ts` | unchanged; why only `test-results/` is written |
| Browser checks and helpers (`*.ts`) | `apps/web/e2e/` | must stay checked (AC-3) |
| Step `pnpm format:check` | `.github/workflows/ci.yml` | unchanged |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the defect reproduce now? | Yes: `pnpm format:check` exits 1 and names only `apps/web/test-results/.last-run.json`, left by an earlier run. This is the red run of AC-1 | run on 2026-12-22 at `8410e3b` |
| R2 | Why does `apps/web/.gitignore` not help? | Prettier reads `.gitignore` and `.prettierignore` only from the directory it runs in, here the root | story Notes; R1 |
| R3 | Do two directory patterns meet all three ACs? | Yes, in a scratch copy with Prettier 3.9.10 and the same `apps` glob: with `apps/web/test-results/` and `apps/web/playwright-report/` ignored, badly formatted JSON in both is skipped (exit 0), a badly formatted `apps/web/e2e/planted.ts` is named (exit 1). Without them both JSON files are named | scratch run, 2026-12-22; to be repeated in the repository |
| R4 | Does the check need an automated test in the repository? | No test covers `.prettierignore` today. The ACs are command checks the stages run themselves (`pnpm format:check`, with planted files for AC-2 and AC-3); the exit code and the named file are the evidence. They are not manual or deferred checks | grep of `scripts/`; story AC-1…AC-3; stage contract → Manual checks |
| R5 | Does a planted file show in Git? | In `playwright-report/` no (git-ignored, so a forgotten one is invisible to `git status`); in `e2e/` yes. Both are removed before the stage ends; `playwright-report/` does not exist today and is removed as well | `apps/web/.gitignore`; stage contract |
| R6 | Is application code touched? | No: `.prettierignore` only, no `apps/*/src` | story Notes; infra/AGENTS.md → Scope |
| R7 | Commit trailers | `Story: US-00-38-ops` and `Defect: escaped`; no `Missed-by`, since F9 names no stage. The story leaves the confirmation to the backlog gate; this packet has no record of the owner's words on it | story Notes; AGENTS.md §8 |

## Questions for the human

### Q1 [verification]

- **Question:** Is the `.last-run.json` that an earlier `test:browser` run left enough for AC-1, or
  must a new browser run be made for the evidence?
- **Why it matters:** a new run needs the database, the api, the web server and the browsers, and
  creates test users; the ignore rule does not depend on which run wrote the file.
- **Recommended:** the existing file is enough; a new run only if the file is gone by then. R1 already
  shows that a real run's file fails the check.

## Needs an ADR

None.

## Drift

None.
