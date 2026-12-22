---
artifact_type: specification
story: US-06-19-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T14:13:54Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-16T13:46:04Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-16T13:51:26Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: "R1: describe what is shown and where the focus is during and after a week change: the focus stays on the control used; when that control disappears or becomes disabled, it moves to the page title; add tests. R2: fix the 9999-12-27 example in AC-2. R3: This week on the current week only closes the calendar. R4: list the range button's icon position and hiding in the DatePicker changes. F2: keep the plain text and note it under Drift.",
    }
  - { at: 2026-12-16T14:09:04Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-19-web — Open a week on Weekly Focus

## Summary

`/weekly-focus` becomes the page frame: the URL's week, badge, week control with calendar,
past-week banners, beyond block and tabs. Every date comes from the api; the web computes no week
(ADR-014 → Web, ADR-017, D-06-24). HSA-R<n>: owner's HUMAN_SPEC_APPROVAL item; R<n>: context.

## Acceptance criteria

- **AC-1** Given `/<locale>/weekly-focus` without `week`, then the current week opens (the
  `weekStart` of `GET /weeks/today`) and the URL stays as it is; given `?week=<Monday>` the api
  accepts, then that week opens; the range button and the title badge name the week of the
  URL, and refresh keeps it. _(FR-032; epic §2 decision 32, §7 Navigation; R2)_
- **AC-2** Given a `week` the planning state refuses with `400`: when `GET /weeks/of` gives
  another Monday (e.g. `9999-12-21` → `9999-12-20`), the URL is replaced with that `?week=`;
  when it refuses it (e.g. `9999-12-27`) or gives `week` back (a loop guard), the URL is
  replaced with `/weekly-focus`. A `week` that is not `YYYY-MM-DD`, or is repeated, is replaced
  with `/weekly-focus` with no api call. Every replacement keeps a valid `tab`. _(D-06-06; C3;
  US-06-01-web C4)_
- **AC-3** Given the week control, then Previous / Next week link to `?week=<previousWeekStart>` /
  `<nextWeekStart>`, tab kept; "Go to the current week" shows when `kind` is not `current` and
  links to `?week=<currentWeekStart>` (tab kept); Next is `aria-disabled` with no `href`,
  described by the limit, when `weekStart` ≥ `lastPlannableWeekStart` or `nextWeekStart` is
  `null`; Previous is so only when `previousWeekStart` is `null`. _(BR-020 D40; README → Week
  control; C2, C4; R5, R6)_
- **AC-4** Given the range button, then a week calendar on the shared `DatePicker` opens on the
  month of `weekStart`, focus on it, the week filled, today's ring; a beyond week opens on the
  month of `lastPlannableWeekEnd`, focus on it, Next month reaching `weekStart`'s month and no
  further (US-04-09-web C4); a day closes it and pushes `?week=<that day>` (tab kept; AC-2
  corrects it), a day of the shown week only closes it; days after `lastPlannableWeekEnd` are
  dimmed, cannot be chosen or reached by arrows, earlier days have no limit; the caption has the
  month and year Selects; the footer states the limit and has This week, which closes it and
  opens `?week=<currentWeekStart>` (tab kept), on the current week only closes it. Existing date
  fields are unchanged. _(FR-032; README → Week control,
  Foundations → Dates; US-06-01-web C6; C2)_
- **AC-5** Given the week's `kind`, `finalized` and `plannable`, then the badge beside the title is
  Current week, Future week, Not open for planning yet (future, not plannable), Past week · Not
  finalized, or Past week · Finalized (lock icon); a past week shows its banner above the tabs (not
  finalized / finalized); a future week that is not plannable shows, in the Plan tab, the block
  `beyond.title` with "Go to the current week", not Not Found. Kind is never told by colour
  alone. _(WF-AC-27, WF-AC-28, WF-09 step 3; README → Past weeks;
  US-06-01-web C5; R4, R7)_
- **AC-6** Given the page, then Plan, Comparison and History are links in a `nav` under the
  header; `&tab=comparison` / `history` select theirs, anything else (absent, unknown, repeated)
  selects Plan with no redirect; the selected has `aria-current="page"`; Plan's `href` has no
  `tab`; each keeps `week`; each tab body is its section card with the heading only. _(README →
  Tabs; epic §7 Navigation; US-06-01-web C2, C4; C5)_
- **AC-7** Given the page while the reads run (a first load, or a change by a link or a
  calendar choice), then the title, subtitle and tabs are shown, a skeleton week control and
  a skeleton card stand for the rest, with no badge or banner (Route → Change); given a
  failed read (`5xx`, timeout, unreadable body) of the planning state, today or the week of a
  date, then the badge, week control and banner are absent and the tab body is the Load error
  block with Try again, which re-reads the page; given a `401 session_*`, the session-ended
  redirect runs. During a change the focus is on the control used while shown, else on the
  document; once the new week or Load error renders, on the control used, or on the page title
  when it is absent or `aria-disabled` (Focus after a change); Back, Forward and a first
  load move no focus. _(US-06-01-web C3, Q3; NFR-005, NFR-005 Dialogs; web-patterns §6, §7, §9a,
  §13; ADR-010; HSA-R1)_

## Out of scope

- Tab contents, Empty states, "No confirmed plan", WF-09 step 2, §7 states 07, 15, 16, §8
  comparison re-fetch: later EPIC-06 stories (US-06-01-web C2).
- Arming the leave guard (plan-form stories); the link to Reflection (EPIC-08).
- BR-018 / D22, BR-020 versions, §2 decision 2, §4.4, glossary, §8 Week contract: the api's; the
  web renders its fields.
- FR-049: banners, no toast. NFR-007: existing tones.
- Real browser Back / Forward, focus ring, 320 px: deferred manual checks, run by US-06-16-ops.

## Design — web

### Route

| Item | Decision |
| --- | --- |
| Path | `app/[locale]/(protected)/weekly-focus/page.tsx`, beside `[...rest]` (`03-file-conventions/dynamic-routes.md`); no `instant`, no `loading.tsx` (§6); `.page-column`. |
| Page | Awaits only `resolveLocale(params)`; the unawaited `searchParams` (`03-file-conventions/page.md`) goes to each gate in its own `<Suspense>` (§6); `generateMetadata` → `pageTitle`. |
| Query | `weeklyFocusQuerySchema` (§4): `week: string \| undefined \| null` (absent → `undefined`; not `isDateShape` or array → `null`); `tab: 'plan' \| 'comparison' \| 'history'` (`.catch('plan')`). |
| Resolve | `requireWeekView(locale, week, tab)` (server-only, `React.cache`, so the gates share one read; it redirects itself) — table below. |
| Redirect | `redirect(href, RedirectType.replace)` from the gate, as `edit-goal-gate` (`04-functions/redirect.md`). |
| Links | Week and tab links are `GuardedLink` and push (`02-components/link.md`; C4, R10, R12); a calendar choice is a guarded `router.push` as `useGuardedNavigate` (`04-functions/use-router.md`). |
| Change | Same page instance: key `__PAGE__` for any search (`use-router.md` → `bfcacheId`; `createSegmentKey` in `layout-router.js`); parts behind `searchParams` show fallbacks while the read runs (§6 Transitions); nothing relies on a mount. |
| Href | Pure `weeklyFocusHref(locale, { week?, tab })`: `?week=` when given, `tab` only when not `plan`. |

**`requireWeekView` — resolution order** (`week` from the schema):

| Input | Reads | Outcome |
| --- | --- | --- |
| `null` | none | replace → `weeklyFocusHref(locale, { tab })` |
| `undefined` | `requireTodayWeek` (`@/features/goals`), then planning state | view; URL unchanged |
| date shape | planning state and `requireTodayWeek`, parallel | `200` → view |
| … planning state `400` (`week`: `calendar_date` / `monday`) | `getWeekOf(week)` | `200` with `weekStart ≠ week` → replace `?week=<weekStart>`; `400`, or `weekStart = week` → replace bare (tab kept) |
| any read `401 session_*` | — | `redirectIfSessionEnded(locale, code)` (§6, ADR-010) |
| any other failure, today `null` | — | `null` → Load error |

`9999-12-26` → `9999-12-20`, `9999-12-27` refused: `apps/api/test/weeks-of.e2e-spec.ts`.

`WeekView` (`types.ts`): `today` + the planning state's fields without `timeZone` (neighbours
`string | null`).

