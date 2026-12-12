---
artifact_type: implementation_plan
story: US-05-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T16:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
---

# US-05-04-web — Plan

## Approach

A client card `GoalProgressHistory` reads the history with `usePagedList` over a new BFF `GET
/api/goals/[id]/progress-events`, modelled on the Goals List (`use-goal-list`, `get-goal-list-page`,
`goal-list-query`) and the Contributions adapter and route. The shared hook and type expose the last
page's `totalCount`; `focusRowLink` falls back to the row header. Two named formats go to
`features/i18n` (ADR-020). `LockBadge`/`FinalizedBadge` and `.split-row` become the one home of the
lock badge and the heading row. Fields, classes and strings are in spec "Design — web",
"Formatting" and "Strings"; this plan points to them. Nothing is read in the gate (ADR-019).

## Changes

Paths are under `apps/web/src/`; `gate/` = `features/goals/components/goal-details-gate/`.

| # | File | What and why | AC |
|---|---|---|---|
| 1 | modify `features/i18n/utils/format-date.ts` | `formatDateTime(locale: Locale, instant: string, timeZone: string): string` (spec "Formatting") | 1 |
| 2 | modify `features/i18n/utils/format-number.ts` | `formatSignedPercent(locale: Locale, value: number): string` (C3: "-5%" U+002D) | 1 |
| 3 | modify `features/i18n/index.ts` | export both | 1 |
| 4 | modify `features/i18n/messages/en.json`, `uk.json` | add `common.finalized`, `goals.details.history.*` (spec "Strings"); remove `contributions.list.finalized` | 1-4, 6 |
| 5 | modify `types/paged-list.ts` | `PagedListPage<T>` gains `totalCount?: number`; `PagedList<T>` gains `totalCount: number \| null` | 2 |
| 6 | modify `hooks/use-paged-list.ts` | return the last page's `totalCount` in the rows view, else `null` | 2 |
| 7 | modify `lib/utils/focus-row-link.ts` | focus the row's first `a`, else `th[scope="row"]`; JSDoc updated (F3: name kept, one importer) | 2 |
| 8 | modify `hooks/use-load-more-focus.ts` | JSDoc only | 2 |
| 9 | modify `styles/components.css` | add `.split-row` (spec "Shared changes") | 1, 2 |
| 10 | modify `features/contributions/components/contribution-range-total-gate/contribution-range-total.tsx` | `p.split-row.text-sm` instead of the literal class set | 1 |
| 11 | create `components/ui/lock-badge/index.tsx` | `LockBadge({ children }: LockBadgeProps)`; the one badge class set + `Lock` icon | 3 |
| 12 | create `components/ui/finalized-badge/index.tsx` | `'use client'`; `FinalizedBadge()` = `LockBadge` + `common.finalized` | 3 |
| 13 | modify `features/contributions/components/contribution-list/contribution-row-restriction.tsx` | `finalized` → `FinalizedBadge`; archived ones → `LockBadge`; look and text unchanged | 3 |
| 14 | modify `features/goals/types.ts` | `ProgressEvent`, `ProgressEventPage`, `ProgressEventPageOutcome` (`page`/`session_ended`/`failed`), `UseGoalProgressHistory` | 1-5 |
| 15 | modify `features/goals/constants.ts` | `GOAL_PROGRESS_EVENTS_QUERY_KEY`, `PROGRESS_HISTORY_TITLE_ID` | 1, 4 |
| 16 | create `features/goals/utils/goal-progress-events-query.ts` | `GoalProgressEventsReadError(kind)`, `goalProgressEventsQueryKey(goalId)`, `goalProgressEventsQueryOptions(goalId, redirectIfEnded)` | 2, 4, 5 |
| 17 | create `features/goals/requests/get-goal-progress-events-page.ts` | `getGoalProgressEventsPage(goalId, cursor, redirectIfEnded): Promise<ProgressEventPageOutcome>`; shape check incl. `totalCount`; never rejects | 2, 4, 5 |
| 18 | create `features/goals/hooks/use-goal-progress-history.ts` | `useGoalProgressHistory(goalId): UseGoalProgressHistory` (`view`, `events`, `loadMore`, `retry`, `rootRef`, `countText`); `focusKey: goalId` | 1-5 |
| 19 | create `gate/goal-progress-history-skeleton.tsx` | `GoalProgressHistorySkeleton()` | 4 |
| 20 | create `gate/goal-progress-history-table.tsx` | `GoalProgressHistoryTable({ events, locale })` (spec "Components", "Accessibility") | 1, 3, 6 |
| 21 | create `gate/goal-progress-history.tsx` | `'use client'` card: heading row, status count, four views, `LoadMore` | 1-4, 6 |
| 22 | modify `gate/goal-details.tsx` | render `<GoalProgressHistory key={goal.id} goalId={goal.id} />` between `GoalProgress` and `contributions` | 1 |
| 23 | modify `features/goals/components/goal-details-fallback/index.tsx` | fourth skeleton card between Progress and Contributions | 1 |
| 24 | create `lib/api/list-goal-progress-events.ts` | `server-only`; `listGoalProgressEvents(goalId: string, cursor?: string): Promise<Result<ProgressEventsPage>>` (spec "BFF and data") | 2, 5 |
| 25 | create `app/api/goals/[id]/progress-events/route.ts` | `GET(request, context)`; no session end, no cookie | 2, 5 |

