---
artifact_type: context
story: US-06-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T12:59:04Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: d8ff700121af }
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

# US-06-19-web — Context

## Story in one line

The page frame of `/weekly-focus` (feature `focus`, under `(protected)`): the week in the URL
(`?week=<Monday>`, the current week without it), its kind badge, the week control (Previous /
range button with a week calendar on the shared `DatePicker` / Next, "Go to the current week"),
the past-week banners, the beyond-range block, and the Plan / Comparison / History tabs in
`&tab=` — every date read from `GET /focus/planning-state` (US-06-01-api + US-06-18-api), none
computed by the web (ADR-014 → Web, D-06-24). Tab contents are later stories. Replaces
US-06-01-web with the same ACs; its owner answers C1–C6 are reused, not asked again.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards.

#### Glossary — Week

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

#### Glossary — Finalized Week

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### §6 Week

> - **Week** — identified by its local Monday (`YYYY-MM-DD`); timezone snapshotted per week; status: Current / Future / Past·Pending / Past·Finalized. Source S6 D32; S8 §4.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 — D22

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-020 — D40

> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### D40

> - **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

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

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2 decision 2

> 2. Plans may be created for the current and future weeks only; retrospective creation is forbidden. A future week is at most 4 weeks after the current week (BRD D40).

#### §2 decision 11

> 11. Planning, comparisons, and version history live on `/weekly-focus`.

#### §2 decisions 21, 22

> 21. Past weeks' plans are read-only, even if Weekly Reflection has not finalized those weeks.
> 22. Finalized weeks' plan versions are permanently read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

#### §2 decision 32

> 32. The selected week is represented by `/weekly-focus?week=YYYY-MM-DD`, where the value is the Monday of that week.

#### §3 Finalized Week

> | Finalized Week | Week finalized through Reflection; historical records are immutable. |

#### §3 Week identification

> **Week identification:** `YYYY-MM-DD` identifies the local Monday in the relevant week's fixed timezone. The API must validate that the date is a Monday and resolve the same week consistently; it must not treat a date-only value as an arbitrary UTC timestamp.

#### §4.4 — range and past weeks

> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.
> - Past weeks: Weekly Plan is read-only even if the week is not finalized; no backdated Original Plan or version may be created.

#### §4.4 — finalized weeks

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

#### §7 state 07

> | 07 | Weekly Focus | `/weekly-focus?week=2026-11-16` | Ineligible Carried Goals | Warning per ineligible Goal; Confirm disabled until removal/replacement; selector must show **Nov 16–22, 2026**. |

#### §7 states 14, 15, 16

> | 14 | Weekly Focus | `/weekly-focus?week=2026-11-02` | Past Week / Read-only | Distinguish **Past Week · Not Finalized** (Reflection available) vs **Past Week · Finalized** (historical records locked); Weekly Plan read-only in both. |
> | 15 | Weekly Focus | `/weekly-focus?week=2026-11-23` | Future Week | Create or edit a future-week plan; confirmation and versioning permitted. |
> | 16 | Weekly Focus | `/weekly-focus?week=2026-11-23` | Unsaved Changes Warning | Modal with Stay on Page / Discard Changes; URL and selector both indicate **Nov 23–29, 2026**. |

#### §7 Navigation

> **Navigation:** `/weekly-focus` defaults to the current week; `?week=YYYY-MM-DD` is the URL source of truth for an explicitly selected week. Week navigation must support refresh and browser Back/Forward. Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only. A calendar in the week control opens any week (BRD D40).

#### §8 technical recommendation — URL

> - Use URL query params as week-selection state and invalidate/re-fetch comparison queries when relevant Contributions change.

#### §8 Week contract

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §10 QA — URL

> - [ ] URL, week selector, refresh and Back/Forward remain consistent.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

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

### docs/adr/ADR-010-session-generation.md

#### Decision — BFF

> - **BFF:** on `401 session_invalid` the BFF ends its local session (`GET /api/session/clear`,
>   web-patterns §11); NestJS never relies on the BFF to revoke anything.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — web

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, tags, calendar dates

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_
> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.
>   _(detail: `en-US` matches the dates drawn in the mockups, "Nov 23, 2026")_
> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — named styles

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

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
>   month and a year Select in the caption for a date that may be far away (Deadline). Drawn in
>   [Foundations](mockups/foundations/index.html) → Date picker.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — sample dates

> The
> sample dates follow the "today" of the other mockups (Sat, Nov 28, 2026: the current week is
> Nov 23 – 29), not the Nov 9 of EPIC-06 §7; in every state the URL and the week control show the
> same week. Dates, percentages and plurals follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md); a confirmation time is the server's, in
> the timezone of the week (ADR-014).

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
>   the range in `focus`.

#### D-06-24

> - **Decision:** Contract gap: `GET /focus/planning-state` (US-06-01-api) gives `weekStart`,
>   `weekEnd`, `currentWeekStart` and `lastPlannableWeekStart`, but the week control needs the
>   previous and next Mondays and the calendar needs the Sunday of the last plannable week, and the
>   web computes no week boundary (ADR-014 → Web, ADR-017). A new api story, US-06-18-api, adds
>   `previousWeekStart`, `nextWeekStart` and `lastPlannableWeekEnd` to that read, from the `weeks`
>   calendar operations; the rest of the read is unchanged. US-06-01-web is dropped and replaced by
>   US-06-19-web (same ACs, `depends_on: US-06-18-api`), which only renders these dates.