### Focus after a change (AC-7)

| Control used | Mark | Taker (key) | Focus once it renders |
| --- | --- | --- | --- |
| Previous / Next | `previous` / `next` | `WeekControl` (`weekStart`) | that arrow; the title when `aria-disabled` |
| Calendar: a day or This week of another week | `range` | `WeekControl` | the range button (also after AC-2) |
| Go to the current week (header, beyond block) | `current` | `WeekControl` | the title |
| One of these, landing on Load error | same | `WeekLoadError` (URL `week`) | the title |
| A tab, Loaded or Load error | `tab` | `WeekTabs` (`tab`) | the selected tab (kept on Load error, Q3) |

- During the change: AC-7.
- Marked on a plain click (not `isModifiedClick`, not the selected tab or shown week); one mark,
  module state, no href (`pending-filter-focus` matches on href; AC-2 may correct the URL).
- Taken as `usePageTitleFocus(href, key)` ("retakes the mark when the key changes"): an effect
  on the rendered key, on mount and each change, so never before the new week renders.
  `takeWeekFocus(kinds)` leaves other kinds (`WeekTabs` keeps a `next` mark).
- Focuses `[data-week-focus="<mark>"]` in the taker's root (tab: the `aria-current` link) unless
  absent or `aria-disabled`; else `focusPageTitle()` (§9a). No mark → no move.

