---
artifact_type: review
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:29:48Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-04-22-web — Review

## Verdict

PASS. Every check passes. All 94 moved files match their base content except for import and
`vi.mock` lines. The layout matches the spec's Move table, and `isDateShape` is the only
shape check left. The three findings are non-blocking.

## Checks

Run from the repo root on the working tree at base 7a400c5.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; every web task ran fresh (cache hits: api and packages only). web: 558 files, 9737 tests passed; api: 126 files passed; web build compiled. Web lint has 3 warnings, all outside the diff (`components/ui/priority-field/index.tsx`, `goals/…/edit-goal.spec.tsx`, `projects/…/edit-project.spec.tsx`). api lint: 0 warnings |
| `pnpm --filter @archipelago/web test:int` | 0 | 18 files, 319 tests passed |
| `node scripts/pattern-check.mjs 7a400c5` | 1 | 29 lines (20 §8, 9 §9), all false positives of a move: F1, F2 |
| move diff: each new file compared with its base path (script) | — | 94/94 mapped to a base file; 218 changed lines, all `import`/`from`/`vi.mock` |
| `vi.mock` resolution (every relative mock under `components/`) | — | 0 unresolved; the 3 `../add-contribution-trigger` mocks match the importer's `../add-contribution-trigger` |
| `grep -rnE 'DATE_SHAPE\|ISO_DATE\|d\{4\}-' apps/web/src` | 0 | only `lib/utils/is-date-shape.ts:1,5` |
| `grep isDateShape features/contributions/server.ts` | 1 | no output |
| `git diff --stat 7a400c5 -- features/contributions/index.ts` | 0 | empty |
| SHA-256 of the 2 test files vs `tests.md` | — | both match. The other 51 changed test files (45 moved specs, 5 harnesses, `use-contribution-form-saved.spec.tsx`) were diffed: every changed line is an import, `from` or `vi.mock` path, as spec AC-3 and plan #11–14 allow; `implementation.md` → Test repairs records them together |
| Framework: `ls apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` | 0 | exists (plan Decisions); no Next.js API, convention or flag in the diff |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `component-folders.spec.ts` "src/features/contributions/components has no flat .tsx file". Layout `ls`: 20 folders + 4 flat `*-context.ts`, no nested folder; matches the Move table part by part | yes |
| AC-2 | `component-folders.spec.ts`: both real roots, "names a flat file by its path relative to src", and the 3 unchanged fixture cases. "Missing root throws" holds by `readdirSync`; untested by design (`tests.md`) | yes |
| AC-3 | the 45 moved specs, the 5 harness users and `hooks/use-contribution-form-saved.spec.tsx` pass with their expectations unchanged (move diff). `index.ts` is unchanged. lint, typecheck, test and build pass | yes |
| AC-4 | `lib/utils/is-date-shape.spec.ts` (moved byte-identical). Existing `get-today`, `get-week-of`, `get-goal`, `get-week-of-date` and `weeks/of` route specs pass. Both greps above clean | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Patterns | `scripts/pattern-check.mjs:92-117` | The §8 rule "component file declares only its component" takes `index` as the expected name, and only `components/ui` is exempt (`isPrimitive`). As a result, all 20 feature `index.tsx` mains are flagged. Pattern 08 states the exception: "No `index.ts` inside subfolders, except a component folder", D-04-35. US-00-28…31-web will hit this too | Harness owner: for `index.tsx`, compare against the folder name. Not this story's scope (`scripts/**`) |
| F2 | non-blocking | Patterns | `contribution-list/contribution-table.tsx:31,48,54`, `contribution-table-fallback/index.tsx:16-29`, `goal-contributions/goal-contribution-table.tsx:39`, `goal-contributions-skeleton-body.tsx:25` | §9 flags class sets shared with `features/goals` tables. These lines pre-date the story and moved unchanged; the tool sees them as added because the files are untracked | None here (spec Out of scope: no change beyond imports). A table-cell class home is a follow-up for a later story |
| F3 | non-blocking | Scope | `features/contributions/components/**` | The moves were made with plain `mv`, because the stage cannot write to the index. Git shows 96 deletions and 20 untracked folders until the files are staged | Orchestrator stages the whole `components/` and `lib/utils/` tree in the story commit; `git diff -M --cached --stat` then shows renames |

No security finding. The story changes only an import line in `app/api/weeks/of/route.ts`, so the
GET handler, its `BffError` mapping (§7) and its `400 validation_failed` are unchanged; no
mutating handler is touched (§11). `lib/api` files still start with
`import 'server-only'`. `lib` imports only `lib/utils`, never a feature (pattern 08).
`is-date-shape.ts` is pure and is correctly not `server-only`, because the browser request uses it. No
new string, class, type or Next.js API. Every `'use client'` line was kept, since the move diff
changes import lines only.

## Promote

- **P1** — `apps/web/docs/patterns/08-file-roles.md`, the bullet "Every component of
  `components/ui` has its own kebab-case folder…". Append:
  > The same holds under `features/<feature>/components`: a component whose importers are all in
  > one component folder sits flat in it, also a part of a part (no nested folders); a component
  > imported from two folders gets its own folder; `src/test/` harnesses do not count. A feature's
  > single-owner hooks and utils stay in its `hooks/` / `utils/`. `GUARDED_ROOTS` holds
  > `src/`-relative roots. (US-04-22-web, D-04-39, D-04-40)

  Index line in `web-patterns.md` §8: change "each `components/ui` component in its own folder" to
  "each `components/ui` and feature component in its own folder".
- **P2** — `08-file-roles.md`, the bullet "A hook or component file declares only…". After
  "lives in `src/lib/utils/`", insert: "The `YYYY-MM-DD` shape check is `isDateShape`
  (`lib/utils/is-date-shape.ts`); a real-day check is `isCalendarDate`. (US-04-22-web)". This is
  optional (spec Open points). It stops a fifth copy.
- Module map: no row changes. No feature, module or contract was added.

## For the human

- Before accepting: nothing. The story has no manual check.
- What to look at: use `git diff -M --cached --stat` after staging (F3). Each rename should change
  import lines only. The non-rename edits are the 5 `src/test/` harnesses,
  `lib/api/get-{today,week-of,goal}.ts`, `weeks/of/route.ts`, `requests/get-week-of-date.ts`,
  `server.ts`, `use-contribution-form-saved.spec.tsx` and the guard spec.
- Follow-ups: F1 (pattern-check name for `index.tsx`) should be fixed before US-00-28…31-web, or
  each of their reviews will flag the same false positives. F2 is a possible shared table-cell class
  for a later story.
- Residual risk: none found. A stale `vi.mock` path would have failed silently, but all mock paths
  were checked to resolve.
