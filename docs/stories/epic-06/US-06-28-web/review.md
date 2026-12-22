---
artifact_type: review
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T12:31:12Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-28-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-28-web — Review

## Verdict

PASS — one icon-box class remains, the four callers add the tones of the spec, and every AC has a
passing test. `pnpm format:check` exits 1 on a gitignored Playwright by-product outside the diff
(F1); it does not send the
story back because the file is not in the diff, predates the base commit, and the same globs without
its folder exit 0: the implementor has nothing to fix.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 1 | only `apps/web/test-results/.last-run.json` (F1); the same globs with `!apps/web/test-results/**`: exit 0, all files pass |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks, 11 from the cache; web 741 files, 13839 tests; api 166 files, 3745 tests; web lint 3 warnings, none in the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `node scripts/pattern-check.mjs 7fb603e` (§8, §9, comment width, lint) | 0 | nothing found |
| `node scripts/pattern-check.mjs --gate` (plan Checks) | 0 | nothing found |
| Built CSS (`web` `build` of plan Checks ran inside the turbo row) | — | `.line-icon` holds margin-top, width, height and `flex-shrink: 0`, no color; neither old class is there |
| SHA-256 of the 5 test files vs `tests.md` | — | all match; no test repair |

## AC coverage

Test files under `apps/web/src/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `day-total-warning.spec.tsx`, `plan-notice-line.spec.tsx` (four tones), `plan-form/index.spec.tsx`, `plan-table.spec.tsx`: icon holds `line-icon` and its tone, or no `text-*` | yes |
| AC-2 | `styles/theme.spec.ts` → "line-icon box": exact body, no other rule with the box, neither old class under `src` | yes |
| AC-3 | `aria-hidden` in the same component specs; text, status regions and field description by the existing specs, unchanged; the TSX diff touches `className` only | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Checks (outside the diff) | `.prettierignore` | `format:check` globs `apps/**/*.json` and skips only what the root ignore files name, so the `.last-run.json` a local `test:browser` run leaves fails it. The file dates from before the base commit and is ignored by `apps/web/.gitignore`, so CI never has it. Same as F1 of the US-00-37-web review, still open | ops follow-up: add `apps/web/test-results/` and `apps/web/playwright-report/` to `.prettierignore` |

Security, contract, data access, concurrency, framework: nothing to note; no request, route, state
or Next.js API changes. Patterns §8, §9 and §12 hold; the raw copies of the box stay by C1.

## Promote

Both in `apps/web/docs/patterns/09-styles.md` (spec → Promotion); no index entry, no module map row.

- **P1** — bullet "A muted hint line with a leading icon": replace "the icon keeps
  `mt-0.5 size-4 shrink-0`; a warning icon there uses `.warning-icon` (`components.css`: the same set
  plus `text-warning`)." with:
  > its icon uses `.line-icon` (next bullet).
- **P2** — bullet "A notice line above a form's actions": replace "Its leading icon uses
  `.notice-line-icon` (`components.css`: `mt-0.5 size-4 shrink-0`) plus the tone color
  (`text-warning`, `text-info`). (US-06-04-web)" with:
  > The leading icon of a notice line or a hint line uses `.line-icon` (`components.css`: `mt-0.5 size-4 shrink-0`); the caller adds the tone color (`text-warning`, `text-success`, `text-info`) or none, and the icon takes the color of its line. (US-06-28-web)

## For the human

- In the diff: `components.css` (one class renamed, one removed) and one `className` in each of four
  components.
- No browser check was run and none is deferred: the spec holds that the same declarations give the
  same look (spec → Tests, "The look").
- F1: a local `format:check` keeps failing after `test:browser` until `.prettierignore` is extended
  or the folder is deleted.
- Commit without `Story:` / `Defect: escaped` trailers: a refactoring (story Notes).