### Components (`features/focus/`, §8; each component in `components/<name>/index.tsx`)

| File | Role |
| --- | --- |
| `index.ts` | gates, fallbacks, `WeekTabs` (no `server.ts`) |
| `types.ts` | `WeekView`, `WeeklyFocusTab`, `WeekBadgeKind`, `WeekFocusMark` |
| `schemas/weekly-focus-query-schema.ts` | the query schema above |
| `utils/weekly-focus-href.ts` | the href builder |
| `utils/require-week-view.ts` | `server-only`; the table above |
| `utils/week-badge-kind.ts` | `weekBadgeKind(view)` → `current \| future \| beyond \| past \| finalized` |
| `utils/week-step-hrefs.ts` | `weekStepHrefs(locale, view, tab)` → `{ previous, next, current }`, `null` where disabled (AC-3; string compare) |
| `utils/pending-week-focus.ts` | `markWeekFocus(mark)`; `takeWeekFocus(kinds)`: the mark if in `kinds` (cleared), else `null` (kept) |
| `hooks/use-week-focus.ts` | `useWeekFocus(kinds, key): RefObject<HTMLElement \| null>` (root); effect on `[key]` per Focus |
| `hooks/use-week-calendar.ts` | `useWeekCalendar(locale, view, tab)` → `handleChoose(day)`: a day in `weekStart`…`weekEnd` (string compare) does nothing, else marks `range` and pushes (guarded) |
| `week-badge-gate` | server; `PageHeader` child: `<span class="badge …">` or `LockBadge` |
| `week-control-gate` | server; renders `WeekControl` or nothing on Load error |
| `week-control` | client; `useWeekFocus(week marks, weekStart)`; `role="group"` named `week`: Previous, `DatePicker` week mode, Next, Go to the current week; part `week-step-link.tsx` (`GuardedLink` styled `outline`/`icon`, or `<a role="link" aria-disabled="true">` + `aria-describedby`, no `tabIndex`) |
| `week-control-fallback` | three `.skeleton` boxes, the control's size |
| `week-banner-gate` | server; `Banner` `tone="info"` for a past week, nothing otherwise |
| `week-tabs` | client; `searchParamsRecord(useSearchParams())` + schema (§4); `nav` with `useWeekFocus(['tab'], tab)`; three `GuardedLink`s (mark `tab`), `aria-current` |
| `week-tabs-fallback` | the row as plain names (Drift) |
| `week-tab-gate` | server; `card section-card` + `h2`; beyond Plan adds `StateBlock inline` (link marks `current`); Load error → `WeekLoadError` |
| `week-load-error` | client; `useWeekFocus(week marks, URL week)`; inline `StateBlock` (`CircleAlert`) + outline `Button` Try again (`RefreshCw`, `isLoading`) via `useRetryLoad` |
| `week-tab-fallback` | `card section-card` `aria-busy`, skeleton heading, rows, `sr-only role="status"` `common.loading` |