### docs/stories/epic-06/US-06-01-web/clarification.md

#### C1–C6 (owner answers reused by this story)

> - C1 (Q1): previous Monday, next Monday and the last plannable Sunday come from
>   `GET /focus/planning-state`, added by a new api story; the web computes none of them.
> - C2 (Q2): tab bodies are section cards with the heading only, plus the beyond-range block on Plan.
> - C3 (Q3): title, subtitle and tab links are static; everything else waits for the read.
> - C4 (Q4): non-date → `/weekly-focus`; corrections replace; the tab survives a week change; week
>   and tab links push.
> - C5 (Q5): past-week badges in sentence case.
> - C6 (Q6): week mode, dimmed-week skipping and footer are options of the shared `DatePicker`.

#### Q3 decision — Load error

> Load error replaces the tab body, with
> Try again.

#### Q2 decision — tab bodies

> Each tab body is its section card with the heading only; the Plan tab also shows the
> beyond-range block. No Empty state here (US-06-03-web).

## Existing code

- **Planning-state contract** — `packages/api-client` → `WeekPlanningStateResponseDto` (11 fields;
  `previousWeekStart` / `nextWeekStart` are `string | null`), `GetWeekPlanningStateData`
  (`/api/v1/focus/planning-state`, `week` required); `US-06-18-api/spec.md`. No `lib/api` adapter
  yet: add one beside `get-week-of.ts` (same shape: `Result`, `apiFailure` expecting
  `400 validation_failed` on `week` and `401 session_*`; never throws, never logs).
- **Week of a date** `GET /weeks/of` — `lib/api/get-week-of.ts`, BFF `app/api/weeks/of`: the
  D-06-06 correction; reuse.
- **Today and the current week** `GET /weeks/today` — `lib/api/get-today.ts`, BFF
  `app/api/weeks/today`: the current Monday when `week` is absent; `today` for the calendar ring.
- **Shared `DatePicker`** — `components/ui/date-picker/` (`value`, `onValueChange`, `today`, `min`,
  `max`, `clearable`, `yearSpan`, `align`; month/year caption Selects; `use-date-picker.ts`,
  `calendar-date.ts`): extend with the week mode, dimmed-week skipping and footer as options (C6);
  existing date fields unchanged.
- **UI primitives** — `components/ui/`: `PageHeader` (`PAGE_TITLE_ID`), `Banner` (`tone`
  info/warning/destructive), `PageStateBlock`, `FinalizedBadge` / `LockBadge`, `GuardedLink`,
  `ButtonLink`, `PillLink`, `DetailsSkeleton`.
- **Formatting** — `features/i18n`: `formatCalendarRange`, `formatCalendarDate` (`en-US` / `uk-UA`,
  `timeZone: 'UTC'`) for the range button; no new style.
- **Retry** — `hooks/use-retry-load.ts`, `hooks/use-refresh-transition.ts`: Try again of Load
  error (web-patterns §13). `lib/utils/is-date-shape`: shape check of `week`.
- **Navigation** — sidebar item `weeklyFocus` → `/weekly-focus` (`nav-items.ts`) and its `en` / `uk`
  label exist; today the catch-all `(protected)/[...rest]` renders Not Found for it.
- **Feature** — `features/focus/` is an empty directory: this story creates `index.ts` /
  `server.ts`.

## Answered by the repository

- **R1** Previous / next Mondays and the last plannable Sunday: `previousWeekStart`,
  `nextWeekStart`, `lastPlannableWeekEnd` of the planning state; the web computes none. _(D-06-24,
  C1, ADR-014 → Web)_
- **R2** No `week`: the current week — `weekStart` of `GET /weeks/today`, then the planning state
  for it; the URL stays `/weekly-focus`. _(§7 Navigation, C4)_
- **R3** Not a Monday: its week's Monday from `GET /weeks/of`, URL replaced; not a date:
  `/weekly-focus` (replace); a valid `tab` kept. _(D-06-06, C4)_
- **R4** Badge from `kind` + `finalized` + `plannable`: Current week / Future week / Past week · Not
  finalized / Past week · Finalized (lock icon, `FinalizedBadge`); a future week with
  `plannable: false` reads "Not open for planning yet" (mockup `WEEK_KIND.beyond`). _(C5, mockup 01)_
- **R5** Next week is `aria-disabled` on every week from the last plannable one on (mockup
  `week >= last`), described by "You can plan up to 4 weeks ahead." _(mockup 01 `weekNav`)_
- **R6** "Go to the current week" on every week whose `kind` is not `current`; the beyond-range
  block repeats it as its action. _(README → Week control; mockup `planSection`)_
- **R7** Banners above the tabs: finalized "This week is finalized" + locked text; not finalized
  "This is a past week" + read-only text (mockup `pastBanner`). _(README → Past weeks)_
