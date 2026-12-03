---
artifact_type: review
story: US-03-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T16:42:10Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/tests.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-04-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-04-web — Review

## Verdict

PASS. Every check passes, every AC has a passing test, and R1 from round 1 is resolved. Three non-blocking readability notes and one manual check (F4) remain for the human.

Previous round: **R1 resolved**. `.data-table-actions` is in `components.css:53-56`, and both `goal-table.tsx:59` and `project-table.tsx:50` use it. The copied set `flex justify-end gap-1` is no longer in any TSX file.

## Checks

Run from the repo root at base `69b342d` plus the working tree.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api: 91 files / 1780 tests. web: 330 files / 5228 tests. web lint: 0 errors and 2 warnings, both in files outside the diff. Build: `ƒ /[locale]/goals` |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 260 tests |
| plan Checks: grep for the removed utilities | — | `overflow-hidden p-0`, `border-border bg-muted` and `flex justify-end gap-1` appear only in `components.css` |

Test repairs: all 12 test files match the SHA-256 values in `tests.md` v4, and `implementation.md` lists no repairs.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 columns, API order, links, header Create | `goal-table.spec.tsx`, `list-goals.spec.ts` (pages in order, no query), `goal-list-create-action.spec.tsx`, `goals/page.spec.tsx` | yes |
| AC-2 named table, `th scope` col/row, Tab order, no row link | `goal-table.spec.tsx` | yes; the real-browser pass is manual (F4) |
| AC-3 hide classes, muted line, Actions at every width, small bar | `goal-table.spec.tsx`, `goal-table-fallback.spec.tsx`, `progress-bar.spec.tsx` | yes for the classes; the 320 px layout is manual (F4) |
| AC-4 archived-Project marker, "No goals yet", header action hidden, one read | `goal-table.spec.tsx`, `goal-list-gate.spec.tsx`, `goal-list-empty.spec.tsx`, `goal-list-create-action.spec.tsx`, `require-goals.spec.ts` | yes |
| AC-5 skeleton + status, Error with Try again, `no-store` | `goal-table-fallback.spec.tsx`, `goal-list-error.spec.tsx`, `list-goals.spec.ts`, `goals/page.spec.tsx` | yes |
| AC-6 session end → `redirectIfSessionEnded` | `require-goals.spec.ts`, `list-goals.spec.ts`, redirect propagation in the gate and create-action specs | yes |
| F1/R1 Projects table on shared classes | `project-table.spec.tsx`, `project-table-fallback.spec.tsx` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| R1 | resolved | Patterns (09) | `components.css:53`, `goal-table.tsx:59`, `project-table.tsx:50` | The row-actions set now has one home | — |
| F2 | non-blocking (still open) | Readability | `goal-table.tsx:25`, `project-table.tsx:34` | Both tables repeat the Name link set `link wrap-anywhere font-medium`. Each class in it is prescribed (§9a `link`, §9 `wrap-anywhere`) | Optional: add a `.data-table-name` class in a later table story |
| F3 | non-blocking (still open) | Readability (DRY) | `lib/api/list-goals.ts:13-35`, `lib/api/get-goal.ts` | `toGoal` repeats the field-picking map that `getGoal` does inline for the same DTO (D-03-22) | Export one `toGoal` from `get-goal.ts` and use it in both places |
| F4 | non-blocking | Correctness (manual) | `tests.md`, manual row | The 320 px layout and the Tab pass in three browsers have no evidence. jsdom covers the same ACs at the class and DOM level | Steps are under "For the human" → Before accepting. The full pass is US-03-13-ops (D-03-02) |
| F5 | non-blocking (still open) | Patterns (09) | `goal-table-fallback.tsx:18` | The muted-line skeleton bar has a fixed `w-24` in the shrinking Name cell. §9 asks for percentage widths below `sm`. The Projects fallback has the same shape (`w-16`), and 96 px fits at 320 px | `w-1/2 sm:w-24`, or leave it |

Security and boundaries:
- `list-goals.ts` and `require-goals.ts` are `server-only`.
- The token comes from `getLiveAccessToken` and the read uses `no-store` and `API_TIMEOUT_MS`. It never throws and never logs.
- There is no route handler, no TanStack Query and no client fetch.
- `GoalTable` gets plain `Goal` data. `app/` imports only `@/features/goals`.

Contract:
- `GOALS_PATH satisfies ListGoalsData['url']`.
- The read sends no filter query, so the absent view means `active` (D14).
- It expects only the `401` session codes. Any other answer maps to `unexpectedFailure`, which shows the Error block (pattern 07). This matches `US-03-04-api/spec.md`.

Framework: `PageProps<'/[locale]/goals'>` and `generateMetadata` match `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`. There is no `loading.tsx` (pattern 06).

Strings and formatting: every string exists in both `en` and `uk`, and percentages go through `formatPercent` (ADR-020).

Scope: the diff touches web files only, and the plan lists every file.

## Promote

- **P1** — `apps/web/docs/patterns/09-styles.md`, add after the `.skeleton` bullet:
  > A data table uses the shared classes in `components.css`:
  > - `card data-table-card` around `table.data-table`, with header row `.data-table-head`.
  > - Body rows `group data-table-row`, skeleton rows `.data-table-skeleton-row`.
  > - Under the name, the muted line `.data-table-meta` (the caller adds its breakpoint). The name and its badges sit in `.data-table-tags`, the row actions in `.data-table-actions`.
  > - Column widths, paddings and hide classes stay in the table's JSX. (US-03-04-web)
- **P2** — `09-styles.md`, ProgressBar bullet. Replace "class `.progress-bar` in `components.css`); no inline width." with:
  > class `.progress-bar` in `components.css`; `size="sm"` adds `.progress-bar-sm` for a table row, `className` sets placement only); no inline width.
- **P3** — `docs/architecture/module-map.md`, replace the `goals` web feature row (line 66) with:
  > | `goals` | Goals List page (read on the server, ADR-019), Goal Details page (read on the server), Create Goal page (from the list or from a Project via `?projectId=`) and its reusable form (`onCreated`, D-01-09); later Goals pages and edit forms, Update Progress, Progress History | delivered | EPIC-03, 05 |

No new index row is needed: topic 09 already exists.

## For the human

**Before accepting** (F4). Open `/en/goals` with a few Goals, one of them in an archived Project:
1. Check 320, 640, 1024 and 1440 px. No width has horizontal page scroll.
   - Below `sm`: Name, Priority, Actions and the muted line "Project · Status · %".
   - At `sm`: Progress appears. At `lg`: Status and the bar. At `xl`: Project, with "Archived" beside the archived one.
2. Tab from the header: Create Goal, then the Name link and View (from `sm`) in each row. The focus ring is visible. No row acts as one big link.
3. Open `/uk/goals`: the strings are in Ukrainian.

What to look at:
- `styles/components.css`: the new `data-table-*` block and `.progress-bar-sm`.
- The Projects table now uses the shared classes. It should look exactly as before.

Follow-ups:
- US-03-05-web adds the filters and `searchParams` to `requireGoals`, and adds the filtered and archived empty states. It also settles D-03-23.
- US-03-06-web fills the Actions cells below `sm` with Edit.
- F2, F3 and F5 can be done as clean-ups when either table is next touched.
