---
artifact_type: context
story: US-07-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T20:41:18Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: d295fecb52f7 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
---

# US-07-07-web — Context

## Story in one line

The Previous Week of the Dashboard says what kind of week it is, by a badge and a banner (not
finalized, finalized) or by a line (before the first week of use), and without a plan links to that
week's Contributions. Everything else on it is delivered.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-034

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-038

> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.

#### FR-049

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D61

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### D73

> - **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 18, 21, 22, 24, 28

> 18. Previous Week without confirmed plan: show No Confirmed Plan and historical Contributions; read-only, no retroactive plan creation.

> 21. Previous Week displays distinct **Past Week — Not Finalized** and **Past Week — Finalized** statuses.

> 22. Contributions changed before week finalization recalculate Actual and Insights; after finalization historical data are immutable.

> 24. Without a confirmed plan, disable comparison toggle and display No Confirmed Plan.

> 28. Navigation: Focus Goal → Goal Details; Edit Plan → Weekly Focus; Review Week → Weekly Reflection, preserving selected week context.

#### §3 past week

> - A past week is read-only for Weekly Planning even if not finalized. Contribution changes remain possible only under EPIC-04 rules until Reflection finalization.

#### §5 header

> - Header: **Alignment Dashboard**, period toggle (Current Week / Previous Week), visible selected date range, and historical finalization status where applicable. Any ‹ › arrows around the date range only switch between Current and Previous Week (A6). Notification bell, help icon, and "Your Projects" / "Next Steps" panels seen in mockups are not MVP requirements (A7).

#### §5 accessibility, stale values

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current. A failed background re-read (the return to the tab, a Workspace revision change) keeps the values already shown and shows no toast; a failed re-read after the tab's own save shows the Load error (EPIC-05 D-05-22, BRD FR-049).

#### §5 states of the Previous Week

> | No confirmed plan, previous | Historical sum | Unavailable | Disabled | No Confirmed Plan; historical Contributions; no Create Plan |

> | Previous Week, not finalized | Historical sum | Computed if eligible | Read-only | Past Week — Not Finalized; Review Week (delivered with EPIC-08, §11); actual may update |

> | Previous Week, finalized | Historical sum | Computed if eligible | Read-only | Past Week — Finalized; locked historical data |

> | Previous Week before the first week of use (BRD D61, D69) | Historical sum | Unavailable | Disabled | No finalization status and no Review Week: the week is outside Reflection |

#### AD-09

> **AD-09 — Previous Week Status.** Switch to Previous → show Past Week Not Finalized or Finalized; plan read-only in both → Reflection available where appropriate.

#### AD-13

> **AD-13 — Open Weekly Focus.** Select Edit Plan → open `/weekly-focus?week=YYYY-MM-DD` with selected week context; historical planning restrictions still apply.

#### AD-AC

> - **AD-AC-08:** Edit Plan opens Weekly Focus with selected week context and obeys past-week restrictions.

> - **AD-AC-09:** Review Week opens Reflection with selected week context; it is not offered for a week before the first week of use (AD-AC-53).

> - **AD-AC-24:** Without a confirmed plan, comparison is unavailable.

> - **AD-AC-26:** No plan leaves Focus/Unplanned percentages and comparisons unavailable.

> - **AD-AC-31:** Previous Week without confirmed plan shows historical Contributions and no retrospective Create Plan.

> - **AD-AC-32:** Previous Week differentiates Not Finalized and Finalized statuses.

> - **AD-AC-33:** Permitted pre-finalization edits to historical Contributions recalculate Actual and Insights.

> - **AD-AC-34:** Finalized historical data and resulting analytics remain immutable.

> - **AD-AC-53:** When the Previous Week is before the first week of use (BRD D61), the Dashboard shows its Tracked Time, no finalization status and no Review Week (BRD D69).

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

#### §8 screens 09, 10, 11

> | 09 | `/dashboard?period=previous` | Alignment Dashboard | Previous Week — Not Finalized | Approved; plan read-only, Contributions may change |

> | 10 | `/dashboard?period=previous` | Alignment Dashboard | Previous Week — Finalized | Approved; historical data locked |

> | 11 | `/dashboard?period=previous` | Alignment Dashboard | Previous Week — No Confirmed Plan | Approved; no retroactive plan creation |

#### §10 edge cases 7, 8, 20

> 7. Previous Week is calendar-past but not finalized; planning remains read-only while eligible Contributions can still change.

> 8. Week finalized with no confirmed plan; show No Confirmed Plan and immutable historical Contributions.

> 20. Date ranges and timezones use the fixed week timezone, not an ad hoc client clock conversion.

#### §11 failed fetch

> - Include loading, permission-denied, and recoverable server-error states; do not misrepresent a failed fetch as No Actual Data.

#### §11 delivery order