- **R8** Title, subtitle and tab links static; badge, week control, banner and tab body behind one
  Suspense gate with a skeleton week control and card. _(C3, web-patterns §6)_
- **R9** Tab bodies: the section card with its heading (Weekly Plan / Version History / Planned vs
  Actual); Plan also shows the beyond-range block; no Empty state. _(C2)_
- **R10** Week and tab links push; a week change keeps `&tab=`. _(C4)_
- **R11** Calendar: week mode of the shared `DatePicker` as options — Up/Down by week, Left/Right by
  day, weeks after `lastPlannableWeekEnd` dimmed and skipped, footer with the limit line and This
  week. _(C6, mockup "Week calendar")_
- **R12** Week links are `GuardedLink`; the guard is armed by the plan-form stories, not here.
  _(web-patterns §13, WF-10)_
- **R13** Finalized weeks in tests come from the stubbed api answer (`finalized: true`); nothing
  finalizes before EPIC-08. _(D-06-02)_

## Questions for the human

### Q1 [acceptance] — The story changes proposed at US-06-01-web — non-blocking

- **Question:** The US-06-01-web clarification proposed story changes that its interview never
  applied: AC-1 adds the non-Monday / non-date correction (URL replaced, valid `tab` kept,
  D-06-06); AC-3 adds This week in the calendar footer; AC-5 adds that a week change keeps the
  tab and that each tab shows its section card with the heading only. Do they carry into this
  story's ACs?
- **Why it matters:** Today they live only in Notes and C2, C4, C6; an AC makes each a tested
  criterion of the spec.
- **Recommended:** Yes, all three, worded from C4, C6 and C2.

### Q2 [navigation] — "Go to the current week" and This week: which URL — non-blocking

- **Question:** Do "Go to the current week" (header and beyond-range block) and the calendar's
  This week link to `?week=<currentWeekStart>` (keeping `&tab=`) or to `/weekly-focus`?
- **Why it matters:** Fixes the hrefs the tests assert and whether the URL names the week after
  the jump (§7 Navigation: the URL is the source of truth for an explicitly selected week).
- **Recommended:** `?week=<currentWeekStart>` from the planning state, keeping a valid `tab`, as
  Previous / Next (C4); the URL then always names the week shown. Alternative: bare
  `/weekly-focus` (the target C4 gives a non-date), which always opens the current week even
  from an old tab, but leaves the URL without the week.

### Q3 [navigation] — A date the api cannot place — non-blocking

- **Question:** A `week` with the date shape that the api refuses (`400` from `GET /weeks/of` or
  the planning state, e.g. after `9999-12-20`, the last Monday US-06-18-api accepts): treat it as a
  non-date (replace to `/weekly-focus`, `tab` kept) or show Load error?
- **Why it matters:** D-06-06 covers "not a Monday" and "not a date"; this case is a valid
  calendar date that no week can hold.
- **Recommended:** As a non-date: replace to `/weekly-focus`. Load error stays for a failed read
  (`5xx`, network), where Try again can help.

### Q4 [navigation] — `previousWeekStart` / `nextWeekStart` is `null` — non-blocking

- **Question:** On the first readable week (`0001-01-01`) the api gives `previousWeekStart: null`
  (and `nextWeekStart: null` on `9999-12-20`). How is that arrow drawn?
- **Why it matters:** US-06-18-api leaves the `null` handling to this story (its spec → Out of
  scope).
- **Recommended:** `aria-disabled` with no `href`, like Next on the last plannable week, with no
  extra text; no test beyond the component case.

### Q5 [navigation] — An unknown `tab` value — non-blocking

- **Question:** `&tab=` with a value other than `comparison` / `history` (or repeated): show Plan
  and leave the URL, or replace the URL without `tab`?
- **Why it matters:** C4 corrects only `week`; web-patterns §4 drops an invalid param with
  `.catch` and no redirect.
- **Recommended:** Show Plan, no redirect (`.catch('plan')` in the one Zod schema of the page).

## Needs an ADR

None.

## Drift

- `mockup 01 "Load error" note vs D-06-06` — the note says a `?week=` that is not a Monday or not
  a date is the Not Found page; D-06-06 (owner) wins: the week of that date, or the current week,
  with the URL corrected.
- `mockup 01 "Loading" note vs C3` — the note keeps the week control usable while the week is
  read; C3 (owner, this page) puts the badge, week control, banner and tab body behind the read
  with a skeleton week control.
- `FR-032 / epic §7 state 14 "Past Week · Not Finalized" vs mockup` — C5 (owner): sentence case,
  "Past week · Not finalized" / "Past week · Finalized".

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Empty (header, badge,
  week control, tabs), Week calendar, Future week, Last plannable week (Next `aria-disabled`,
  calendar limit), Beyond the limit, Loading, Load error. Drawing code:
  `weekly-focus.js` → `WEEK_KIND`, `weekCalendar`, `weekNav`, `planSection`, `page`.
- `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` — Past week (not
  finalized; finalized): badge and banner above the tabs; tab links with `aria-current="page"`.
- `docs/design/mockups/foundations/index.html` → Date picker, the shared calendar the week mode
  extends.