Page tree (each gate in `<Suspense>`, fallback in brackets): `.page-column` › `PageHeader` (static
title and subtitle; `children` badge gate [null]; `actions` control gate [`WeekControlFallback`])
› banner gate [null] › `WeekTabs` [`WeekTabsFallback`] › tab gate [`WeekTabFallback`].

Shared code touched:

| File | Change |
| --- | --- |
| `lib/api/get-week-planning-state.ts` (new) | `getWeekPlanningState(week): Promise<Result<PlanningState>>` as `get-week-of.ts` (`no-store`, timeout, never throws or logs); `apiFailure` expects `400 validation_failed` (`week`), `401 session_*`; 200 shape-checked (dates, `kind`, booleans, neighbours date or `null`), `timeZone` dropped |
| `components/ui/date-picker/` (C6) | optional `week?: { start; end }`: value `start`, week drawn selected, row hover as one week; trigger text `formatCalendarRange`, named `weekTrigger`, `Calendar` icon before it, `hidden xs:block` (`--breakpoint-xs`, `styles/theme.css`), centred; panel `weekPanel`. Optional `footer?: (choose: (day: string) => void) => ReactNode` under the grid; `choose` = a day choice (closes, focus to trigger, `onValueChange`). Without them unchanged (icon after the text, always shown) |
| `components/component-folders.spec.ts` | `GUARDED_ROOTS` adds `features/focus/components` (§8) |

Week control passes `today`, `max = lastPlannableWeekEnd`, no `min`, `align="end"`, `week`,
`onValueChange = handleChoose`, `footer` = limit + This week (`Button` `ghost` `sm`,
`choose(currentWeekStart)`), `data-week-focus="range"`. `react-day-picker` skips `disabled` days
(`helpers/getNextFocus.js`); a beyond week takes `useDatePicker`'s value-after-max path.

### UI states

| State | Shows |
| --- | --- |
| Loading | AC-7 (C3) |
| Loaded | badge, control, banner (past), tabs, section card; beyond: + block on Plan |
| Load error | title, subtitle, tabs; card heading + Load error block (Q3) |

### Design

- Mockups: `01-plan-draft.html`, `11-history-comparison.html` (context → Mockups);
  `weekly-focus.js` → `WEEK_KIND`, `weekNav`, `weekCalendar`, `planSection`.
- Corrections: README EPIC-06 → Tabs, Week control, Past weeks; Foundations → Page column, Page
  header, Messages, Dates, Mobile. No new token or shell change.
- Badges: current `badge-success`, future `badge-info`, beyond and past `badge-neutral`, finalized
  `LockBadge` with `badge.finalized` (not `FinalizedBadge`: `common.finalized`; C5);
  `whitespace-nowrap`.
- Week control and range button: `weekNav` classes (stacked below `sm`); current-week `link` +
  `CalendarCheck`. Tabs: mockup classes, to `components.css` once reused
  (§9). Beyond icon `CalendarClock`.

### Strings (`en` / `uk`; mockup text; prefix `focus.page.` unless named)