`packages/api-client` already has `ListGoalProgressEventsData` and `GoalProgressEventPageResponseDto`:
nothing to regenerate.

## Impact

- `use-paged-list` (#5, #6): other lists get `totalCount: null`; their specs stay green.
- `focusRowLink` (#7): rows with a link keep it first; only a row with no `a` falls back.
- `contributions.list.finalized` is removed (#4); its users are #13 and `contribution-messages.spec.ts`
  (`update` row). Contribution specs that query "Finalized" go through `renderWithI18n`: unchanged.
- Setup only: `goal-details.spec.tsx` stubs `fetch` with a `200` page (F6: its `new QueryClient()`
  retries, so never stub a failure there).
- `GOAL_PROGRESS_EVENTS_QUERY_KEY` is apart from `GOAL_LIST_QUERY_KEY`: Goal edits and transitions
  never refetch it (R15). US-05-02-web invalidates it on save (F5).
- Unchanged: the page, `GoalDetailsGate`, `weekStart` (dropped in the adapter), the Contribution
  row's look.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 1 | React Compiler | no `useMemo`/`useCallback`; `countText` derived inline: #18 |
| 4 | URL filters | cursor is query state, not a URL param; `limit` fixed in the adapter, cursor via `parseListCursor`; no cursor in the key: #15-#17, #24, #25 |
| 5 | Context | no new Provider; queries default `retry: false` (D-03-42): #18, #21 |
| 6 | Suspense | read in the browser, not in a gate; the fallback card is static: #21, #23 |
| 7 | BFF errors | adapter `apiFailure` with `session_*` expected, route `bffErrorResponse`, client `401` via `redirectIfEnded` (D-03-41): #17, #24, #25 |
| 8 | File roles | one role per file; types in `types.ts`, constants in `constants.ts`, logic in hook/util/request; flat parts have one importer; `ui` parts in folders: #11-#25 |
| 9 | Styles | the badge class set and the heading-row class set get one home each, with every file that switches listed: #9-#13, #21; no raw colors |
| 9a | Interactive | semantic table, no clickable row, `LoadMore` reused, row header focused by script (`tabIndex={-1}`, `focus-ring`): #7, #20, #21 |
| 10 | Localization | `en` + `uk` for every string; formatting only in `features/i18n`: #1-#4, #20 |
| 11 | BFF session | `GET` only, no session state, no cookie: #25 |
| 12 | Tests | fixed instants; `server-only` mocked; int-spec stubs `fetch` to NestJS: matrix |

## Migration

None (no `app` or `bff` schema change).

## Decisions

- Reuse `usePagedList` (ADR-013, ADR-019, D-03-39); the only gap is `totalCount`, added as optional.
- Row-header focus fallback inside `focusRowLink`, not a per-list copy (C1; pattern 9a).
- `LockBadge` + `FinalizedBadge` in `components/ui`: a second feature needs the badge (apps/web
  AGENTS.md "Feature-based"; pattern 09).
- `formatDateTime`, `formatSignedPercent` as named styles (ADR-020).
- Next.js: `route.ts` with `GET` and `params` as a promise, per
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`
  ("Route Context Helper", "Dynamic Route Segments"). No other Next.js API or flag.
- No new library, no ADR (context "Needs an ADR": none).

## AC → test matrix

`update` = an existing test whose expectation changes. Paths under `apps/web/src/`.

| AC | Level | Test file | Cases |
|---|---|---|---|
| 1 | unit | `features/i18n/utils/format-date.spec.ts` | `formatDateTime`: Kyiv and New York, en and uk, literal strings of spec; plain spaces |
| 1 | unit | `features/i18n/utils/format-number.spec.ts` | `formatSignedPercent`: 7, -5 (U+002D), 0, 100, -100, both locales |
| 1 | unit | `features/i18n/utils/intl-scan.spec.ts` | stays green |
| 1, 6 | unit | `features/i18n/utils/history-strings.spec.ts` | every `history.*` and `common.finalized` key in `en` and `uk`, literal copy |
| 3 | unit `update` | `features/i18n/utils/contribution-messages.spec.ts` | `list.finalized` case → `common.finalized` |
| 2 | unit | `hooks/use-paged-list.spec.tsx` | last page's `totalCount` after Load more; `null` when absent; `null` in loading/error/none |
| 2 | unit | `lib/utils/focus-row-link.spec.ts` | link first; row header when no link; missing row; focus lands on the `th` |
| 3 | component | `components/ui/lock-badge/index.spec.tsx`, `components/ui/finalized-badge/index.spec.tsx` | children, `aria-hidden` icon; "Finalized"/"Фіналізовано" |
| 3 | component | `features/contributions/components/contribution-list/contribution-row-restriction.spec.tsx` | no edit; four badges stay green |
| 1 | unit | `features/goals/utils/goal-progress-events-query.spec.ts` | key has goal id, no cursor; next param is `nextCursor`; non-page outcome throws with its kind |
| 2, 4, 5 | unit | `features/goals/requests/get-goal-progress-events-page.spec.ts` | encoded id; `?cursor=` after page 1 only; 200 → page with `totalCount`; bad item field, missing or string `totalCount` → `failed`; 401 accepted → `session_ended`; 401 refused, 500, network, bad JSON → `failed` |
| 1-5 | unit | `features/goals/hooks/use-goal-progress-history.spec.tsx` | loading; "Showing 10 of 14"; "3 of 3"; Load more → 14 of 14, `loadMore` null; empty → none, no count; page-1 failure → error, Try again refetches; Load more failure keeps rows (`failed`); ended session → loading, redirect once; one fetch per failure |
| 1-4, 6 | component | `gate/goal-progress-history.spec.tsx` | AC-1: named section and table, columns, `<time datetime>` row header, "65% → 72%" with sr-only from/to, "+7%", "-5%", Note, "—", no row link/button; AC-2: pending, failed line + Try again, absent after last page, focus on row-11 header when it was on Load more, polite status; AC-3: badge on the finalized Event only, no whole-history label; AC-4: empty (no action, no count), skeleton + sr-only "Loading…", Error block + Try again; AC-5: ended session shows no Error; AC-6: `en` and `uk` |
| 1, 6 | component | `gate/goal-progress-history-table.spec.tsx` | Change `sm`, Note `lg` hidden classes; below-`sm` Note and Change lines with sr-only "Change:"; Event timezone differs from the browser's; long Note wraps |
| 4 | component | `gate/goal-progress-history-skeleton.spec.tsx` | `aria-hidden` table, 3 skeleton rows, polite sr-only status |
| 1, 6 | component | `gate/goal-details.spec.tsx` | card order Details, Progress, Progress History, Contributions; same card for Active, Completed, Archived, project archived, both archived (setup: `fetch` stub) |
| 1 | component `update` | `features/goals/components/goal-details-fallback/index.spec.tsx` | "draws four cards" (4 `.card`, 4 `.card.section-card`) |
| 1 | unit | `features/contributions/components/contribution-range-total-gate/*.spec.tsx` | no edit; stays green |
| 2, 5 | unit | `lib/api/list-goal-progress-events.spec.ts` | URL with encoded id and `limit=10[&cursor]`; bearer; `weekStart` dropped; bad shape → `unexpected`; 401 `session_invalid`/`session_expired` and 400 with `cursor` pass; 403, 404, 5xx, timeout → `unexpected`; no logging |
| 2, 5 | route | `app/api/goals/[id]/progress-events/route.spec.ts` | 200 + `no-store`; empty or repeated `cursor` → 400 without NestJS; `limit` ignored; failure → `bffErrorResponse`; 401 sets no cookie; throw → unexpected |
| 5 | route int | `app/api/goals/[id]/progress-events/route.int-spec.ts` | NestJS `401` → `401 { code }`, `bff.session` row kept |
| 6 | manual | `tests.md` | 320 px: no horizontal scroll, Change and Note under their cells; keyboard Load more → focus ring on the row-11 header in Chrome, Firefox, Safari; evidence at acceptance (D-05-06) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up` and `apps/web/.env`).
- `pnpm format:check`; `node scripts/pattern-check.mjs --width`; `pnpm --filter @archipelago/web build`.
