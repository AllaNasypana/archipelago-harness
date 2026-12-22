---
artifact_type: implementation_plan
story: US-06-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T09:48:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
---

# US-06-10-web — Plan

## Approach

The spec is built as written. A server-only adapter reads the versions list; the gate's History
branch renders it through one client component (`VersionHistory`) that owns only the open/closed
disclosure, with each snapshot passed in as a server-rendered `PlanTable` node (spec → Route). The
Plan tab's `PlanTable` is reused through three optional props, so the Plan tab does not change.
Existing rows (`PlanVersionBadges`, `WeekTabHeading`) change only by extraction or an optional prop.
No new library, route, handler or query cache (ADR-019).

## Changes

Paths below are under `apps/web/src/`; `G` = `features/focus/components/week-tab-gate/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/api/get-weekly-plan.ts` (modify) | `export` `isRecord` and `toGoal` (spec Open points; no helper file for two adapters); nothing else | AC-1, AC-2 |
| 2 | `lib/api/list-weekly-plan-versions.ts` (create, `server-only`) | Types `PlanHistoryItem`, `PlanHistory` (spec → Components); `toHistory(body: unknown): PlanHistory \| null` (`timeZone` non-empty string, `items` array, each item: integer `number` >= 1, string `confirmedAt`, boolean `original` / `current` / `needsReview`, integer totals, `goals` all via `toGoal`; drops the extra api fields); `listWeeklyPlanVersions(week: string): Promise<Result<PlanHistory>>` shaped on `getWeeklyPlan` (path const `satisfies ListWeeklyPlanVersionsData['url']`) | AC-1, AC-2, AC-6 |
| 3 | `test/fixtures/weekly-plan.ts` (modify) | add `planHistoryItem(overrides?: Partial<PlanHistoryItem>)` (version-1 defaults: `number: 1`, `original: true`, `current: true`, goals of `planVersion()`) and `planHistory(overrides?: Partial<PlanHistory>): PlanHistory` (`timeZone: 'UTC'`, one item) | tests |
| 4 | `features/focus/utils/require-plan-history.ts` (create, `server-only`) | `requirePlanHistory(locale: Locale, week: string): Promise<PlanHistory \| null>`, same body as `requireWeeklyPlan` | AC-6 |
| 5 | `features/focus/constants.ts` (modify) | `VERSION_SNAPSHOT_ID`, `VERSION_SNAPSHOT_TITLE_ID` | AC-2, AC-3 |
| 6 | `features/focus/types.ts` (modify) | `VersionHistoryRow = { item: PlanHistoryItem; snapshot: ReactNode }`; `UseVersionSnapshot` return type (`openNumber`, `headingRef`, `toggle`) | AC-2, AC-3 |
| 7 | `features/focus/hooks/use-version-snapshot.ts` (create) | `useVersionSnapshot(): UseVersionSnapshot`: `openNumber` state; `toggle(n)` closes when `n` is open, else opens `n`; after an open, focuses `headingRef` once it renders (an effect keyed on `openNumber`; `useMountEffect` does not fit, so the focus uses the existing pattern of `use-lost-focus.ts`, read it first); after Hide the click already left the focus on the button | AC-2, AC-3 |
| 8 | `G/needs-review-badge.tsx` (create, no hook, no directive) | `NeedsReviewBadge({ label }: { label: string })`: the `badge badge-warning` + `TriangleAlert` markup moved from row 9 | AC-1 |
| 9 | `G/plan-version-badges.tsx` (modify) | renders `NeedsReviewBadge label={text.needsReview}`; output unchanged | existing |
| 10 | `G/week-tab-heading.tsx` (modify) | optional `count?: ReactNode`; when set the heading row uses `split-row` and shows it on the right; without it unchanged | AC-1 |
| 11 | `G/plan-table.tsx` (modify) | `plan` prop narrowed to `Pick<PlanVersion, 'goals' \| 'totalPlannedAttention' \| 'unallocated' \| 'needsReview'>`; optional `labelledBy` (default `WEEK_TAB_TITLE_ID`); optional `isSnapshot`: "Not allocated" keys on `unallocated > 0` instead of `needsReview` | AC-2 |
| 12 | `G/version-history.tsx` (create, `'use client'`) | `VersionHistory({ timeZone, rows }: VersionHistoryProps)`: table, View/Hide buttons, always-rendered `#version-snapshot` region (`hidden` while closed), one `useVersionSnapshot()` call; text from `useI18n`; `formatDateTime`, `formatInteger`, `formatPercent`, `formatPlural`; markup per spec → `VersionHistory` table | AC-1, AC-2, AC-3 |
| 13 | `G/history-empty.tsx` (create, server) | `HistoryEmpty({ locale, planHref }: { locale: Locale; planHref: string \| null })`: `StateBlock inline` + `WeekMarkedLink mark="tab"` per spec | AC-4, AC-5 |
| 14 | `G/index.tsx` (modify) | History branch: `requirePlanHistory` only when `view !== null && tab === 'history'`; Load error on `null`; empty → `HistoryEmpty` by `weekBadgeKind`; else `WeekTabHeading count` + `VersionHistory key={view.weekStart}` with a `PlanTable isSnapshot labelledBy` node per item. The Plan and Comparison paths and `isBeyond` untouched. Add the History pieces as a small local helper in the file only if `WeekTabGate` would pass ~80 lines, else a flat `history-card.tsx` part (server) | AC-1..AC-6 |
| 15 | `features/i18n/messages/en.json`, `uk.json` (modify) | `focus.history.*` per spec → Strings (en + uk, plural forms per locale); `messages.spec.ts` already compares key sets | all |