| Key | en | uk |
| --- | --- | --- |
| `pageTitle` / `heading` | Weekly Focus · Archipelago / Weekly Focus | Тижневий фокус · Archipelago / Тижневий фокус |
| `subtitle` | Choose where your attention goes this week and compare it with the time you record. | Оберіть, куди піде ваша увага цього тижня, і порівняйте це із записаним часом. |
| `week` | Week | Тиждень |
| `previousWeek` | Previous week | Попередній тиждень |
| `nextWeek` | Next week | Наступний тиждень |
| `currentWeekLink` | Go to the current week | Перейти до поточного тижня |
| `limit` | You can plan up to 4 weeks ahead. | Планувати можна до 4 тижнів наперед. |
| `thisWeek` | This week | Цей тиждень |
| `badge.current` | Current week | Поточний тиждень |
| `badge.future` | Future week | Майбутній тиждень |
| `badge.beyond` | Not open for planning yet | Ще не відкрито для планування |
| `badge.past` | Past week · Not finalized | Минулий тиждень · Не фіналізовано |
| `badge.finalized` | Past week · Finalized | Минулий тиждень · Фіналізовано |
| `pastBanner.title` | This is a past week | Це минулий тиждень |
| `pastBanner.description` | The weekly plan is read-only. The week is not finalized yet, so its time can still be corrected in Contributions. | Тижневий план доступний лише для перегляду. Тиждень ще не фіналізовано, тож його час можна виправити у Внесках. |
| `finalizedBanner.title` | This week is finalized | Цей тиждень фіналізовано |
| `finalizedBanner.description` | The weekly plan, its versions and the recorded time of this week are locked and cannot be changed. | Тижневий план, його версії та записаний час цього тижня заблоковано, їх не можна змінити. |
| `tabs.label` | Weekly Focus sections | Розділи тижневого фокусу |
| `tabs.plan` / `comparison` / `history` | Plan / Comparison / History | План / Порівняння / Історія |
| `sections.plan` / `comparison` / `history` | Weekly Plan / Planned vs Actual / Version History | Тижневий план / Заплановано й фактично / Історія версій |
| `beyond.title` | This week is not open for planning yet | Цей тиждень ще не відкрито для планування |
| `beyond.text` | You can plan the current week and up to 4 weeks ahead. | Планувати можна поточний тиждень і до 4 тижнів наперед. |
| `loadError.title` | Couldn't load the weekly plan | Не вдалося завантажити тижневий план |
| `loadError.text` | Check your connection and try again. | Перевірте зʼєднання та спробуйте ще раз. |
| `loadError.retry` | Try again | Спробувати ще раз |
| `fields.datePicker.weekPanel` | Choose a week | Вибір тижня |
| `fields.datePicker.weekTrigger` | Choose a week: {range} | Вибір тижня: {range} |

Dates: `formatCalendarRange` (range button, `{range}`) and the calendar's existing formatters; no
new style (ADR-020).

### BFF and data

- No route handler: gates read through `lib/api` (§7); errors per the resolution table; no toast,
  no cookie write. The calendar pushes the day; the server corrects it (D-06-06, ADR-014 → Web).

### Accessibility

- Tab order: Previous, range, Next, Go to the current week, tabs, card (NFR-005).
- Disabled arrows named, Next described by `limit`, no visible extra text (C4); kind and tab
  state by text and `aria-current`, not colour (NFR-005).
- Tabs `nav` named `tabs.label`.
- 320 px: control stacks below `sm`, range icon hidden below `xs`; no page scroll (NFR-006).

## Tests (`f/` = `features/focus/`)

