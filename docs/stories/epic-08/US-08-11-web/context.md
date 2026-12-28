---
artifact_type: context
story: US-08-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T10:32:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: ff3d77a80b4d }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: ff3d77a80b4d }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-11-web — Context

## Story in one line

The header of the Dashboard gets the link Review Week for a Previous Week that is not finalized; it
opens the Reflection page of that week, and after the week is finalized there the Dashboard shows it
as Finalized, without the link.

Not in this story: the link of the past-week banner of Weekly Focus (US-08-12-web), the Updated notice
(US-08-13-web), the pass in real Safari (US-08-01-ops), any change of the api or of the Reflection page.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-034

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-038

> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.
> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### WR-AC-06

> | WR-AC-06 | Navigation from Dashboard preserves the selected week context. |

#### WR-AC-34, 39, 40

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-39 | Contributions belonging to a finalized week cannot be changed. |
> | WR-AC-40 | Historical Progress Events and Weekly Plan versions governed by the finalized week cannot be modified. |

#### §4 — week context

> - Dashboard navigation into Reflection preserves the selected historical week context.
> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### §11 — EPIC-07

> - Dashboard navigation to Reflection retains the selected week.
> - A finalized week remains available for historical Dashboard viewing without permitting mutations.

#### §12 — Review Week

> - Dashboard **Review Week** (EPIC-07 decision 28, AD-AC-09) and the Finalized status of the previous week (EPIC-07 state 10) are completed in this epic.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### Decisions 21, 28

> 21. Previous Week displays distinct **Past Week — Not Finalized** and **Past Week — Finalized** statuses.

> 28. Navigation: Focus Goal → Goal Details; Edit Plan → Weekly Focus; Review Week → Weekly Reflection, preserving selected week context.

#### §5 — states of the Previous Week

> | Previous Week, not finalized | Historical sum | Computed if eligible | Read-only | Past Week — Not Finalized; Review Week (delivered with EPIC-08, §11); actual may update |
> | Previous Week, finalized | Historical sum | Computed if eligible | Read-only | Past Week — Finalized; locked historical data |
> | Previous Week before the first week of use (BRD D61, D69) | Historical sum | Unavailable | Disabled | No finalization status and no Review Week: the week is outside Reflection |

#### AD-14

> **AD-14 — Open Weekly Reflection.** Select Review Week → navigate to Reflection with selected week context; Reflection owns manual finalization.

#### AD-AC-09, 32, 34, 53, 54

> - **AD-AC-09:** Review Week opens Reflection with selected week context; it is not offered for a week before the first week of use (AD-AC-53).

> - **AD-AC-32:** Previous Week differentiates Not Finalized and Finalized statuses.

> - **AD-AC-34:** Finalized historical data and resulting analytics remain immutable.

> - **AD-AC-53:** When the Previous Week is before the first week of use (BRD D61), the Dashboard shows its Tracked Time, no finalization status and no Review Week (BRD D69).

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

#### §8 — state 10

> | 10 | `/dashboard?period=previous` | Alignment Dashboard | Previous Week — Finalized | Approved; historical data locked |

### docs/adr/ADR-001-web-testing.md

#### Decision — what must be tested

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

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

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-07 — plan link, finalized banner

> - For a past week the plan link reads **View Plan** instead of Edit Plan.

> - The banner of a finalized Previous Week says that its plan and recorded time are locked. It
>   does not say that the values of the page no longer change: a Goal's time in all weeks, its
>   Progress and its state are shown as they are now (AD-AC-54, BRD D73; owner, 2026-12-23).

#### EPIC-08 — Links from the earlier epics

> Links from the earlier epics, drawn with these mockups: **Review Week** of the Dashboard
> (EPIC-07 AD-AC-09) and the link of the past-week banner of Weekly Focus (EPIC-06 → Past weeks)
> open the week page.

### docs/stories/epic-05/decisions.md

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/stories/epic-07/decisions.md

#### D-07-02

> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
>   Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
>   EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
>   and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
>   really finalized week.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-02

> A pending week is read live. The Dashboard and
> Weekly Focus stay live.

#### D-08-03

