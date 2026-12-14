---
artifact_type: implementation_plan
story: US-05-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T21:04:03Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-18-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
---

# US-05-18-web — Plan

Paths are under `apps/web/src/` unless marked. `F` = `features/contributions/`, `C` = `F/components/`.

## Approach

The Delete owner already does everything but the stale lookup, so the story mounts it around the
section and parameterizes that one lookup. The BFF `latest` route already reads whole rows
(`listContributionPage`), so only its trimming (`toLatestContributions`) and the browser parser
(`isEntry`) widen to the eight fields (AC-6). The table gets an Actions column that renders the
existing `ContributionDeleteAction`; a read-only row renders the existing badge logic, extracted
to one badge-only component the list also uses. Narrow screens hide Duration and show it as a
muted line under the Date (320 px, spec Design). Two small shared pieces get a home for their
second use: `.data-table-figures` (pattern 9) and `LockBadge canWrap` (pattern 9a). No api, no BFF
route, no new string, no new dependency.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `F/types.ts` (modify) | Drop `LatestContribution`; `LatestContributionsOutcome.items` and `GoalContributionsState.entries` use `ContributionListItem` (= `ContributionRow`, all eight fields; assignable to `EditableContribution`). Add `DeleteRowSource = { goalId: string; to: string }` for the owner's `latest` prop. | AC-3, 4, 6 |
| 2 | `F/utils/to-latest-contributions.ts` (modify) | `toLatestContributions({ items }: ContributionPage): ContributionListItem[]` returns `items` whole, in order; drops only `nextCursor`. JSDoc updated. | AC-6 |
| 3 | `F/utils/to-reloaded-latest-row.ts` (create) | `toReloadedLatestRow(id: string, version: number, data?: LatestContributionsOutcome): ReloadedRow`. No data, non-`items`, or row missing → `unchanged` (never `gone`, C2); not editable (`isEditableContribution`) → `locked`; other `version` → `fresh`; same → `unchanged`. | AC-4 |
| 4 | `F/requests/get-latest-contributions.ts` (modify) | `isEntry` checks `id`, `date`, `durationMinutes`, `note`, `version` (number), `weekFinalized` (boolean), `goal {id,name: string; archived, completed: boolean}`, `project {id,name: string; archived: boolean}`; anything else → `{ kind: 'failed' }`. Small private helpers (`isGoal`, `isProject`) keep functions short. | AC-6 |
| 5 | `F/hooks/use-delete-contribution-state.ts` (modify) | Signature `useDeleteContributionState(latest?: DeleteRowSource)`. `handleStale` reads the row source: absent → list key + `toReloadedRow` (unchanged path); present → `latestContributionsQueryOptions(latest, …).queryKey`'s data + `toReloadedLatestRow`. Hooks stay unconditional; `useUrlContributionFilters` stays (spec Open points). Reuse the key builder, do not repeat `[...CONTRIBUTION_LATEST_QUERY_KEY, latest]`: add exported `latestContributionsQueryKey(filters)` in #6 and use it in both. | AC-3, 4 |
| 6 | `F/utils/latest-contributions-query.ts` (modify) | Export `latestContributionsQueryKey(filters: DeleteRowSource)` returning `[...CONTRIBUTION_LATEST_QUERY_KEY, filters] as const`; `latestContributionsQueryOptions` uses it. Same key as before. | AC-4 |
| 7 | `C/delete-contribution/index.tsx` (modify) | `DeleteContribution({ children, latest? }: { children: ReactNode; latest?: DeleteRowSource })` passes `latest` to the state hook. List layout call unchanged. | AC-3, 4 |
| 8 | `src/styles/components.css` (modify) | New `.data-table-figures { @apply text-xs text-muted-foreground tabular-nums }` after `.data-table-meta`, one comment line (muted figures line under a row's name; caller adds the breakpoint). | AC-1 |
| 9 | `components/ui/lock-badge/index.tsx` (modify) | `LockBadge({ children, canWrap = false })`: `whitespace-nowrap` only when `!canWrap`; icon `shrink-0` when `canWrap`. JSDoc "never wrapped" → "unwrapped unless `canWrap`". | AC-2 |
| 10 | `C/contribution-delete-action/index.tsx` (create, moved from `C/contribution-list/contribution-delete-action.tsx`) | `ContributionDeleteAction({ row, locale })`, body unchanged. Old file deleted (`git mv` is the orchestrator's; the implementor deletes and writes). Its spec moves to `C/contribution-delete-action/index.spec.tsx`, titles and assertions kept. | AC-1 |
| 11 | `C/contribution-list/contribution-table.tsx` (modify) | Import `ContributionDeleteAction` from `../contribution-delete-action`; the narrow date-and-duration line becomes `p.data-table-figures sm:hidden` (text, place unchanged). | AC-1 |
| 12 | `src/test/delete-contribution-harness.tsx` (modify) | Technical import fix only: `ContributionDeleteAction` from `@/features/contributions/components/contribution-delete-action` (spec-review F7). | AC-1 |
| 13 | `C/contribution-restriction-badge/index.tsx` (create) | `ContributionRestrictionBadge({ restriction, locale, canWrap }: { restriction: NonNullable<ContributionRestriction>; locale: Locale; canWrap?: boolean })`: `FinalizedBadge` / `GoalStatusBadge status="completed"` / `LockBadge` with the `list.restriction.*` text, passing `canWrap`. No action, no context. | AC-2 |
| 14 | `C/contribution-list/contribution-row-restriction.tsx` (modify) | Renders `ContributionRestrictionBadge` (no `canWrap`) in `span.data-table-tags mt-1.5`, plus `ContributionRestoreAction` for archived kinds only. Output identical. | AC-2 |
| 15 | `C/goal-contributions/goal-contribution-table.tsx` (modify) | Adds the Actions `th scope="col"` (`px-2 text-right sm:w-24 sm:px-4`, `columns.actions`) and, per row, `td.px-2 py-1.5 sm:px-4 > span.data-table-actions > ContributionDeleteAction`. Duration `th`/`td` get `hidden sm:table-cell`; row header gets `p.data-table-figures sm:hidden` (Duration) before the Note line, and for a read-only row `ContributionRestrictionBadge canWrap` in `span.data-table-tags mt-1.5` last (`contributionRestriction(row)`). `entries: ContributionListItem[]`. JSDoc drops "no row actions". | AC-1, 2 |
| 16 | `C/goal-contributions/goal-contributions-gate.tsx` (modify) | Wraps `GoalContributionsView` in `<DeleteContribution latest={{ goalId: id, to: today ?? '' }}>`; `GoalContributionDialog` stays a sibling outside it. | AC-3, 4 |
| 17 | `src/test/goal-delete-harness.tsx` (create, test support) | `renderGoalDelete({ locale?, rows, … })`: real `DeleteContribution` + `GoalContributionsView` over real queries, a page title with `PAGE_TITLE_ID`, `fetch` faked through `bff`/`reply` from `contribution-form-harness`. Written by TEST_FIRST with its specs. | AC-3, 4, 5 |

Not changed: `F/index.ts`, `F/server.ts`, the `latest` route, `lib/api/list-contributions.ts`,
`DeleteContributionDialog`, `toReloadedRow`, i18n messages.

## Impact

- Tests that change (also the AC → test matrix `update` rows): the table spec's columns case and
  last-cell Note case, the list table spec's class case, `goal-contributions-view.spec.tsx` "shows
  no row actions", `to-latest-contributions.spec.ts` field case, `latest/route.spec.ts` body case.
- Fixture/wrapper-only (setup, assertions kept): the whole table spec (full `ContributionListItem`
  rows, a `DeleteContributionContext` value), view spec populated renders, `get-latest-contributions.spec.ts`
  and `use-goal-contributions.spec.tsx` `200` bodies (four new fields), `goal-contributions-gate.spec.tsx` (mock
  `../delete-contribution`, spec "Tests made wrong"), `delete-contribution-harness.tsx` (#12).
- Must not change: the list's rendered output (rows, restriction, Restore), `DeleteContribution`
  without `latest`, `toReloadedRow`, `LockBadge` default, the `latest` query key shape, `index.ts`
  exports. `delete-contribution/*.spec.tsx` and `contribution-row-restriction.spec.tsx` stay green
  unchanged.
- Other users of `LatestContribution`: only the files in #1-#4 and #15. No other feature imports it.
- Promote items at HUMAN_ACCEPTANCE (not this stage): spec "Open points", REVIEW lists them.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | React Compiler | No manual memoization; the state hook only gains a parameter read at event time: #5. |
| 03 | URL dialogs | The confirmation stays local state, no URL, no redirect: #5, #7. |
| 05 | Context | Existing `DeleteContributionContext` and `useDeleteContribution` (throws outside) reused; the table needs the owner above it: #7, #15, #16. |
| 07 | BFF errors | The existing `DELETE` route and `toDeleteContributionOutcome` map every code; no new route: #5. |
| 08 | File roles | The action, used by two folders, gets its own folder `contribution-delete-action/`; the badge likewise; the pure rule in `utils/`, one export per file: #3, #10, #13. |
| 09 | Styles | The narrow figures line is the set's second use, so `.data-table-figures` is one class in `components.css` and both tables switch to it: #8, #11, #15. |
| 09a | Interactive elements | The wrapping look is a `canWrap` variant of `LockBadge`, not call-site classes; Delete is the existing `ghost icon` `Button` with `aria-label`: #9, #10, #15. |
| 10 | Localization | No new key: `contributions.list.columns.actions`, `delete.*`, `list.restriction.*`, `common.finalized` exist in `en` and `uk`: #13, #15. |
| 11 | BFF session | The `latest` read keeps `useSessionClearRedirect`; a session end skips the invalidation and redirects: #4, #5. |
| 12 | Tests | Component specs with real owner and faked `fetch`, `userEvent`, role queries; the stale source is tested through the real query cache: #17, matrix below. |
| 13 | Browser navigation | The dialog closes without history entries; focus returns to the opener or the page title (`focusPageTitle`), no navigation: #5, #16. |

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

- **Row source as a hook parameter**, not a second owner or a context: the dialog and the outcome
  logic stay in one place; the list path is the default and keeps its behavior (spec Components).
- **Key builder `latestContributionsQueryKey`** (#6): one home for the key the section reads and
  the stale path looks up; no duplicated literal.
- **`ContributionListItem` instead of a `LatestContribution` alias**: the same type, one name
  fewer (AGENTS §5 no speculative abstractions).
- **`useUrlContributionFilters` stays unconditional** in the hook: allowed under the gate's
  `<Suspense>` (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`).
- Server-to-client boundary: the gate (Server Component) passes plain `{ goalId, to }` to a Client
  Component (`.../01-app/01-getting-started/05-server-and-client-components.md`).
- No new library, ADR or Next.js API. ADR-012, ADR-016, ADR-019: met by reuse (spec Out of scope).

## AC → test matrix

Unit/component files are `*.spec.ts(x)` beside their source; Vitest + Testing Library, `en` and `uk`
where text matters.

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | component, `update` | `C/goal-contributions/goal-contribution-table.spec.tsx` | columns Date, Duration, Note, Actions in `en`/`uk` (replaces "no actions column"); Note cell is the one before Actions; Duration `th`/`td` `hidden sm:table-cell`; Duration line `.data-table-figures.sm:hidden` before the Note line; Delete named with duration, date, Goal, `aria-haspopup="dialog"`, Trash2 icon `aria-hidden`; Tab order in row order; fixture: full `ContributionListItem` + owner context |
| AC-1 | component, `update` | `C/contribution-list/contribution-table.spec.tsx` | narrow line `toHaveClass('data-table-figures')` (was `text-xs`, `numeric`); text and position kept |
| AC-1 | component, `update` | `C/goal-contributions/goal-contributions-view.spec.tsx` | "shows no row actions" → one Delete for an editable row; every populated render has an owner context |
| AC-1 | component (moved) | `C/contribution-delete-action/index.spec.tsx` | moved from `contribution-list/`, titles and assertions kept |
| AC-2 | component | `C/goal-contributions/goal-contribution-table.spec.tsx` | finalized, goal archived, project archived, both archived, completed: no button and exactly one badge (D-05-25 order, e.g. finalized + archived → Finalized); archived badge text `en`/`uk`; no Restore button; editable row has no badge; `canWrap` badge in `.data-table-tags`, last in the row header |
| AC-2 | component | `C/contribution-restriction-badge/index.spec.tsx` | each of the five restrictions renders its badge and no button; `canWrap` reaches `LockBadge` |
| AC-2 | component | `components/ui/lock-badge/index.spec.tsx` | `canWrap`: no `whitespace-nowrap`, icon `shrink-0`; default case stays green |
| AC-2 | component (stays green) | `C/contribution-list/contribution-row-restriction.spec.tsx` | unchanged: list output identical, Restore kept |
| AC-3 | component | `C/goal-contributions/goal-contributions-delete.spec.tsx` (via #17) | activate Delete → title, entry line, three consequences, Cancel focused, page behind inert; Cancel → no `DELETE`, focus back on that row's Delete; confirm → one `DELETE /api/contributions/{id}`, Delete busy (label kept, Cancel disabled, Esc ignored) until the re-read after `204`; then closed, new total, count, newest rows; count 0 → Empty; focus on page title; no toast; second activation sends nothing |
| AC-3 | component | `C/goal-contributions/goal-contributions-gate.spec.tsx` | mock `../delete-contribution` (`data-testid="delete-owner"`, `latest` as data attribute); owner wraps the view, not the Add dialog, `latest` = `{ goalId: 'g-9', to: TODAY }`; `today` null → `to: ''`; existing tests stay |
| AC-3 | unit | `F/hooks/use-delete-contribution.spec.tsx` (stays green) and `C/delete-contribution/*.spec.tsx` (stay green) | the list owner without `latest` is unchanged |
| AC-4 | component | `C/goal-contributions/goal-contributions-delete-refused.spec.tsx` (via #17) | `409 week_finalized`, `project_archived`, `goal_archived` → `locked` + `locked.text`; `409 goal_completed` → `locked.completedText`; confirm gone, Cancel focused; `stale_write` + row now not editable → `locked` with `lockReasonOf` text; + other `version` → `stale` banner, dialog names the re-read entry, Delete kept; + row missing from the re-read five → `failed`, Delete kept; + same `version` → `failed`; `404 contribution_not_found` → closes, focus on title; `500`/timeout → `failed`, Delete kept; `401` session code → redirect; no row removed before the api answers; close after a refusal → focus on the row's Delete, else title |
| AC-4 | unit | `F/utils/to-reloaded-latest-row.spec.ts` | undefined data; `session_ended`; `failed`; row missing → `unchanged`; not editable (finalized, archived, completed) → `locked`; other `version` → `fresh`; same `version` → `unchanged` |
| AC-4 | unit | `F/utils/latest-contributions-query.spec.ts` | `latestContributionsQueryKey` equals the options' key (`[...CONTRIBUTION_LATEST_QUERY_KEY, filters]`) |
| AC-5 | hook | `F/hooks/use-goal-contributions.spec.tsx` | added next to "shows the error block when the reads fail after the tab's own mutation…": after a delete, a failed `latest` or `total` re-read → `view: 'error'` with retry, not the old rows; no toast. `200` bodies get the four new fields (fixture) |
| AC-5 | component | `C/goal-contributions/goal-contributions-delete-refused.spec.tsx` | one case: confirm succeeds, the re-read fails → section inline Error with Try again, dialog closed, no toast |
| AC-6 | unit, `update` | `F/utils/to-latest-contributions.spec.ts` | keeps all eight fields (`id`, `date`, `durationMinutes`, `note`, `version`, `weekFinalized`, `goal`, `project`), order, drops the cursor |
| AC-6 | route handler, `update` | `app/api/contributions/latest/route.spec.ts` | `200 { items }` with eight fields, `no-store`, no cursor, no cookie write |
| AC-6 | unit | `F/requests/get-latest-contributions.spec.ts` | each of the eight fields missing → `failed`; wrong type (`version` string, `weekFinalized` string, `goal.completed` missing, `project.archived` number) → `failed`; full body → `items`; `401` session → `session_ended`; network error → `failed` |
| AC-1, 2 | manual, deferred | `tests.md` → Deferred manual checks | spec "Deferred manual checks": 320, 360, 640 px, `en`/`uk`, 23 h 59 min + Finalized row; both-archived and Project-archived Goals; no horizontal page scroll, Delete fully visible; screenshot per locale and width |

## Checks

- Baseline: `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`; `pnpm format:check`;
  `node scripts/pattern-check.mjs --gate`.
- `pnpm --filter @archipelago/web build` (new client prop across the server boundary, `components.css`).
- `grep -rn "contribution-list/contribution-delete-action" apps/web/src` returns nothing.
- Read lint warnings of the changed files, not only the exit code.
