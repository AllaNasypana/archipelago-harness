---
artifact_type: implementation_plan
story: US-06-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T10:45:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
---

# US-06-11-web — Plan

## Approach

The spec is built as written. A server-only adapter reads `GET /analytics/weeks/{week}/attention`;
`requireWeekAttention` hands it to the gate only on the Comparison tab. The gate renders a server
`ComparisonBody`, which passes the already-rendered body of each compared version (table or No
Actual Data) as a `ReactNode` to one client leaf, `WeekComparison`; that leaf owns only the
Current/Original choice (`useComparedVersion`). The rounding Tooltip is a second small client leaf
with its own hook. `formatShare` joins `features/i18n`; `pillVariants` is extracted from
`PillLink` so `PillButton` shares its look. No new dependency, route, BFF handler or query.

## Changes

Order: api types → utils → hooks → components → gate. `(T)` = written by TEST_FIRST, not IMPLEMENTATION.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/lib/api/get-week-attention.ts` (create, `server-only`) | Types `WeekAttention`, `VersionAttention`, `AttentionGoal`, `AttentionPlannedGoal` (spec → Components); `getWeekAttention(week: string): Promise<Result<WeekAttention>>` after `list-weekly-plan-versions.ts` (path `satisfies GetWeekAttentionData['url']`, `getLiveAccessToken`, `no-store`, `API_TIMEOUT_MS`, `apiFailure` with both `401` codes and `fields: ['week']`, `unexpectedFailure`); exported `toWeekAttention(body: unknown): WeekAttention \| null` is the shape guard (spec → shape guard); maps only the listed fields | 1, 3, 5, 6 |
| 2 | `src/features/focus/utils/require-week-attention.ts` (create, `server-only`) | `requireWeekAttention(locale: Locale, week: string): Promise<WeekAttention \| null>` as `requirePlanHistory` | 6 |
| 3 | `src/features/focus/utils/planned-total-of.ts` (create) | `plannedTotalOf(goals: { plannedAttention: number }[]): number` | 1 |
| 4 | `src/features/focus/utils/plan-tab-href.ts` (create) | `planTabHref(locale: Locale, view: WeekView): string \| null`: `null` on `past`/`finalized` (`weekBadgeKind`), else `weeklyFocusHref(locale, { week: view.weekStart, tab: 'plan' })`; moved out of `HistoryBody` | 6 |
| 5 | `src/features/focus/utils/plan-goal-state.ts` (modify) | Parameter `Pick<PlanGoal, 'project' \| 'archived' \| 'completed'>`; behaviour unchanged | 1 |
| 6 | `src/features/i18n/utils/plain-spaces.ts` (create) + `format-date.ts` (modify) | Move the private `plainSpaces` of `format-date.ts` here (`plainSpaces(text: string): string`); `format-date.ts` imports it, output unchanged; second real use is #7 | 3 |
| 7 | `src/features/i18n/utils/format-number.ts` (modify) + `src/features/i18n/index.ts` | `formatShare(locale: Locale, value: number): string`: 0–100, `style: 'percent'`, min and max fraction digits 1 through `LOCALE_TAGS`; `0 < value < 0.05` → `"<" + formatShare(locale, 0.1)`; `plainSpaces` on the result; export from `index.ts`. If the vectors of Tests (0.05 → "0.1%") fail on float rounding, the implementor fixes the rounding, not the vector | 3 |
| 8 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | `focus.comparison.*`: the 15 keys of spec → Strings, same key structure in both (`Messages` is `typeof en`) | 1–6 |
| 9 | `src/styles/pill-variants.ts` (create) | `pillVariants({ selected: boolean })` (`cva`): the class string now inline in `PillLink`, byte for byte | 2 |
| 10 | `src/components/ui/pill-link/index.tsx` (modify) | `cn(pillVariants({ selected }))`; rendered classes unchanged | 2 |
| 11 | `src/components/ui/pill-button/index.tsx` (create, client) | `PillButton({ pressed, onClick, children })`: `<button type="button" aria-pressed>` with `pillVariants({ selected: pressed })`; `PillButtonProps` next to it | 2 |
| 12 | `src/features/focus/types.ts` (modify) | `ComparedVersion = { number: number; body: ReactNode }`, `UseComparedVersion = { isOriginal: boolean; select: (isOriginal: boolean) => void }`, `UseTapTooltip = { open: boolean; onOpenChange: (open: boolean) => void; triggerProps: { onPointerDown: PointerEventHandler; onClick: MouseEventHandler } }` | 2, 4 |
| 13 | `src/features/focus/hooks/use-compared-version.ts` (create) | `useComparedVersion(): UseComparedVersion`, `useState(false)`; `select` sets it | 2 |
| 14 | `src/features/focus/hooks/use-tap-tooltip.ts` (create) | `useTapTooltip(): UseTapTooltip` (mechanism: Decisions) | 4 |
| 15 | `week-tab-gate/plan-goal-cell.tsx` (create), `plan-table.tsx` (modify) | `PlanGoalCell({ goal, locale, children })`: the Goal `th scope="row"` of `PlanTable` (link with `wrap-anywhere`, `GoalStateBadge` from `planGoalState`, Project `data-table-meta wrap-anywhere`), then `children`; `PlanTable` uses it, markup unchanged. Two importers in one folder: flat | 1, 7 |
| 16 | `week-tab-gate/actual-cell.tsx` (create, server) | `ActualCell({ locale, share, minutes })`: `formatShare` text (`numeric font-medium`), `ProgressBar size="sm"` with `hidden md:block`, `formatDuration` in `data-table-figures` | 1, 3, 7 |
| 17 | `week-tab-gate/rounding-info.tsx` (create, client) | `RoundingInfo()`: own `TooltipProvider` > `TooltipRoot open onOpenChange` > `TooltipTrigger asChild` `Button type="button" variant="ghost" size="icon"` with `{...triggerProps}`, `aria-label` "About rounding", `Info` `aria-hidden` > `TooltipContent`; texts from `useI18n` | 4 |
| 18 | `week-tab-gate/comparison-table.tsx` (create, server) | `ComparisonTable({ locale, version, trackedMinutes })`: description `p`, `card data-table-card` > `table.data-table` `aria-labelledby={WEEK_TAB_TITLE_ID}`; rows, Unplanned row and Total (`plannedTotalOf`, constant "100.0%", `RoundingInfo`) per AC-1, AC-7; uses #15, #16 | 1–3, 7 |
| 19 | `week-tab-gate/no-actual-data.tsx` (create, server) | `NoActualData({ locale, isCurrent })` per spec | 5 |
| 20 | `week-tab-gate/no-plan-block.tsx` (create; replaces `history-empty.tsx`, which is deleted) | `NoPlanBlock({ locale, tab: 'history' \| 'comparison', planHref: string \| null })`: `History` / `ChartNoAxesColumn` icon; text `history.noPlan.text` (history) or `comparison.noPlanText` when `planHref`, else `history.noPlan.pastText`; `WeekMarkedLink mark="tab"` as today | 6 |
| 21 | `week-tab-gate/history-body.tsx` (modify) | `planTabHref` and `NoPlanBlock tab="history"` | 6 |
| 22 | `week-tab-gate/week-comparison.tsx` (create, client) | `WeekComparison({ title, current, original }: { title: string; current: ComparedVersion; original: ComparedVersion \| null })`: `WeekTabHeading` with the pill `div role="group"` (`aria-label` `versionGroup`, `flex flex-wrap gap-2`) when `original`, then the selected `body`; `useComparedVersion` | 2 |
| 23 | `week-tab-gate/comparison-body.tsx` (create, server) | `ComparisonBody({ locale, view, attention, title })` per spec → Components (`current === null` → heading + `NoPlanBlock tab="comparison"` with `planTabHref`; else `WeekComparison key={view.weekStart}`; body = `NoActualData isCurrent={weekBadgeKind(view) === 'current'}` when `trackedMinutes === 0`, else `ComparisonTable`; `original` passed only when its `version` differs) | 1–6 |
| 24 | `week-tab-gate/index.tsx` (modify) | Read `requireWeekAttention(locale, view.weekStart)` only when `view !== null && tab === 'comparison'`; the final `WeekTabHeading` branch is skipped when it succeeded; Load error condition gains "Comparison and read `null`"; render `ComparisonBody` | 1, 6 |
| 25 | `src/test/fixtures/week-attention.ts` (T, create) | `attentionGoal`, `attentionPlannedGoal`, `versionAttention`, `weekAttention` (defaults: two Goals planned 60/40, 100 tracked minutes, `original` equal to `current`, version 1) | tests |
| 26 | `src/features/focus/components/week-tab-gate/history-empty.spec.tsx` (T, rename) | Moves to `no-plan-block.spec.tsx`; see matrix `update` | 6 |

## Impact

- Existing gate specs (`week-tab-gate/index.spec.tsx`) that render `tab=comparison`: lines ~79
  ("heading only in %s"), ~138 (beyond, Comparison), ~419, ~474 ("reads no plan on the %s tab"),
  ~753 and ~810 ("reads no versions on the %s tab"). New **setup only**: `vi.mock` of
  `require-week-attention` and, in `beforeEach`, a no-plan read (`current: null`) so that one `h2`,
  no `load-error`, no table and no button hold unchanged. Expectations do not change.
- `history-empty.spec.tsx` and the History no-plan cases of the gate spec (lines ~910–998): the
  DOM they assert is unchanged; only the component name and the `tab="history"` prop move.
- `plan-table.spec.tsx`, `pill-link` spec, `plan-goal-state.spec.ts`, `format-date.spec.ts`: unchanged and must stay green.
- `PlanTable`, `PillLink`, `format-date.ts`, History output: markup and classes unchanged.
- `docs/architecture/module-map.md` web row and the promotion candidates (pattern 9
  `pillVariants`/`PillButton`, pattern 10 `formatShare`) are HUMAN_ACCEPTANCE work, not a Changes row.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No `useMemo`/`useCallback`; hooks hold plain state and refs (#13, #14) |
| 6 | Suspense | Page and its `<Suspense>` untouched; only the gate reads, no new `await` outside it (#24) |
| 7 | BFF errors | `apiFailure` with the two `401` codes, never throws or logs; a read failure is the Load error block, no toast (#1, #2, #24) |
| 8 | File roles | Types in `types.ts` (#12); hooks have no JSX (#13, #14); pure helpers in `utils/` (#3, #4, #6); components render and call one hook (#17, #22); `PillButton` is a `components/ui` folder with `index.tsx` + spec (#11); single-folder components sit flat in `week-tab-gate/` (#15–#23) |
| 9 | Styles | `pillVariants` has one home in `src/styles` (#9, #10, #11); `data-table*`, `numeric`, `wrap-anywhere`, `icon-link`, `link` reused, no new class set (#15, #16, #18, #19) |
| 9a | Interactive elements | Info button from `buttonVariants` via `Button` (`ghost`, `icon`); pills override it by C2 through `pillVariants` (#11, #17) |
| 10 | Localization | `formatShare` is a named style of `features/i18n` with plain spaces and en/uk spec; every string `en` + `uk`, no `Intl` outside `features/i18n` (#6–#8, #16) |
| 12 | Tests | `next/navigation` mocked; `userEvent` for pointer/focus; jsdom proves logic, ring and touch stay deferred (matrix) |

## Decisions

- **Tap Tooltip mechanism (#14, #17).** The Tooltip is controlled: `open`/`onOpenChange` go to
  `TooltipRoot`, so Radix keeps hover, focus, blur and Escape. The hook returns two extra
  trigger handlers. `onPointerDown` stores the `open` of the render before the press in a ref.
  `onClick` takes `before = ref ?? open`, clears the ref, calls `onOpenChange(!before)` and
  `event.preventDefault()`, which makes Radix skip its own `onClose` (`composeEventHandlers`,
  `@radix-ui/react-tooltip` 1.4.3 `dist/index.mjs` → `TooltipTrigger`: `pointerdown` closes an
  open one and suppresses the next `focus`; `click` closes). Result: a mouse press on a hovered
  (open) Tooltip closes it; a tap (no hover, focus suppressed) opens it; a keyboard Enter/Space
  (no pointerdown) toggles the current state. The handlers are not `useCallback`ed (pattern 1).
  Rejected: forking `TooltipTrigger`, or a `Popover` (a second primitive; C3 asks for the shared Tooltip).
- **`TooltipProvider` inside `RoundingInfo`** (#17): only `app-sidebar.tsx` mounts one, and the
  Weekly Focus page is not under it; a local provider is the least change.
- **Both versions rendered on the server** (#23): the toggle never re-fetches (R1, ADR-019 Server gate)
  and `WeekComparison` stays a thin client leaf. Cited:
  `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`
  → Interleaving Server and Client Components; `.../03-api-reference/02-components/link.md` → `href`
  (Goal links as `PlanTable`). No other Next.js API, file convention or flag is used.
- **`plainSpaces` extraction** (#6): the second caller makes it shared; duplicating it would let the two drift.
- No library, no ADR needed; no new project-wide convention.

## AC → test matrix

All paths under `apps/web/`; `wt/` = `src/features/focus/components/week-tab-gate/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1, 3, 5, 6 | unit | `src/lib/api/get-week-attention.spec.ts` | path, `Authorization`, `no-store`, timeout; mapped body with `null` versions and `null` shares; `401` both codes, `400` week, `500`, thrown `fetch`; bad bodies (one version `null`, `actual` string, `actual` `null` with tracked > 0, `minutes` −1 and 1.5, `version` 0); never throws |
| 6 | unit | `src/features/focus/utils/require-week-attention.spec.ts` | data; session code → redirect; other failure → `null` |
| 1 | unit | `src/features/focus/utils/planned-total-of.spec.ts` | sums 60+40; empty → 0; stored sum below 100 |
| 6 | unit | `src/features/focus/utils/plan-tab-href.spec.ts` | `null` on past and finalized; Plan href (en, uk) on current, future |
| 1 | unit | `src/features/focus/utils/plan-goal-state.spec.ts` | added case: an attention Goal; same order project-archived → archived → completed |
| 3 | unit | `src/features/i18n/utils/format-number.spec.ts` | `formatShare` en/uk: 33.333, 0, 0.049, 0.05, 99.96, 100; no U+00A0/U+202F |
| 1–6 | unit | `src/features/i18n/messages/comparison-strings.spec.ts` | all 15 `focus.comparison` keys, en and uk |
| 2 | unit | `src/features/focus/hooks/use-compared-version.spec.tsx` | false at mount; select(true), select(false) |
| 4 | unit | `src/features/focus/hooks/use-tap-tooltip.spec.tsx` | tap (pointerdown + click) from closed opens; mouse press from open closes; keyboard click toggles; stale ref after a keyboard click not reused |
| 2 | component | `src/components/ui/pill-button/index.spec.tsx` | `button type="button"`, `aria-pressed` true/false, onClick, fill and weight differ when pressed |
| 2 | component | `src/components/ui/pill-link/index.spec.tsx` (existing, unchanged) | "marks the selected pill by fill and weight, not colour alone (AC-1, NFR-005)" stays green |
| 1, 3, 7 | component | `wt/comparison-table.spec.tsx` | rows en/uk: columns, order, link href, badge, Project, Planned, Actual and time, description number; Unplanned always last, "—" + sr-only, outside links with share · time, all-planned line with 0.0% and 0 min; Total = sum, "100.0%", `formatDuration`; three equal shares "33.3%" each; "<0.1%"; planned Goal 0 min "0.0%"; AC-7 classes (`hidden sm:table-cell`, `sm:hidden` lines on rows and Total, bar `hidden md:block`, `wrap-anywhere` on Goal link, Project line, outside links, Unplanned label) |
| 1 | component | `wt/plan-table.spec.tsx` (existing, unchanged) | green after `PlanGoalCell` extraction |
| 4 | component | `wt/rounding-info.spec.tsx` | hover and focus open `role="tooltip"`; click opens, second click closes; Escape closes, focus on button; `aria-describedby` while open; focus-opened then Tab away; click-opened then Tab away: no tooltip, no `aria-describedby` |
| 2 | component | `wt/week-comparison.spec.tsx` | group name; Current pressed first; click Original → Original body, `aria-pressed` moved, focus stays; click again → no change; `push`/`replace` not called and `window.location.href` unchanged; no pills when `original` is `null`; new `key` → Current |
| 5 | component | `wt/no-actual-data.spec.tsx` | texts en/uk; link to `/en/contributions` on current only; none on future, past |
| 6 | component | `wt/no-plan-block.spec.tsx` | `update`: the cases of `history-empty.spec.tsx` ("HistoryEmpty (US-06-10-web AC-4, AC-5)") moved, `NoPlanBlock tab="history"`, expectations unchanged; new: `tab="comparison"` chart icon, text, Go to Plan link, past text without link |
| 1–7 | component | `wt/index.spec.tsx` (gate) | reads once with locale and `view.weekStart` on Comparison (beyond too), never on Plan, History, `view` `null`; past and past + finalized show the table (R11); Load error: one `h2`, `load-error`, no group, no table; no plan on current/future/beyond/past (AC-6); No Actual Data keeps pills when versions differ (AC-5); redirect propagates; `trackedMinutes === 0` and `current === null` precedence |
| 7 | manual, deferred | US-06-16-ops | 320 px, current week with three Goals, long names, two outside Goals, Original and Current: page `scrollWidth` ≤ viewport; screenshot |
| 2, 4 | manual, deferred | US-06-16-ops | Tab reaches pills, outside-Goal links, "About rounding" with a visible ring; Space toggles a pill; focus opens the Tooltip, Esc closes; tap toggles on a touch device |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` first, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm exec prettier --check` on the changed files; `node scripts/pattern-check.mjs --gate`.
- `pnpm --filter @archipelago/web build` once (server/client boundary of #22–#23 and the `server-only` files).