| Level | File — cases | Covers |
| --- | --- | --- |
| unit | `f/schemas/weekly-focus-query-schema.spec.ts`: week absent/shape/not/array; tab each value, unknown, repeated, absent | AC-2, AC-6 |
| unit | `f/utils/weekly-focus-href.spec.ts`: with/without week, plan drops `tab`, locale prefix | AC-3, AC-6 |
| unit | `f/utils/week-step-hrefs.spec.ts`: past/current/future; last plannable, beyond, `null` neighbours; tab kept | AC-3 |
| unit | `f/utils/week-badge-kind.spec.ts`: five kinds | AC-5 |
| unit | `f/utils/require-week-view.spec.ts` (adapters mocked): every row, incl. `9999-12-21` → `9999-12-20`, `9999-12-27` bare, a stubbed `weekStart = week` bare, tab kept, session end, Load error | AC-1, AC-2, AC-7 |
| unit | `f/utils/pending-week-focus.spec.ts`: take returns the mark once, then `null`; a new mark replaces the old; another kind → `null`, mark kept | AC-7 |
| unit | `lib/api/get-week-planning-state.spec.ts`: URL/headers/timeout; 200 mapped (`timeZone` dropped, `null` kept); bad shape, 400, 401, 5xx, abort | AC-1, AC-7 |
| component | `f/components/week-control/index.spec.tsx`: hrefs; Next `aria-disabled` + description (last plannable, `null`); Previous on `null`; current-week link hidden on current; a day → push `?week=<day>&tab=`, one of the shown week → none; This week → push `?week=<currentWeekStart>`, on the current week closes only (focus on range button) | AC-3, AC-4 |
| component | `f/components/week-control/week-focus.spec.tsx` (click, `rerender` the same `WeekTabs` + `WeekControl` / `WeekLoadError` with the next view, check `document.activeElement`): Previous → it, → title on `null`; Next → it, → title when disabled; range day → range button; current-week link → title; tab → selected tab; to Load error: Next → title, tab → selected tab; tab on Load error → selected tab; `WeekTabs` leaves a `next` mark; a mount takes it; no mark (Back), modified click, selected tab → no move | AC-7 |
| component | `components/ui/date-picker/index.spec.tsx` (extended): week mode: `start`'s month, focus `start`, range filled, after `max` dimmed, skipped; `start` > `max`: `max`'s month, focus `max`, days `aria-selected` + disabled, Next month stops at `start`'s month; icon before text (after without `week`); footer `choose` closes + `onValueChange`; names; existing cases kept | AC-4 |
| component | badge, banner, tab gates, `week-tabs`, `week-load-error`: `en`/`uk` texts, `LockBadge`, banners per kind, beyond block only on Plan (its link `?week=<currentWeekStart>`, tab kept), `aria-current`, unknown tab → Plan, Try again refreshes | AC-5..AC-7 |
| component | `app/[locale]/(protected)/weekly-focus/page.spec.tsx`: static title, subtitle and tabs with fallbacks while gates suspend | AC-7 |
| unit | existing `messages`, `component-folders`, `server-only`, `session-gating`, `intl-scan` stay green | all |

**Deferred manual checks** (epic verification pass, US-06-16-ops AC-1, AC-3):

| AC | Steps | Expected | Evidence |
| --- | --- | --- | --- |
| AC-1, AC-6 | Previous ×2, a tab, Back ×3, Forward, refresh | URL, range button, badge, tab agree each step; Back / Forward move no focus | per step |
| AC-2 | open `?week=<a Wednesday>&tab=history`, then Back | URL shows the Monday, History tab; Back leaves the page | URL before/after |
| AC-4 | keyboard: open calendar, arrows to a dimmed week, Esc, choose a day | dimmed unreachable; focus back on range button; ring visible | observation |
| AC-7 | keyboard: Next to the last plannable week, Previous, a tab, a calendar Wednesday, Go to the current week | during: frame, tabs or their fallback, skeletons; focus on the control used while shown, else document. After: title, Previous, selected tab, range button, title | per step: view and `document.activeElement` during, after |
| AC-3..AC-6 | 320 and 360 px, `en`/`uk`, current, finalized, beyond weeks | no page scroll; control stacks; range icon hidden at 320, shown at 360 | screenshot |

## Drift

- Tabs fallback: plain names whenever it shows (hrefs need `week`), against US-06-01-web C3
  "tab links static"; the skeleton card heading differs from the mockup Loading card. Owner
  (HUMAN_SPEC_APPROVAL, F2): keep.

## Feedback addressed

| Item | Change |
| --- | --- |
| F5 | Change row cited; focus taken on a key change; AC-7; tests rerender. |
| F6 | AC-7 "During a change"; AC-7 manual row. |
| F7 | `WeekTabs` takes `tab`, Load error too; typed take; tests. |
| F8, F9 | Open point; HSA-R<n>. |

## Open points

- `module-map.md`: `focus` web row, DatePicker week mode, at acceptance.
- F8: a mark left by Stay on the leave guard is cleared by the plan-form story that arms it.
