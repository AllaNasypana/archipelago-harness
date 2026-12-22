---
artifact_type: context
story: US-06-01-web
layer: web
version: 1
status: DRAFT
updated_at: 2026-12-16T12:04:46Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-01-web/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: fd7f0cc00e8e }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 3e906f4d21db }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 5d84d25a944e }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 5d84d25a944e }
---

# US-06-01-web — Context

## Story in one line

The `/weekly-focus` page frame of the `focus` feature: the week named by `?week=<Monday>` (current
week by default, a non-Monday or non-date corrected per D-06-06), its kind badge, the week control
(Previous / range button with a week calendar on the shared `DatePicker` / Next, "Go to the current
week"), the past-week banner, the beyond-range block, and the Plan / Comparison / History tab links
in `&tab=`, with Loading and Load error — all from the api's planning state (US-06-01-api); the
web computes no week (ADR-014 → Web). Tab contents are later stories.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Week

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

#### Glossary — Finalized Week

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### §6 Week

> - **Week** — identified by its local Monday (`YYYY-MM-DD`); timezone snapshotted per week; status: Current / Future / Past·Pending / Past·Finalized. Source S6 D32; S8 §4.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 D22

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-020 D40

> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards.

#### FR-049 — inline status

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D40

> - **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Decision 2

> 2. Plans may be created for the current and future weeks only; retrospective creation is forbidden. A future week is at most 4 weeks after the current week (BRD D40).

#### Decision 11

> 11. Planning, comparisons, and version history live on `/weekly-focus`.

#### Decision 21

> 21. Past weeks' plans are read-only, even if Weekly Reflection has not finalized those weeks.

#### Decision 22

> 22. Finalized weeks' plan versions are permanently read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

#### Decision 32

> 32. The selected week is represented by `/weekly-focus?week=YYYY-MM-DD`, where the value is the Monday of that week.

#### §3 Week identification

> **Week identification:** `YYYY-MM-DD` identifies the local Monday in the relevant week's fixed timezone. The API must validate that the date is a Monday and resolve the same week consistently; it must not treat a date-only value as an arbitrary UTC timestamp.

#### §4.4 Week Lifecycle

> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.
> - Past weeks: Weekly Plan is read-only even if the week is not finalized; no backdated Original Plan or version may be created.

#### §4.4 Finalized weeks

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.

#### WF-09

> ### WF-09 — View Past Week
>
> 1. Select a past week by date or week navigation.
> 2. Display the last confirmed plan and Version History read-only, or No Confirmed Plan.
> 3. Distinguish `Past Week · Not Finalized` from `Past Week · Finalized`; Reflection availability follows EPIC-08.

#### WF-AC-02

> - **WF-AC-02:** Users can create plans for current and future weeks, at most 4 weeks ahead of the current week (BRD D40).

#### WF-AC-27, WF-AC-28

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.
> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

#### §7 states 14, 15

> | 14 | Weekly Focus | `/weekly-focus?week=2026-11-02` | Past Week / Read-only | Distinguish **Past Week · Not Finalized** (Reflection available) vs **Past Week · Finalized** (historical records locked); Weekly Plan read-only in both. |
> | 15 | Weekly Focus | `/weekly-focus?week=2026-11-23` | Future Week | Create or edit a future-week plan; confirmation and versioning permitted. |

#### §7 Navigation

> **Navigation:** `/weekly-focus` defaults to the current week; `?week=YYYY-MM-DD` is the URL source of truth for an explicitly selected week. Week navigation must support refresh and browser Back/Forward. Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only. A calendar in the week control opens any week (BRD D40).

#### §8 Technical recommendations — URL state

> - Use URL query params as week-selection state and invalidate/re-fetch comparison queries when relevant Contributions change.

#### §10 QA — URL

> - [ ] URL, week selector, refresh and Back/Forward remain consistent.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

#### Decision — web

> - `apps/web` formats instants for display in the user's locale and timezone; it sends and
>   receives the wire formats above.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — web

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Locale tags

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.

#### Calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### What the web still does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Badges

> The label carries the meaning, never the
> color alone.

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Dates

> - **Dates.** Every date field is the shared `DatePicker` (owner decision, 2026-12-07; it replaces
>   the native date input, whose format and calendar differ by browser and system): a button with
>   the field surface that shows the date in the language of the page (ADR-020, "Nov 28, 2026" /
>   "28 лист. 2026 р.") and opens our calendar — `react-day-picker` in a
>   `@radix-ui/react-popover` panel, both dependencies approved with the decision; versions are
>   pinned by the story that adds them. The date is chosen in the calendar and is not typed, so
>   D-03-19 (a partly typed date) no longer applies. The week starts on Monday in both languages
>   (BRD BR-018); today has a ring, the chosen day is filled, a day outside the allowed range is
>   dimmed. Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
>   on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
>   Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.
>   Options of the one component: the first and last day that can be chosen ("today" is the
>   date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date; a
>   month and a year Select in the caption for a date that may be far away (Deadline).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### EPIC-06 — sample dates

> The
> sample dates follow the "today" of the other mockups (Sat, Nov 28, 2026: the current week is
> Nov 23 – 29), not the Nov 9 of EPIC-06 §7; in every state the URL and the week control show the
> same week.

#### EPIC-06 — Tabs

> - **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
>   `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
>   the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
>   empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
>   Version History button and no "⋯" menu in the header.

#### EPIC-06 — Week control

> - **Week control.** Previous week, the range of the week in the URL, Next week — navigation to
>   `?week=<Monday>` — and "Go to the current week" on any other week; a badge beside the title
>   names the kind of week. The range is a button that opens a week calendar built on the shared
>   DatePicker: a day chooses its whole week, the caption has the month and year Selects. On the
>   last plannable week Next week is `aria-disabled`; the calendar dims the later weeks and
>   states the limit. A later week opened by its URL shows "This week is not open for planning
>   yet", not the Not Found page.

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 5 (web order)

> 5. Web: the page frame first (US-06-01-web), then the read view (US-06-03-web), the form
>    (US-06-02-web) and what it gains — checks, Expected, reorder, edit, leave guard, Carry
>    Forward — then History and Comparison; the onboarding wizard after the form it reuses
>    (D-06-04); the keyboard and 320 px pass last (US-06-16-ops, `track: manual`).

#### D-06-02

> - **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
>   finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
>   whose `finalized_at` the test sets.

#### D-06-06

> - **Decision:** (a). A valid date that is not a Monday opens the week that contains it, and the
>   URL is corrected to that week's Monday; the web gets the Monday from the existing
>   `GET /weeks/of` and never computes it. A value that is not a date opens the current week (URL
>   corrected). The planning-state read of US-06-01-api accepts only a Monday and refuses anything
>   else with `400`.

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`. The planning state of a week is a new read in `focus/presentation`.

## Existing code

- **Planning state `GET /api/v1/focus/planning-state?week=<Monday>` (`getWeekPlanningState`)** — dependency spec; `WeekPlanningStateResponseDto` / `GetWeekPlanningStateData` in `packages/api-client/src/generated/types.gen.ts` — the page's one read: `weekStart`, `weekEnd`, `timeZone`, `kind`, `finalized`, `plannable`, `currentWeekStart`, `lastPlannableWeekStart`; `400` `calendar_date` / `monday` / `whitelist_validation`, `401` `session_*`, `500 internal_error`; `no-store`. No `lib/api` adapter yet
- **Week of a date `GET /weeks/of`** — `lib/api/get-week-of.ts`, BFF `app/api/weeks/of/route.ts` — D-06-06 correction of a non-Monday (server side: adapter in the gate; browser side: BFF route). Its DTO bound is `9999-12-26`; a later date answers `400`
- **Today `GET /weeks/today`** — `lib/api/get-today.ts`, BFF `app/api/weeks/today/route.ts` — the `today` the `DatePicker` requires (never the browser clock); `features/goals/utils/require-today.ts` is goals-internal — no deep import (§8)
- **`DatePicker` (`value`, `today`, `min`, `max`, `clearable`, `yearSpan`, `align`)** — `components/ui/date-picker/` (`index.tsx`, `date-picker-calendar.tsx` on `react-day-picker` `mode="single"`, `weekStartsOn={1}`, `timeZone="UTC"`; `use-date-picker.ts`; caption with month/year `Select`s) — extended with a week mode (story Notes); no week mode exists today
- **`/weekly-focus` today** — `app/[locale]/(protected)/[...rest]/` catch-all → Not Found; sidebar item `weeklyFocus` → `/weekly-focus` in `components/layout/sidebar-nav/nav-items.ts`, label `appShell.nav.weeklyFocus` — the new route replaces the catch-all for this path
- **`features/focus/`** — only `.gitkeep` — the feature is created (module map row `focus` web: planned)
- **`PageHeader` (`title`, `subtitle`, `children` = badges, `actions`; `PAGE_TITLE_ID`)** — `components/ui/page-header` — header, badge and week control slot
- **`Banner`, `StateBlock` / `PageStateBlock`, `LockBadge` / `FinalizedBadge`, `GuardedLink`, `Button`/`ButtonLink`** — `components/ui/*` — past-week banner, beyond-range and Load error blocks, finalized badge with lock icon, links that the later leave guard (US-06-08-web) covers
- **`useRetryLoad` (`router.refresh()` in a transition)** — `hooks/use-retry-load.ts` — Try again of Load error
- **`formatCalendarRange`, `formatCalendarDate`, `formatCalendarDay`** — `features/i18n/utils/format-date.ts` — range label "Nov 23 – 29, 2026" from `weekStart`/`weekEnd` (ADR-020)
- **`isCalendarDate`, `isDateShape`, `searchParamsRecord`** — `lib/utils/` — parse `week` / `tab` (pattern 04, `.catch`)
- **`redirectIfSessionEnded`** — `@/features/auth` — `session_*` in the gate (pattern 06)
- **Page re-read on return** — `components/layout/page-reread-listener` and hooks (module map) — applies to every `(protected)` page
- **Next.js `redirect` in a streamed gate** — `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/redirect.md` ("in a streaming context … insert a meta tag") — the D-06-06 URL correction from inside `<Suspense>`

## Answered by the repository

| #   | Question                              | Answer                                                                                                                                                                                                                                                                                       | Source                                            |
| --- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| R1  | Which week opens without `week`?      | The current one, from the api (`currentWeekStart` / `GET /weeks/today`), never the browser clock                                                                                                                                                                                             | epic §7 Navigation, ADR-014 Web                   |
| R2  | A non-Monday date?                    | The planning-state `400` says which (`fieldErrors.week`, kept by `apiFailure` with `fields: ['week']`, `lib/api/errors.ts`): `monday` → `GET /weeks/of`, redirect to `?week=<its Monday>`; `calendar_date` (or a date `GET /weeks/of` refuses) → current week. The web never tests a weekday | D-06-06, api spec AC-2                            |
| R3  | Which badge?                          | `kind` `current` → Current week; `future` + `plannable` → Future week; `future` + not `plannable` → Not open for planning yet; `past` + `finalized` false/true → Not finalized / Finalized (lock icon)                                                                                       | api spec Response DTO; mockup `WEEK_KIND`         |
| R4  | When is Next week `aria-disabled`?    | `weekStart` ≥ `lastPlannableWeekStart` (the last plannable week and every week beyond it); Previous week never                                                                                                                                                                               | README Week control; mockup `weekNav`; BR-020 D40 |
| R5  | Is a week beyond the range Not Found? | No: a `200` with `plannable: false`; the Plan tab shows "This week is not open for planning yet" with Go to the current week                                                                                                                                                                 | README Week control; api spec AC-3                |
| R6  | Where is the finalized flag tested?   | On a mocked planning-state answer with `finalized: true` (D-06-02: nothing finalizes before EPIC-08)                                                                                                                                                                                         | D-06-02                                           |
| R7  | A calendar day chosen?                | Navigate to `?week=<that day>` and let the D-06-06 correction resolve the Monday, or call BFF `GET /api/weeks/of` first, then push the Monday — PLANNING picks one; neither computes a week                                                                                                  | D-06-06, ADR-014 Web                              |
| R8  | An unknown `tab` value?               | Plan (Zod `.catch`), as every URL param                                                                                                                                                                                                                                                      | pattern 04                                        |
| R9  | Copy of the frame?                    | Mockup `weekly-focus.js` (`en`/`uk`): title, subtitle, badges, banners, "You can plan up to 4 weeks ahead.", "This week", "Choose a week", "Go to the current week", tab names, "Couldn't load the weekly plan" + Try again                                                                  | README Precedence                                 |
| R10 | Limit backwards in the calendar?      | None: no `min`; the year `Select` and month navigation reach any past week                                                                                                                                                                                                                   | FR-032, BR-020 D40                                |
| R11 | Shown timezone?                       | None in this story: the frame shows calendar dates only (formatted UTC, ADR-020); `timeZone` is for later instants                                                                                                                                                                           | ADR-020                                           |

## Questions for the human

### Q1 [dependencies] — Previous / Next Mondays and the last plannable Sunday — blocking

- **Question:** The planning state (api spec, Response DTO) gives `weekStart`, `weekEnd`,
  `currentWeekStart`, `lastPlannableWeekStart` only. Previous week and Next week need the Mondays
  before and after `weekStart`; the calendar's dimming of later weeks (`DatePicker` `max`) needs
  the Sunday of the last plannable week. ADR-014 → Web and ADR-017 forbid the web to compute a
  week boundary. Where do these three dates come from?
- **Why it matters:** AC-2 (links) and AC-3 (dimmed weeks, limit) cannot be built without them;
  (c) adds an api story before this one.
- **Options:** (a) plain UTC calendar-date ±7 / +6 days on `YYYY-MM-DD` in the web (precedent:
  `date-picker/calendar-date.ts` `shiftMonth`) — timezone-free, but it is a week boundary in
  ADR-014's words, so it needs an ADR-014 note; (b) links to `?week=<weekStart − 1 day>` /
  `<weekEnd + 1 day>` resolved by D-06-06 — still ±1-day arithmetic and a redirect per click; the
  Sunday still missing; (c) a small api story adds `previousWeekStart`, `nextWeekStart` and
  `lastPlannableWeekEnd` to `GET /focus/planning-state` (as US-06-17-api amended a DONE story).
- **Recommended:** (c): keeps ADR-014 intact, one read, no redirect; the web only renders.

### Q2 [scope] — What the tabs show in this story — blocking

- **Question:** The tab contents are later stories (US-06-03-web Plan, US-06-10-web History,
  US-06-11-web Comparison). What does each tab body show here?
- **Why it matters:** fixes what AC-5 tests and what later stories replace.
- **Recommended:** the section card with its heading only (Weekly Plan / Version History /
  Planned vs Actual) and no body, except the beyond-range block on the Plan tab (AC-4); the
  Empty state ("No weekly plan yet", "No confirmed plan") stays with US-06-03-web (its AC-4).

### Q3 [states] — What is static and what waits for the read

- **Question:** The mockup's Loading keeps "the header and the week control" usable while the
  plan is read, but here the badge, the range label, Next's state and the URL correction all
  come from the planning-state read in a gate (pattern 06).
- **Recommended:** static frame = title, subtitle, tab links (built from the raw `week`/`tab`);
  the gate renders badge, week control, banner and tab body, its fallback a skeleton week control
  plus the skeleton card. Later plan reads nest their own `<Suspense>` under the gate, so the
  mockup's Loading holds from then on. Load error replaces the tab body ("Couldn't load the
  weekly plan", Try again).

### Q4 [navigation] — The corrected URL and its history entry

- **Question:** D-06-06 says "URL corrected". (1) Is a non-date corrected to `/weekly-focus`
  (no `week`) or to `?week=<current Monday>`? (2) Is the correction a replace (no history entry
  for the bad URL)? (3) Do Previous / Next / calendar keep `&tab=`?
- **Recommended:** (1) `/weekly-focus` keeping a valid `tab` (the default needs no param);
  (2) replace; (3) yes, the tab is kept when the week changes; week and tab links are pushes so
  Back steps through them (epic §7, README Tabs).

### Q5 [copy] — Past-week badge capitalisation

- **Question:** FR-032 and epic state 14 write "Past Week · Not Finalized / Finalized"; the
  mockup writes "Past week · Not finalized / Finalized" (Ukrainian "Минулий тиждень · Не
  фіналізовано"). The README lets the mockup decide copy only where the documents are silent.
- **Recommended:** the mockup's sentence case, as every other badge of the app; the words are
  the BRD's.

### Q6 [design] — The week calendar's keyboard and "This week"

- **Question:** The mockup moves by week with Arrow Up/Down and by day with Left/Right, skips
  dimmed weeks, and has a footer with the limit line and a This week button; the shared
  `DatePicker` has no footer and no "skip disabled" rule stated. Adopt the mockup as the week
  mode, added as options of the one component?
- **Recommended:** yes, options of `DatePicker` (week mode: selected range = `weekStart`…
  `weekEnd`, footer slot), so the date fields elsewhere are unchanged; promoted as a web pattern
  only if another feature needs it (backlog First implementations).

## Needs an ADR

None if Q1 is (c). Q1 (a) or (b) needs a note in ADR-014 → Web allowing timezone-free
calendar-day arithmetic on a Monday string.

## Drift

- `01-plan-draft.html` state Load error note: "A ?week= value that is not a Monday or not a date
  is the Not Found page". D-06-06 (owner, 2026-12-15, after the mockups) decides otherwise: the
  containing week, or the current week, with the URL corrected. D-06-06 wins.
- FR-032 / epic §7 copy "Past Week · Not Finalized" vs mockup "Past week · Not finalized": Q5.
- Epic §7 sample URLs use Nov 9; the README moves samples to the week of Nov 23 — sample data
  only.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states `empty` (frame, badge
  Current week, tabs), `week-picker` (calendar), `future` (Future week badge), `future-limit`
  (Next `aria-disabled`, dimmed weeks, limit line), `future-beyond` (not open block), `loading`,
  `error`. Copy and markup in `weekly-focus.js` → `WEEK_KIND`, `weekCalendar`, `weekNav`,
  `planSection` (loading / error / beyond), `page` (banners, tabs nav "Weekly Focus sections").
- `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` — states `past` (banner
  "This is a past week", badge Not finalized), `past-finalized` (banner "This week is finalized",
  badge with lock), and the tab links with `&tab=`.
