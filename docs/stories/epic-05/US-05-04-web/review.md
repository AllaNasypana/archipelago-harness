---
artifact_type: review
story: US-05-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T16:37:13Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
verdict: PASS
---

# US-05-04-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, F1 and F2 of v1 are resolved; one manual
320 px / keyboard check is left for the human at acceptance (F3).

## Previous findings (v1)

| # | Status | How |
|---|---|---|
| F1 | resolved | `goal-progress-history-table-frame.tsx` (`GoalProgressHistoryTableFrame`) holds the `table` and `thead` once; table and skeleton render only their rows in it |
| F2 | resolved | `ProgressEventRow = Omit<GoalProgressEventResponseDto, 'weekStart'>`, type-only import |

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 571 files / 9996 tests, api 131 / 3053; 3 lint warnings, none in the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 19 files / 324 tests (route int-spec included) |
| `node scripts/pattern-check.mjs 1aba515` | 1 | 4 §9 lines, no width line: hide/padding class sets of table cells (`-skeleton.tsx:25,28`, `-table.tsx:55,56`), covered by §9 "Column widths, paddings and hide classes stay in the table's JSX" |

Test repairs: all 20 test-file SHA-256 match `tests.md`; no repair recorded or needed.

## AC coverage

| AC | Test | Passing |
|---|---|---|
| 1 | `goal-progress-history.spec.tsx` (card, table name, order, zone, change, Note, dash); `-table.spec.tsx`; `format-date.spec.ts`, `format-number.spec.ts`; `goal-details.spec.tsx` (card order); `goal-details-fallback/index.spec.tsx` | yes |
| 2 | `goal-progress-history.spec.tsx` (10 of 14, 14 of 14, 3 of 3, pending, failed, focus on row-11 header); `use-goal-progress-history.spec.tsx` (12 of 13); `use-paged-list.spec.tsx`; `focus-row-link.spec.ts`; route, adapter, request specs | yes |
| 3 | `goal-progress-history.spec.tsx`, `-table.spec.tsx`; `lock-badge`, `finalized-badge` specs; `contribution-row-restriction.spec.tsx` (unchanged, green); `contribution-messages.spec.ts` | yes |
| 4 | `goal-progress-history.spec.tsx` (skeleton, empty, error, Try again); `-skeleton.spec.tsx`; hook spec (no auto retry) | yes |
| 5 | `goal-progress-history.spec.tsx` (ended session, no Error); hook spec (3 codes); `route.spec.ts` (no cookie); `route.int-spec.ts` (`401 { code }`, `bff.session` row kept) | yes |
| 6 | `goal-details.spec.tsx` (5 lifecycle states); `-table.spec.tsx` (hide classes, "Change:"); `history-strings.spec.ts`; uk cases; manual 320 px / keyboard not made (F3) | yes (manual pending) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| F3 | non-blocking | Manual check | `tests.md` → Manual check | 320 px / keyboard row is `not met` (no evidence); automated tests cover AC-6's classes and AC-2's focus logic | Human makes it at acceptance (For the human) |
| F4 | non-blocking | Readability | `goal-progress-history-table.tsx:14-20`, `goal-progress-history.tsx:14` | Props typed inline, not as `<Component>Props` (apps/web AGENTS.md naming); the codebase does both (29 files inline, e.g. `ContributionRangeTotal`) | Owner's choice: keep, or name `GoalProgressHistoryTableProps` |

Checked and fine: BFF boundary (browser → same-origin `GET`, adapter `server-only`, type-only
client import, `limit` fixed at 10, cursor via `parseListCursor`, `no-store`); no session end or
cookie on `GET` (patterns 07, 11; D-03-41); no logging; nothing formatted outside `features/i18n`
(ADR-020, `intl-scan` green); Event shown in its own `timeZone` (D-05-07); no client week or
finalized computation (ADR-014); no `useMemo`/`useCallback` (pattern 01); `retry: false` kept
(D-03-42); native table, `th scope="row"` `tabIndex={-1}` `focus-ring` (9a); skeleton widths as
mockup `progress.js`; `components/ui` imports only `@/features/i18n` (§8); `en` + `uk` for every
key; route `params` as a promise per
`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`
(present); scope stays in `apps/web`.

## Promote

- `P1` — `apps/web/docs/patterns/09a-interactive-elements.md`, Load More bullet: after "…to the
  first new row's name link" insert "or, in a table whose rows have no link, to its row header
  (`th scope="row"`, `tabIndex={-1}`, `focus-ring`; `focusRowLink` falls back to it)
  (US-05-04-web)".
- `P2` — `apps/web/docs/patterns/09-styles.md`, after the `.inline-row` bullet: "A section
  heading row with a figure on its baseline (a count, a range total) uses `.split-row`
  (`components.css`: `flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1`); callers add
  text size. A lock badge is `LockBadge` (`components/ui/lock-badge/`), the Finalized one
  `FinalizedBadge` (`common.finalized`). (US-05-04-web)"
- `P3` — `apps/web/docs/patterns/04-url-filters.md`, the `usePagedList` bullet: append "A list
  that shows 'Showing X of Y' reads `totalCount` from `usePagedList` (the last loaded page's,
  `null` outside rows). (US-05-04-web)"
- Module map, Web features, the `goals` row in full:

  | `goals` | Goals List page (BFF `GET /api/goals`, URL filters `view`/`status`/`projectId`/`priority`), Goal Details page (Archive, Mark as Completed, Restore and Reopen via BFF `POST /api/goals/[id]/archive`, `/restore`, `/complete`, `/reopen`; its Progress History section is a TanStack paged read of BFF `GET /api/goals/[id]/progress-events`, ADR-019; its Contributions section is a slot from `contributions`, D-04-29), Create Goal page (`/goals/create`, also from a Project via `?projectId=`) and its reusable form (D-01-09), Edit Goal page (`/goals/[id]/edit`, BFF `PATCH /api/goals/[id]`); the Deadline `DatePicker` starts at the api's today (D-04-16, D-04-18); later Goals pages, Update Progress | delivered | EPIC-03, 05 |

## For the human

**Before accepting** (F3, `tests.md` → Manual check): open Goal Details of a Goal with 14 Events
at 320 px in Chrome, Firefox and Safari: no horizontal page scroll; Change under Progress, Note
under the date. Tab to Load more, press Enter: focus ring on the row header of row 11. Repeat in
`uk`. Report one line per browser (scroll yes/no, ring yes/no).

- Decide F4 (inline props types vs `<Component>Props`).
- Look at: `focus-row-link.ts` (shared fallback, used by every Load More list),
  `use-paged-list.ts` `totalCount`, and the Contribution row's switch to `LockBadge` /
  `FinalizedBadge`.
- Residual risk: after the last page "Showing 12 of 13" can stay when another tab saved between
  pages (spec Open points; own saves refetch in US-05-02-web).
- Follow-up: US-05-02-web invalidates `GOAL_PROGRESS_EVENTS_QUERY_KEY` on save.