> - **Delivery order with EPIC-08.** This epic lists EPIC-08 as a dependency and EPIC-08 reuses this epic's calculations. The cycle is only apparent: the finalized state of a week comes from the `weeks` module introduced for EPIC-04 (ADR-014), so the Dashboard is delivered before Reflection. Until EPIC-08 ships, every past week is Not Finalized and **Review Week** (decision 28, AD-AC-09) is delivered with EPIC-08 — the backlog marks AD-AC-09 and state 10 as completed there.

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, calendar dates

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:

>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;

>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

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

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.

#### EPIC-07 — Previous Week

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.

> - For a past week the plan link reads **View Plan** instead of Edit Plan.

> - The banner of a finalized Previous Week says that its plan and recorded time are locked. It
>   does not say that the values of the page no longer change: a Goal's time in all weeks, its
>   Progress and its state are shown as they are now (AD-AC-54, BRD D73; owner, 2026-12-23).

### docs/stories/epic-07/decisions.md

#### D-07-01

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-02

> - **Status:** DECIDED

> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
>   Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
>   EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
>   and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
>   really finalized week.

#### D-07-06

> - **Status:** DECIDED

> - **Decision:** The loading state of the Dashboard shows a skeleton only for the sections that are
>   delivered. US-07-01-web draws the skeleton of the three Summary Cards; each later story adds the
>   skeleton of the section it delivers, together with that section. No skeleton stands for a section
>   that does not exist yet.

#### D-07-07

> - **Status:** DECIDED

> - **Decision:** US-07-01-web shows the "Current week" badge beside the title on the Current Week,
>   in the look of the Weekly Focus badge. The Previous Week has no badge until US-07-07-web, which
>   adds the badges of a past week and leaves the current one as delivered.

## Existing code

Paths under `apps/web/src/` unless they start otherwise; `an/` = `features/analytics/`.

| What | Where | Use |
| --- | --- | --- |
| `finalization`: `not_finalized`, `finalized`, `outside_reflection`; `null` only for `period: current` | `GET /api/v1/analytics/dashboard` (dependency spec), typed in `packages/api-client` | the one source of the status; no new endpoint, error or vector set |
| `getDashboard`, `DashboardWeek`, `toDashboardWeek` | `lib/api/get-dashboard.ts` | drops `finalization` today: the type and the body check get it |
| `requireDashboard` | `an/utils/require-dashboard.ts` | cached per render, so another gate costs no second read; `null` = Load error |
| Page: header (range, plan link, badge), pills, body | `app/[locale]/(protected)/dashboard/page.tsx` | the parts that wait for the read sit in `PeriodBoundary` |
| `CurrentWeekBadge` | `an/components/current-week-badge/` | from the URL only, nothing on the Previous Week; the current badge stays as delivered (D-07-07) |
| `WeekBadgeGate`, `WeekBannerGate` | `features/focus/components/` | the same badge and banner on Weekly Focus: an example, bound to that page's own read |
| `LockBadge` | `components/ui/lock-badge` | neutral badge with a lock and any label (R1) |
| `Banner` (`tone="info"`) | `components/ui/banner` | `role="status"`, title as `h2` |
| `.hint-line` + `.line-icon` | `styles/components.css` | the line of AC-4, as in `an/components/dashboard-gate/insights-section.tsx` |
| `NoPlanComparison` | `an/components/dashboard-gate/no-plan-comparison.tsx` | the Previous Week's title and text are delivered, without a link; the Current Week's Contributions link is the bare `/contributions` |
| `contributionListHref(locale, { from, to })` | `features/contributions/utils/contribution-filters.ts`, not exported from `index.ts` | address of that week's Contributions |
| `PlanLinkGate` | `an/components/plan-link-gate/` | View Plan of a past week with a plan: delivered |
| `insightView`, `DashboardGate` | `an/utils/`, `an/components/dashboard-gate/` | no editing link and no next-step read on the Previous Week: delivered |
| Labels `focus.page.badge.past`, `focus.page.badge.finalized` | `features/i18n/messages/{en,uk}.json` | exactly the two badge texts of AC-1 and AC-2, both languages |
| `dashboardWeek()` | `test/fixtures/dashboard-week.ts` | needs `finalization` |
| Specs the story makes wrong | `lib/api/get-dashboard.spec.ts` (`mapped` without `finalization`; `period: 'previous'` beside `finalization: null`), `an/components/dashboard-gate/index.spec.tsx` ("in %s on the %s week with %d minutes shows the block and two disabled pills (AC-5)" expects no link), `features/i18n/utils/app-shell-messages.spec.ts` (whole `dashboard` object); `page.spec.tsx` if the page gets a new part | change with the behaviour |
| `signUp(page)`, `bffCall`, `dashboardData` | `apps/web/e2e/` | a new account's Previous Week is always `outside_reflection` (R7). No option for time in the previous week: one `bffCall` to `POST /api/contributions` with a date of it makes it (D61) |

**Test cleanup** (story, owner, 2026-12-23), lines at the base commit, in `apps/web/e2e/`:

| File | Comments about the red run | `toBeDefined()` on message keys |
| --- | --- | --- |
| `dashboard.browser-spec.ts` | 110–111, 213, 240, 290 | 214, 241, 292, 340 |
| `no-horizontal-scroll.browser-spec.ts` | 97, 166, 234, 307 | 145, 148, 167, 240, 367 |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is `FinalizedBadge` the badge of AC-2? | Not as it is: its text is fixed to "Finalized". "Past week · Finalized" with a lock is `LockBadge` with the Weekly Focus label, as `WeekBadgeGate` does | `components/ui/finalized-badge`; Drift |
| R2 | Which badge has a week before the first week of use? | "Past week" / «Минулий тиждень», neutral, no status and no lock; a new key | mockup, `before-first-week` |
| R3 | Where do the banner and the line stand? | Under the period pills, above the cards; the line replaces the banner | mockup `dashboard.js` → `page` |
| R4 | What shows while the week is read, and on the Load error? | No past badge, banner or line: the status comes from the read. The skeleton does not change | `WeekBadgeGate`; epic §5; D-07-06 |
| R5 | Can a week before the first week of use have a plan? | No: only the current and later weeks are planned. AC-4 is always the state without a plan | BR-020; A2 |
| R6 | Does the page follow a change of the status or of the time? | Yes, the page re-read renders the gates again | module map → page re-read |
| R7 | Which states can a browser check reach? | Only `outside_reflection`, with and without time. A fresh user has no earlier week, and a table write is not allowed in browser checks. Not Finalized and Finalized are proven in component tests, as the Previous Week with a plan was in US-07-02-web and US-07-03-web | pattern 12; D-07-02; story Notes |
| R8 | Is Review Week drawn? | No control for it in any state, not even disabled. The line of AC-4 still says that the week has no review: that is the "why" the AC asks for, in the mockup's text | D-07-02; mockup |
| R9 | Does the Contributions link stand before the first week of use? | Yes, as in any Previous Week without a plan: the mockup draws it there with time. Zero minutes: Q1 | mockup, `before-first-week` |

## Questions for the human

### Q1 [acceptance] — blocking: the Contributions link in a week with no recorded time

- **Question:** Does the block without a plan link to that week's Contributions also when its Tracked
  Time is 0 min?
- **Why it matters:** AC-3 gives the link without a condition; the mockup draws it only when time is
  recorded. A new user's Previous Week normally has 0 min, so this is the state most of them see.
- **Recommended:** only with recorded time, as in the approved mockup: with 0 min the link opens an
  empty list.

### Q2 [copy] — "this week" or "that week" on the Previous Week

- **Question:** The mockup's banners, link and line say "this week" ("This week is not finalized",
  "View the contributions of this week"). Do they say "that week" / «той тиждень» here?
- **Why it matters:** every delivered text of the Previous Week says "that week" (US-07-01-web to
  US-07-05-web, chosen over the mockup), and "this week" is the other pill. Weekly Focus says "This
  week is finalized", but it has no such pair of pills. It fixes the strings and the tests.
- **Recommended:** yes, "that week" everywhere on the Previous Week:
  - not finalized: "That week is not finalized" — "The plan is read-only. Contributions of that week
    can still change, and the values here change with them." / «Той тиждень не фіналізовано» — «План
    доступний лише для перегляду. Внески того тижня ще можна змінювати, і значення тут зміняться разом
    із ними.»
  - finalized: "That week is finalized" — "Its plan and recorded time are locked." / «Той тиждень
    фіналізовано» — «Його план і записаний час заблоковано.»
  - link: "View the contributions of that week" / «Переглянути внески того тижня»
  - line: "That week is before your first week in Archipelago, so it has no review." / «Той тиждень
    передує вашому першому тижню в Archipelago, тож рефлексії для нього немає.»

### Q3 [copy] — the banner when the week has no plan

- **Question:** Without a confirmed plan the mockup keeps the same banners, which speak of a plan ("The
  plan is read-only", "Its plan and recorded time are locked"). Keep them, or drop the plan there?
- **Why it matters:** the block under it says there is no plan; a variant adds two texts per language
  and a condition.
- **Recommended:** keep one text per status: the state is approved with it, Weekly Focus does the same,
  and the block below says that a plan cannot be added.

## Needs an ADR

None.

## Drift

- Story Notes, "`FinalizedBadge` is reused": that component says only "Finalized", while AC-2 and the
  mockup need "Past week · Finalized". The shared part that fits is `LockBadge` (R1).
- Epic §5 table and the mockup show Review Week for a not finalized week; the epic (§11) and D-07-02 move
  it to EPIC-08.
- AD-AC-34 calls the analytics of a finalized week immutable; AD-AC-54 and D73 keep a Goal's time in all
  weeks live. The design README settles the banner: only the plan and the recorded time are locked.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`; texts (`en`, `uk`), icons and markup are in
`dashboard.js` → `WEEK_KIND`, `pastBanner()`, `comparison()` (branch without a version), `page()` (the
line).

| File | States |
| --- | --- |
| `09-dashboard-previous.html` | `not-finalized` (without its Review Week button), `finalized`, `no-plan`, `before-first-week`, `finalized-no-plan`. `updated` is US-07-08-web |