`index.ts` of the feature is not touched (spec → Components). Generated `packages/api-client` already
holds `ListWeeklyPlanVersionsData` (no regeneration).

## Impact

- `PlanTable`, `PlanVersionBadges`, `WeekTabHeading`: rendered output on the Plan tab is identical;
  `plan-table.spec.tsx`, `plan-version-badges.spec.tsx` and `week-tab-heading.spec.tsx` keep their
  expectations (no `update` rows). `plan-version-badges.spec.tsx` "shows the Needs Review badge with a
  hidden icon in %s (AC-2)" is the guard for the extraction.
- `get-weekly-plan.spec.ts` unaffected (two added exports).
- `week-tab-gate/index.spec.tsx` needs setup only: a `vi.mock` of `../../utils/require-plan-history`;
  today's history-tab cases (if any assert a bare heading) must be checked by TEST_FIRST; any whose
  expectation conflicts is an `update` row (none found: the `HEADINGS.history` case only reads the
  heading, which stays).
- A Current item of a current week can carry `needsReview` at 100%: badge without reason until
  US-06-20-web (spec Open points); no change here.
- Keyboard and 320 px checks are deferred (matrix).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | React Compiler | no manual `useMemo` / `useCallback`; derived values inline: #7, #12 |
| 06 | Suspense | gate stays inside the page's existing `<Suspense>`; the versions read is awaited in the gate, not in the page: #14 |
| 07 | BFF errors | no route handler; the adapter returns `Result` via `apiFailure` / `unexpectedFailure`, `401` via `redirectIfSessionEnded`, other codes to `WeekLoadError`: #2, #4, #14 |
| 08 | File roles | adapter in `lib/api`; server util `utils/`; hook `hooks/` (no JSX); types in `types.ts`, constants in `constants.ts`; new parts flat in `week-tab-gate/` because only `index.tsx` imports them (`NeedsReviewBadge`: `plan-version-badges` and `version-history`, same folder); a component holds one hook call: #2-#14 |
| 09 | Styles | no new class; reuse `split-row`, `data-table*`, `badge-*`, `icon-link`, `link`, `focus-ring`, `numeric`; the Needs Review markup used twice gets one home (#8); the heading-with-figure uses `split-row`: #8, #10, #12 |
| 09a | Interactive elements | View/Hide is a `<button type="button">` with `aria-expanded` / `aria-controls`, Go to Plan a link; sr-only names: #12, #13 |
| 10 | Localization | every string via `focus.history.*` in en + uk; dates, numbers, plurals through the i18n formatters; no hard-coded text: #12, #13, #15 |
| 12 | Tests | specs beside files; component specs wrap `TestProviders`; fixtures in `test/fixtures/`; adapter spec in `// @vitest-environment node` like `get-weekly-plan.spec.ts`: #3 and matrix |

## Migration

None (no `bff` schema change).

## Decisions

| Decision | Choice and why |
| --- | --- |
| Where the list is read | Server gate, no TanStack Query (ADR-019, Accepted); the disclosure needs no data call because snapshots arrive in the first response |
| Snapshot delivery | Server-rendered `ReactNode` props interleaved into a Client Component (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`, "Interleaving Server and Client Components"; `.../03-api-reference/01-directives/use-client.md`, serializable props); avoids shipping `PlanTable` to the client |
| `isRecord` / `toGoal` sharing | Export from `get-weekly-plan.ts` (one importer) rather than a new helper file; revisit at a third adapter |
| Heading focus after View | An effect inside the hook keyed on `openNumber` (the node exists only after the render that opens it); no `flushSync` |
| Week-kind logic | `weekBadgeKind(view)` only (ADR-014); nothing computes a week |
| Dates / plurals | `formatDateTime` with the response `timeZone` (ADR-006), `formatPlural` (ADR-020) |
| No library added | none needed |

## AC → test matrix

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| adapter | unit | `lib/api/list-weekly-plan-versions.spec.ts` | 200: encoded week, `Bearer`, `no-store`, signal, order kept, no `needsReviewReasons` / `causesNeedsReview` / `version` keys; `toHistory` null for missing `timeZone`, `number` 0, non-boolean `original`, bad Goal; `items: []` valid; 400 with `fields`; two 401 codes kept; 500, abort, thrown fetch -> unexpected; no token -> no fetch |
| AC-6 | unit | `features/focus/utils/require-plan-history.spec.ts` | ok -> data; both `session_*` -> redirect called; other -> `null` |
| AC-1 | component | `G/version-history.spec.tsx` | en + uk: table named by the heading id; rows in given order; Original + Current on one version; `formatDateTime` in the given zone in the cell and the below-`sm` line; goals count and total in cells and the below-`md` line; Needs Review in Total cell and line only when `needsReview` (one at 100% included) |
| AC-1 | component | `G/index.spec.tsx` (gate) | `tab=history` en + uk: heading "Version History" / "Історія версій"; count "1 version", "2 versions"; uk 1 / 2 / 5 plural; gate passes `key` and rows |
| AC-2 | component | `G/version-history.spec.tsx` | View: `h3` "Version 2 — read-only snapshot" focused; snapshot table named by it; Goal links in order; archived Goal badge; "Hide version 2" `aria-expanded="true"`; no button other than View/Hide |
| AC-2 | component | `G/plan-table.spec.tsx` | `isSnapshot`: "Not allocated" for `unallocated: 15`, absent for `0` with `needsReview: true`; `labelledBy` names the table; existing Plan cases hold |
| AC-3 | component | `G/version-history.spec.tsx` | Hide closes, `aria-expanded="false"`, focus stays on the button; View on another row: one snapshot, focus on new heading; `aria-controls` resolves and the region is `not.toBeVisible()` before View and after Hide |
| AC-3 | hook | `features/focus/hooks/use-version-snapshot.spec.tsx` | toggle open / same row closes / other row switches; `headingRef` set after open |
| AC-4 | component | `G/index.spec.tsx` | empty items, `current` / `future` / `beyond`: "No confirmed plan", text, link "Go to Plan" to `/<locale>/weekly-focus?week=<weekStart>`; no beyond Plan block |
| AC-5 | component | `G/index.spec.tsx` | empty items, `past` and `finalized`: past text, no link |
| AC-6 | component | `G/index.spec.tsx` | `requirePlanHistory` -> `null`: heading + load-error; `view === null`: load-error, no versions read; `tab=plan` / `comparison`: `requirePlanHistory` not called |
| AC-4, AC-5 | component | `G/history-empty.spec.tsx` | both variants, en + uk, `planHref` present / `null` |
| extraction | component | `G/plan-version-badges.spec.tsx` (unchanged) + `G/needs-review-badge.spec.tsx` | badge text en + uk, icon `aria-hidden` |
| heading count | component | `G/week-tab-heading.spec.tsx` | `count` beside the one `h2`; without it as before |
| strings | unit | `features/i18n/utils/messages.spec.ts` | `focus.history` keys equal in both files; plural categories per locale |
| keyboard, focus moves, Go to Plan tab focus, 320 / 360 px | manual, deferred | `docs/runbooks/keyboard-verification.md` | Tab reaches Goal links and View/Hide; Enter/Space toggle; focus lands on heading; no horizontal scroll at 320 px (AC-1..AC-4) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` first, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm exec prettier --check` on the changed files; `node scripts/pattern-check.mjs --gate`.
