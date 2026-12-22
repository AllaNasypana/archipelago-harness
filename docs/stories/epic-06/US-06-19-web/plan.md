---
artifact_type: implementation_plan
story: US-06-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T14:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-19-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
---

# US-06-19-web — Plan

Paths are under `apps/web/src/`; `f/` = `features/focus/`, `ui/dp/` = `components/ui/date-picker/`.
Spec sections are cited, not repeated (Route, Focus after a change, Components, Strings).

## Approach

One new feature `focus` renders the page frame from reads in `server-only` gates. A single
`requireWeekView(locale, week, tab)` (`React.cache`) resolves the URL week (spec → Route table),
redirects itself, and returns a `WeekView` or `null`; the badge, control, banner and tab gates
share that one read. Week and tab links are `GuardedLink`s; a pending mark in module state
(`pending-week-focus`) plus one hook `useWeekFocus(kinds, key)` puts the focus back on the
control used once the new week renders (spec → Focus table). The week calendar is two optional
props (`week`, `footer`) on the shared `DatePicker`, so existing date fields keep their path.
No BFF route, server action or new dependency: the state is read-only and in the URL.

## Changes

Order: api adapter → types → schemas → utils → hooks → shared UI → components → messages/styles → route.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/api/get-week-planning-state.ts` (create) | `getWeekPlanningState(week: string): Promise<Result<PlanningState>>`, `export type PlanningState`; copy of `get-week-of.ts` shape: `server-only`, bearer, `no-store`, `AbortSignal.timeout`, `apiFailure` expects `400 validation_failed` (`week`) and `401 session_*`; 200 shape-checked with `isDateShape` and `typeof boolean`/`kind` set, neighbours date or `null`; `timeZone` dropped. URL `satisfies GetWeekPlanningStateData['url']` | 1, 2, 7 |
| 2 | `f/types.ts` (create) | `WeeklyFocusTab = 'plan' \| 'comparison' \| 'history'`; `WeekBadgeKind = 'current' \| 'future' \| 'beyond' \| 'past' \| 'finalized'`; `WeekFocusMark = 'previous' \| 'next' \| 'range' \| 'current' \| 'tab'`; `WeekView = { today: string } & Omit<PlanningState, 'timeZone'>`; `WeekGateProps = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string \| string[] \| undefined>> }` | all |
| 3 | `f/constants.ts` (create) | `WEEKLY_FOCUS_TABS` (readonly tuple), `WEEK_FOCUS_KINDS` (week marks = all but `tab`) | 6, 7 |
| 4 | `f/schemas/weekly-focus-query-schema.ts` (create) | `weeklyFocusQuerySchema` (spec → Route Query): `week` absent → `undefined`, array or not `isDateShape` → `null`; `tab` `.catch('plan')`; `type WeeklyFocusQuery` | 1, 2, 6 |
| 5 | `f/utils/weekly-focus-href.ts` (create) | `weeklyFocusHref(locale: Locale, { week?: string; tab: WeeklyFocusTab }): string`; `?week=` when given, `tab` only when not `plan` | 2, 3, 6 |
| 6 | `f/utils/week-badge-kind.ts` (create) | `weekBadgeKind(view: WeekView): WeekBadgeKind` from `kind`, `finalized`, `plannable` | 5 |
| 7 | `f/utils/week-step-hrefs.ts` (create) | `weekStepHrefs(locale, view, tab): { previous: string \| null; next: string \| null; current: string \| null }`; `next` is `null` when `weekStart >= lastPlannableWeekStart` (string compare) or `nextWeekStart` is `null`; `previous` `null` only on `null`; `current` `null` when `kind` is `current` | 3 |
| 8 | `f/utils/pending-week-focus.ts` (create) | module state as `lib/utils/pending-filter-focus.ts`: `markWeekFocus(mark: WeekFocusMark): void`; `takeWeekFocus(kinds: readonly WeekFocusMark[]): WeekFocusMark \| null` (clears only a taken mark; other kinds stay) | 7 |
| 9 | `f/utils/require-week-view.ts` (create) | `server-only`; `requireWeekView = cache((locale, week: string \| null \| undefined, tab) => Promise<WeekView \| null>)`; table in spec → Route (uses `requireTodayWeek` from `@/features/goals`, `getWeekOf`, `getWeekPlanningState`, `redirectIfSessionEnded`, `redirect(href, RedirectType.replace)`); a `weekStart` equal to `week` from `getWeekOf` is the loop guard | 1, 2, 7 |
| 10 | `f/hooks/use-week-focus.ts` (create) | `useWeekFocus(kinds: readonly WeekFocusMark[], key: string): RefObject<HTMLElement \| null>`; effect on `[key]` (mount and change): `takeWeekFocus(kinds)`; focus `[data-week-focus="<mark>"]` (tab: `[aria-current]` link) unless absent or `aria-disabled`, else `focusPageTitle()`; no mark → nothing | 7 |
| 11 | `f/hooks/use-week-calendar.ts` (create) | `useWeekCalendar(locale, view, tab): { handleChoose(day: string): void }`; a day in `weekStart`…`weekEnd` does nothing; else `markWeekFocus('range')` and guarded push of `weeklyFocusHref(locale, { week: day, tab })` (`useGuardedNavigate`) | 4 |
| 12 | `ui/dp/index.tsx` (modify) | props `week?: { start: string; end: string }`, `footer?: (choose: (day: string) => void) => ReactNode`; with `week`: `value = week.start`, trigger text `formatCalendarRange`, `aria-label` `weekTrigger` via `formatMessage`, `Calendar` icon first, `hidden xs:block`, content centred, panel label `weekPanel`; without: unchanged | 4 |
| 13 | `ui/dp/date-picker-calendar.tsx` (modify) | prop `week?` and `footer?`: with `week` the grid uses `mode="range"` (`selected` = the week, `required`; `onSelect` still uses `triggerDate`) so every day of the week is `aria-selected`; row hover as one week through `classNames.week`; renders `footer(onChoose)` under the grid. `disabled` stays `{ after: highest }`, so dimmed days are skipped by `react-day-picker` | 4 |
| 14 | `f/components/week-badge-gate/index.tsx` (create) | server; `WeekBadgeGate(props: WeekGateProps)`; `<span className="badge badge-*">` per spec → Badges, `LockBadge` for finalized, nothing on `null` | 5 |
| 15 | `f/components/week-control/week-step-link.tsx` (create) | client part, flat (one importer, §8): `WeekStepLink({ href: string \| null; label: string; icon; describedBy?: string; mark: WeekFocusMark; ... })` renders a `GuardedLink` (`buttonVariants` outline icon, `data-week-focus`, `markWeekFocus` on a plain click) or `<a role="link" aria-disabled="true" aria-describedby>` with no `tabIndex` | 3, 7 |
| 16 | `f/components/week-control/index.tsx` (create) | client; `WeekControl({ view, tab })`: `role="group"` named `week`, Previous, `DatePicker` (spec → Week control passes), Next, Go to the current week (`markWeekFocus` on a plain click, never for the shown week or `isModifiedClick`); root ref from `useWeekFocus(WEEK_FOCUS_KINDS, view.weekStart)`; limit text `sr-only`, id from `useId` | 3, 4, 7 |
| 17 | `f/components/week-control-gate/index.tsx` (create) | server; reads `requireWeekView`, renders `WeekControl` or nothing | 3, 7 |
| 18 | `f/components/week-control-fallback/index.tsx` (create) | three `.skeleton` boxes sized as arrow, range button, arrow | 7 |
| 19 | `f/components/week-banner-gate/index.tsx` (create) | server; `Banner tone="info"` for past (`pastBanner`) / finalized (`finalizedBanner`), else nothing | 5 |
| 20 | `f/components/week-tabs/index.tsx` (create) | client; `weeklyFocusQuerySchema.parse(searchParamsRecord(useSearchParams()))`; `nav` named `tabs.label`, root ref `useWeekFocus(['tab'], tab)`; three `GuardedLink`s with tab classes, `aria-current="page"` on the selected, `markWeekFocus('tab')` on a plain click of a non-selected tab; hrefs from `weeklyFocusHref` keeping the URL `week` | 6, 7 |
| 21 | `f/components/week-tabs-fallback/index.tsx` (create) | the row with the same tab classes as plain names (Drift) | 7 |
| 22 | `f/components/week-tab-gate/index.tsx` (create) | server; `card section-card` + `h2` (`sections.*`); beyond Plan adds `StateBlock inline` `CalendarClock` with a `GuardedLink` to `?week=<currentWeekStart>` (mark `current`); `null` view → `WeekLoadError` | 5, 6, 7 |
| 23 | `f/components/week-load-error/index.tsx` (create) | client; `useWeekFocus(WEEK_FOCUS_KINDS, URL week)`; inline `StateBlock` `CircleAlert` + outline `Button` Try again (`RefreshCw`, `isLoading`) via `useRetryLoad` | 7 |
| 24 | `f/components/week-tab-fallback/index.tsx` (create) | `card section-card` `aria-busy`, skeleton heading and rows, `sr-only role="status"` `common.loading` | 7 |
| 25 | `f/index.ts` (create) | exports gates, fallbacks and `WeekTabs` only; no `server.ts` (no `proxy.ts` or route-handler use) | all |
| 26 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | `focus.page.*` and `fields.datePicker.weekPanel` / `weekTrigger` per spec → Strings | all |
| 27 | `src/styles/components.css` (modify) | `.tab-link` (mockup `focus-ring -mb-px inline-flex h-10 …` set; selected via `aria-current`), used by #20 and #21; no other new class | 6 |
| 28 | `src/app/[locale]/(protected)/weekly-focus/page.tsx` (create) | `generateMetadata` → `focus.page.pageTitle`; async page awaits only `resolveLocale(params)`; tree per spec → Components (`PageHeader` with badge gate and control gate, banner gate, `WeekTabs`, tab gate), each gate in `<Suspense>` and given `params`/`searchParams` unawaited; `.page-column` | all |
| 29 | `src/components/component-folders.spec.ts` (modify) | `GUARDED_ROOTS` adds `features/focus/components` | 4 |
| 30 | `src/test/fixtures/week-view.ts` (create, TEST_FIRST) | `weekView(overrides?: Partial<WeekView>): WeekView`, current Nov 23 2026 week with Nov 16 / Nov 30 neighbours | tests |

## Impact

- `[...rest]` is unchanged; the static `weekly-focus` segment wins.
- `DatePicker`: new props optional, existing calls and cases unchanged; `use-date-picker.ts` is
  not changed (a value after `max` already opens on `max` and caps Next month at its month).
- New `lib/api` file: `server-only.spec.ts` checks its first line. No `server.ts` or route handler.
- `session-gating`, `intl-scan`, messages parity specs scan the new files: no `instant`, no
  `requireAccount`, no `Intl.*`, same keys in `en` and `uk`.
- Only #29 changes an existing test (the list grows). `packages/api-client` is read, not regenerated.
- Not touched: leave guard, tab contents, `module-map.md` (at acceptance, spec → Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no `useMemo`/`useCallback`; hooks and handlers plain: #10, #11, #16, #20 |
| 4 | URL filters | one Zod schema with `.catch`; the gates read `searchParams`, `WeekTabs` the same schema over `searchParamsRecord`; week and tab changes are `GuardedLink`s (push): #4, #5, #20 |
| 6 | Suspense | static header and tabs frame, every read in a gate in `<Suspense>`, unawaited `searchParams`, no `loading.tsx`, `session_*` via `redirectIfSessionEnded`, expected failure is a value (Load error): #9, #17, #22, #28 |
| 7 | BFF errors | adapter maps once through `apiFailure`; no browser call, no route handler: #1 |
| 8 | File roles | one role per file; UI renders, hooks in `hooks/`, helpers in `utils/`, types in `types.ts`, each component in `components/<name>/index.tsx`, `week-step-link.tsx` flat, imports through `f/index.ts`; `GUARDED_ROOTS` extended: #2–#25, #29 |
| 9 | Styles | tab classes used twice (#20, #21) get one home `.tab-link`; badges reuse `.badge-*`; `.skeleton`, `card section-card`, `.page-column` reused; no raw colors: #14, #21, #27 |
| 9a | Interactive | arrows reuse `buttonVariants`; disabled arrow is `aria-disabled` with name and description, no `tabIndex`; tab state by `aria-current` and text; `focusPageTitle` for removed controls: #10, #16, #20 |
| 10 | Localization | every string `en`/`uk` from `focus.page.*`; links built by `weeklyFocusHref(locale, …)` keep the prefix: #5, #26 |
| 13 | Browser navigation | `next/navigation` only (`useRouter`, `useSearchParams`); no `window.history`; Try again is `useRetryLoad`: #11, #20, #23 |

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

- **Dynamic-route precedence**: a static `weekly-focus` folder beside `[...rest]`,
  `03-file-conventions/dynamic-routes.md` (catch-all is lowest priority).
- **`searchParams`**: passed unawaited into gates, `03-file-conventions/page.md`.
- **Redirect**: `redirect(href, RedirectType.replace)` from the gate, `04-functions/redirect.md`.
- **Links and calendar push**: `GuardedLink` over `Link`, `02-components/link.md`; guarded
  `router.push`, `04-functions/use-router.md` (same page instance on a search change,
  `bfcacheId`); `WeekTabs` reads `04-functions/use-search-params.md` inside `<Suspense>`.
- **Week calendar mode**: `react-day-picker` 10.0.2 `mode="range"` for the filled week, chosen
  because `single` takes one `selected` day. If its typings (`classNames.week`, `required`) cannot keep `triggerDate`, fall back to `mode="single"` with `modifiers`; the spec's `aria-selected` assertions hold either way.
- No new library; no ADR needed.

## AC → test matrix

Test specs sit next to their file (`f/` = `apps/web/src/features/focus/`).

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| AC-2, AC-6 | unit | `f/schemas/weekly-focus-query-schema.spec.ts` | week absent / `2026-11-23` / `2026-13-45`-shape ok / `abc` → `null` / repeated → `null`; tab each, unknown, repeated, absent → `plan` |
| AC-3, AC-6 | unit | `f/utils/weekly-focus-href.spec.ts` | with / without week; `plan` drops `tab`; `uk` prefix |
| AC-3 | unit | `f/utils/week-step-hrefs.spec.ts` | past, current, future; `weekStart` = last plannable, beyond; `null` previous / next; tab kept; current `null` on current |
| AC-5 | unit | `f/utils/week-badge-kind.spec.ts` | five kinds; future not plannable → `beyond`; finalized past |
| AC-1, AC-2, AC-7 | unit | `f/utils/require-week-view.spec.ts` | `undefined` → today then state; date shape → both; `null` → bare redirect, tab kept; `400` + `9999-12-21` → `?week=9999-12-20`; `9999-12-27` bare; stubbed `weekStart = week` bare; `getWeekOf` `400` bare; `401` → session redirect; today `null` → `null` Load error; state 5xx → `null` |
| AC-7 | unit | `f/utils/pending-week-focus.spec.ts` | take once then `null`; new mark replaces; other kind → `null`, mark kept |
| AC-1, AC-7 | unit | `apps/web/src/lib/api/get-week-planning-state.spec.ts` | URL, header, timeout; 200 mapped (`timeZone` dropped, `null` kept); bad shape; `400`; `401` ×2; 5xx; abort |
| AC-3, AC-4 | component | `f/components/week-control/index.spec.tsx` | hrefs per tab; Next `aria-disabled` + description (last plannable; `null`); Previous on `null`; current-week link hidden on current; day → push `?week=<day>&tab=`; day of shown week → none; This week → push `?week=<currentWeekStart>`; on current week closes only, focus on range button |
| AC-7 | component | `f/hooks/use-week-focus.spec.tsx` | rerender `WeekTabs` + `WeekControl` / `WeekLoadError`: Previous → it, title on `null`; Next → it, title when disabled; range day → range button; current-week link → title; tab → selected tab; to Load error: Next → title, tab → selected tab; tab on Load error → selected tab; `WeekTabs` leaves a `next` mark; a mount takes it; no mark, modified click, selected tab → no move |
| AC-4 | component | `ui/dp/index.spec.tsx` (extended) | week mode: opens on `start`'s month, focus `start`, range filled, after `max` dimmed and skipped by arrows; `start > max`: `max`'s month, focus `max`, days `aria-selected` + disabled, Next month stops at `start`'s month; icon before text (after without `week`), hidden class `xs`; footer `choose` closes + `onValueChange`; names `weekPanel`, `weekTrigger`; existing cases kept |
| AC-5 | component | `f/components/week-badge-gate/index.spec.tsx` | `en`/`uk` text per kind, `LockBadge` on finalized, nothing on `null` |
| AC-5 | component | `f/components/week-banner-gate/index.spec.tsx` | past / finalized banners `en`/`uk`; none on current, future, `null` |
| AC-5, AC-6, AC-7 | component | `f/components/week-tab-gate/index.spec.tsx` | section heading per tab; beyond block only on Plan, link `?week=<currentWeekStart>` tab kept; `null` → Load error |
| AC-6 | component | `f/components/week-tabs/index.spec.tsx` | `aria-current` on selected; unknown / repeated tab → Plan; Plan href has no `tab`; each keeps `week` |
| AC-7 | component | `f/components/week-load-error/index.spec.tsx` | texts `en`/`uk`; Try again refreshes, loading while pending |
| AC-7 | component | `apps/web/src/app/[locale]/(protected)/weekly-focus/page.spec.tsx` | `generateMetadata` `en`/`uk`; static title, subtitle, tabs in the tree; each gate wrapped in `Suspense` with its fallback (as `edit/page.spec.tsx`) |
| all | unit | `update` `apps/web/src/components/component-folders.spec.ts` | the new guarded root is scanned; no flat `.tsx` in `features/focus/components` |
| all | unit | existing `messages`, `server-only`, `session-gating`, `intl-scan` | stay green |
| AC-1, AC-6 | manual, deferred | `tests.md` | Previous ×2, a tab, Back ×3, Forward, refresh: URL, button, badge, tab agree; no focus move on Back |
| AC-2 | manual, deferred | `tests.md` | open `?week=<Wednesday>&tab=history`, then Back: URL Monday, History; Back leaves the page |
| AC-4, AC-7 | manual, deferred | `tests.md` | keyboard: dimmed week unreachable, Esc, focus on range button; focus during and after each change (spec → Deferred manual checks) |
| AC-3..AC-6 | manual, deferred | `tests.md` | 320 / 360 px, `en`/`uk`: no page scroll, icon hidden at 320 |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` once, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `node scripts/pattern-check.mjs --gate`.
- `pnpm --filter @archipelago/web build`.