> - **Decision:** No, as delivered. FR-039 ties the notice to a saved Contribution, plan or progress,
>   and D75 lists the data whose difference counts: time, plan and attention, each Goal's time in all
>   weeks, progress, name, state and row order. The status of the week is in neither. The Dashboard
>   shows the new status without the notice.

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
> by whole weeks, on a local database only, never as an endpoint and never in the production build.

#### D-08-06 item 5

>   5. D-07-02 (Review Week, AD-AC-09, 53, AD-14, state 10): US-08-11-web; AD-AC-32, 34 on a really
>      finalized week: US-08-11-api, US-08-11-web.

#### D-08-10

> - **Decision:** The Reflection read models name the status of a past week `pending` (Pending
>   Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
>   `not_finalized` / `finalized` / `outside_reflection`.

#### D-08-18

> Such a week exists only in local data finalized before
> US-08-10-api or by SQL; tests seed kept values or finalize through the application

## Existing code

Paths under `apps/web/`; `analytics/` = `src/features/analytics/`, `reflections/` = `src/features/reflections/`.

| What | Where | Use |
| --- | --- | --- |
| `requireDashboard(locale, period)` | `analytics/utils/require-dashboard.ts` | The one read of a render (`React.cache`): gives `weekStart` and `finalization` (`not_finalized`, `finalized`, `outside_reflection`, `null` on the current week). No new read, no BFF route |
| `PlanLinkGate` | `analytics/components/plan-link-gate/` | The precedent: gate in the header, `ButtonLink` outline with an icon, `KeptContent` around every outcome. Renders nothing without a plan |
| `PageHeader` `actions` | `src/app/[locale]/(protected)/dashboard/page.tsx` | One `PeriodBoundary` (fallback `null`) with `PlanLinkGate`; the place of the second link |
| `reflectionWeekHref(locale, weekStart)` | `reflections/utils/reflection-week-href.ts` | The address of the week page. Not exported from `reflections/index.ts` yet; do not write a second one |
| `PastWeekBadgeGate`, `PastWeekNotice` | `analytics/components/` | Already show the three statuses of the Previous Week (US-07-07-web); not changed |
| `KeptContent` | `analytics/components/kept-content/` | Keeps a gate's output over a failed background re-read |
| `useFinalizeWeek` | `reflections/hooks/use-finalize-week.ts` | After the answer of the server: `router.refresh()`, online and with the page still open; never `reportDashboardSave()` |
| Messages | `src/features/i18n/messages/{en,uk}.json` → `dashboard.viewPlan` | The new label goes beside it, in both files |
| `dashboardWeek({ period: 'previous', finalization })` | `src/test/fixtures/dashboard-week.ts` | Fixture of the component tests |
| `signUp`, `dashboardData`, `pastWeekData`, `previousWeekTime`, `moveBackWeeks` | `e2e/` | After `pastWeekData` (one week back) the data is in the Previous Week, not finalized. A new account that is not moved has a Previous Week before its first week of use |

Traps:

- `dashboard/page.spec.tsx` expects `actions` to be a `PeriodBoundary` itself, with exactly one
  `PlanLinkGate` inside whose props are `{ locale, searchParams }`. A wrapper around the boundary, or two
  boundaries side by side, breaks it.
- With neither link (a current week without a plan, a finalized week without a plan) an empty wrapper in
  the header would still add its gap below `sm`.
- `dashboard-gate/` and the two past-week parts have specs for all three statuses; they stay as they are.
- Browser checks: Tab reaches links in WebKit with `Alt+Tab` (see `e2e/dashboard.browser-spec.ts`). The week
  is finalized through the page or the BFF, never by SQL (D-08-18).
- Row DB-21 of `docs/runbooks/keyboard-verification.md` lists the Tab stops of this page without Review
  Week; US-08-01-ops owns the runbook.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does Review Week stand and how does it look? | In the header actions after View Plan: `outline`, icon `notebook-pen`, `w-full whitespace-nowrap sm:w-auto`; the two in `flex flex-col gap-2 sm:flex-row` | `dashboard.js` of the approved mockups, lines 145–177; README → Actions, Page header |
| R2 | What is its text? | "Review Week" / «Рефлексія тижня» | `dashboard.js`, line 168; BRD FR-040 |
| R3 | When is it shown? | Only when `finalization` is `not_finalized`. Not on the current week, a finalized week or a week before the first week of use; absent, not disabled | EPIC-07 §5, AD-AC-53, D69; mockup states |
| R4 | Also without a plan or without time? | Yes: it depends on the status only. The mockup draws it in "No Confirmed Plan", where View Plan is absent; a week can be finalized without a plan and without Contributions | `dashboard.js` (`view.kind === 'past'`); BR-029 |
| R5 | Which week does it open? | The api's `weekStart` of the read, as `/reflection?week=<Monday>`; the web computes no date | WR-AC-06, ADR-014 → Web |
| R6 | May `analytics` import `reflections`? | Yes, through `index.ts`: `reflections` imports only `auth`, `contributions` and `i18n`, so there is no cycle | the imports of both features; web-patterns §8 |
| R7 | What do a failed first read and a failed background re-read show? | No link; the link already shown stays | `PlanLinkGate`, D-05-22 as delivered in US-07-08-web |
| R8 | How does the user return to the Dashboard? | By browser Back, to `?period=previous`, or by the sidebar, to the current week, then Previous Week. No source names a link from Reflection to the Dashboard, so none is added | FR-034; README → EPIC-08 |
| R9 | Does Back show the new status? | By the code, yes: the `router.refresh()` after the finalization drops the pages the router keeps for Back, so the Dashboard is read again. Needs a browser check; the exception is Q1 | `next/dist/client/components/router-reducer/reducers/refresh-reducer.js` (`invalidateBfCache`), Next.js 16.4.5 |
| R10 | Does the Updated line appear after a finalization? | No: `weekSnapshot` leaves the status out, and a finalization is not reported as a save | D-08-03; `analytics/utils/week-snapshot.ts` |
| R11 | What is "the same attention" of AC-3? | Tracked Time, shares, Planned, Δ and insights of the week. A Goal's time in all weeks, Progress, name and state stay live on the Dashboard | AD-AC-34, AD-AC-54, D-08-02; README → EPIC-07 |
| R12 | What makes the plan and time unchangeable "from there"? | Delivered: the Dashboard edits neither; View Plan opens a read-only past week, and the Contributions of a finalized week have no Edit or Delete (`weekFinalized`). The story proves it and adds no lock | BR-020, BR-029; `contributions/utils/is-editable-contribution.ts`, `focus/components/week-tab-gate/` |

## Questions for the human

### Q1 [states] — not blocking

- **Question:** The user confirms Finalize Week and presses browser Back while the dialog still says
  Finalizing… . The Dashboard may then show the week as Not finalized, with Review Week, although the server
  has finalized it. Is that acceptable until the Dashboard is read again?
- **Why it matters:** a page that was left does not refresh (`useFinalizeWeek`), so Back can show the kept
  Dashboard, and the 5-second check takes the tab's own change as known and re-reads nothing
  (web-patterns §13; read from the code, not reproduced). It ends with a return to the tab, a reload,
  another visit or the next change in the Workspace. Closing the gap means a change outside this feature.
- **Recommended:** accept it. The old link does no harm: it opens the week, which is shown as Finalized. The
  approved spec of US-08-09-web already accepts that a page left at that moment "may say Pending". Do not
  report the finalization as a save to force a re-read: the Updated line could then appear after it for a
  change made elsewhere, against D-08-03.

## Needs an ADR

None.

## Drift

- The epic packet holds older text of README → Foundations — Tables and → EPIC-08. The story has no table;
  the paragraph on the links is quoted from the README as it is now.
- The module map, row `analytics` (web), says "Review Week comes with EPIC-08 (D-07-02)": to be updated at
  the acceptance of this story.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`:

- `09-dashboard-previous.html` — with Review Week: Not Finalized, No Confirmed Plan, Updated Actual;
  without it: Finalized, Finalized · No Confirmed Plan, Previous Week before the first week of use.
- `dashboard.js` — the header with both links (`pageHeader` call).

The link leads to `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html`, delivered.
