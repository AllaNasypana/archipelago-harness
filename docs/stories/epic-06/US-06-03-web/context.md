---
artifact_type: context
story: US-06-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T15:03:08Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 703edcb9603c }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 703edcb9603c }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 5d84d25a944e }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 5d84d25a944e }
---

# US-06-03-web — Context

## Story in one line

The Plan tab of `/weekly-focus` reads the week's plan (`GET /focus/plans/{week}`, US-06-03-api)
in its server gate and shows either the Current version read-only (rows in plan order, stored
Planned Attention, total, version badge, Needs Review with the unallocated share, confirmation
time in the week's timezone, live Completed / archived / Project-archived badges) or, without a
plan, the Empty state (current or plannable future week: Create Weekly Plan) or "No confirmed
plan" (past week); Edit Plan appears only on a week that can still be planned.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — plan versions

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### Glossary — Unallocated, No Confirmed Plan

> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

#### FR-028

> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards.

#### FR-049 — inline status

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2 decisions 21, 23, 28, 30

> 21. Past weeks' plans are read-only, even if Weekly Reflection has not finalized those weeks.

> 23. A week ending without a confirmed plan has **No Confirmed Plan**; do not create Original Plan retrospectively.

> 28. A plan with total Planned Attention below 100% can be confirmed; display its unallocated percentage and **Needs Review** status.

> 30. A Goal that becomes Completed/Archived *after* a plan is confirmed may remain in later versions with a warning; newly adding an ineligible Goal is forbidden. This differs from the first-confirmation Carry Forward Draft rule in decision 18.

#### §3 Concepts

> | Original Plan | First confirmed snapshot, version 1; never overwritten. |
> | Current Plan | Most recently confirmed snapshot for the week. |

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

> | Needs Review | Plan whose total Planned Attention is below 100%; valid but underallocated. |

#### §4.3 order of a version

> - A new order of the Focus Goals is not a substantive change (BRD D41): saved alone, it updates the order of the plan and writes no version; every version is shown in the current order of the plan.

#### §4.4 Week Lifecycle

> - Past weeks: Weekly Plan is read-only even if the week is not finalized; no backdated Original Plan or version may be created.

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.
> - If the week has no confirmed plan, show `No Confirmed Plan` for past-week history/Reflection rather than inventing a plan.

#### WF-09, WF-12

> 2. Display the last confirmed plan and Version History read-only, or No Confirmed Plan.

> ### WF-12 — No Confirmed Plan
>
> 1. Open a week without a confirmed plan.
> 2. Current/future week: allow creation; use carry-forward if an immediately previous confirmed plan exists.
> 3. Past week: show read-only No Confirmed Plan; never backfill Original v1.

#### WF-AC-03, 09, 10, 14

> - **WF-AC-03:** Past weeks cannot receive new plans.

> - **WF-AC-09:** A plan below 100% can be confirmed with Needs Review.
> - **WF-AC-10:** Unallocated Attention is displayed when total is below 100%.

> - **WF-AC-14:** Current Plan is the latest confirmed version.

#### WF-AC-27, 28, 29

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.
> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.
> - **WF-AC-29:** A week without a confirmed plan has no Original Plan.

#### §7 states 01, 08, 14, 15

> | 01 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Empty / First Plan | No plan, Create Weekly Plan CTA. |

> | 08 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Original Plan Confirmed | Original v1 and Current v1 labels; Edit Plan and Version History. |

> | 14 | Weekly Focus | `/weekly-focus?week=2026-11-02` | Past Week / Read-only | Distinguish **Past Week · Not Finalized** (Reflection available) vs **Past Week · Finalized** (historical records locked); Weekly Plan read-only in both. |
> | 15 | Weekly Focus | `/weekly-focus?week=2026-11-23` | Future Week | Create or edit a future-week plan; confirmation and versioning permitted. |

#### §8 EPIC-02, EPIC-03

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible.

> - A confirmed Goal becoming Completed/Archived may remain in later saved versions with a warning.
> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

#### §8 Technical recommendations — thin BFF

> - Keep all business rules authoritative in NestJS; Next.js BFF remains thin and holds no business authority.

#### §9 rows

> | Total <100% | Show unallocated share; allow confirmation; persist Needs Review. |

> | Confirmed Goal later inactive | Keep in later versions with warning; block newly adding inactive Goals. |

> | Past week not finalized | Plan read-only; Reflection may remain available. |
> | Past week finalized | Plan and finalized historical data read-only. |
> | Past week without plan | No Confirmed Plan; no retrospective Original v1. |

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-017

> | PRJ-BR-017 | Goals belonging to an archived Project remain in the current Weekly Focus, marked Archived with a warning; plans are not automatically changed. |

#### PRJ-AC-027

> - **PRJ-AC-027:** Goals already in Weekly Focus remain in place and display Archived status/warning.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.4 Weekly Focus

> - A Completed Goal already in the current Weekly Focus stays there until the user manually saves a changed plan in Weekly Focus; completion does not automatically remove it. Weekly Reflection never changes plans (C13).
> - An archived Goal already in Weekly Focus stays there with an Archived warning.

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in current Weekly Focus with Archived warning.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — web

> - `apps/web` formats instants for display in the user's locale and timezone; it sends and
>   receives the wire formats above.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-019-list-reads.md

#### Server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

#### One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Instants

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

#### Named styles, numbers

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_
> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

#### Server and client

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function. Where the two
>   runtimes could still differ (the ICU data of an old browser), the value is formatted in a
>   Server Component and passed down as text. _(detail)_

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Badges, Goal statuses

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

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

#### EPIC-06 — sample dates, confirmation time

> same week. Dates, percentages and plurals follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md); a confirmation time is the server's, in
> the timezone of the week (ADR-014).

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time. Every snapshot in History is listed in the
>   current order of the plan.

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it below 100%, and Edit Plan as an `outline`
>   button in the heading row; no Expected column.

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read. Refines D-06-12:
>   US-06-03-api changes the confirm's response and its e2e accordingly.

### docs/stories/epic-02/decisions.md

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

### docs/stories/epic-03/decisions.md

#### D-03-05 — Weekly Focus bullet

> - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.

## Existing code

| What                                                                                                                                | Where                                                                                                                                  | Use                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency contract (US-06-03-api spec)                                                                                             | `GET /api/v1/focus/plans/{week}`                                                                                                       | `200` `{ weekStart, timeZone, plan \| null }`, `no-store`; errors only `400 validation_failed` (`week`), `401 session_*`; no `403`/`404` |
| Generated types                                                                                                                     | `packages/api-client` → `GetWeeklyPlanData`, `WeeklyPlanResponseDto`, `…VersionResponseDto`, `…GoalResponseDto`, `…ProjectResponseDto` | type the adapter; never edit                                                                                                             |
| `getWeekPlanningState` (path `satisfies …['url']`, token, `no-store`, timeout, `apiFailure`, runtime shape check)                   | `apps/web/src/lib/api/get-week-planning-state.ts`                                                                                      | template for a new server-only `getWeeklyPlan(week)` adapter                                                                             |
| Page and the Plan section card (`h2#week-tab-title` "Weekly Plan", beyond block, Load error)                                        | `app/[locale]/(protected)/weekly-focus/page.tsx`, `features/focus/components/week-tab-gate`                                            | extend the Plan tab's content here; Comparison and History untouched                                                                     |
| `requireWeekView` (`React.cache`, redirects, `null` = Load error), `weekBadgeKind`                                                  | `features/focus/utils/`                                                                                                                | the corrected `weekStart`, `kind`, `finalized`, `plannable` to branch on                                                                 |
| `WeekLoadError` (StateBlock + Try again), `StateBlock`, `Banner`                                                                    | `features/focus/components/week-load-error`, `components/ui/state-block`, `components/ui/banner`                                       | plan read failure; Empty and "No confirmed plan" blocks                                                                                  |
| `GoalStatusBadge` (Completed `badge-info` + check); `badge badge-neutral` with goals `details.archived` / `details.projectArchived` | `components/ui/goal-status-badge`; `features/goals/components/goal-table`                                                              | row badges, same labels as Goals pages                                                                                                   |
| `formatDateTime(locale, instant, timeZone)`, `formatPercent(locale, 0–100)`                                                         | `features/i18n/utils/format-date.ts`, `format-number.ts`                                                                               | confirmation time, Planned, Total, Not allocated                                                                                         |
| `.data-table*`, `.section-heading-row`, `.hint-line`, `.badge-accent`, `.badge-warning`; `buttonVariants`                           | `styles/components.css`, `styles/button-variants`                                                                                      | the read view, mockup classes already exist                                                                                              |
| `redirectIfSessionEnded`                                                                                                            | `@/features/auth`                                                                                                                      | `session_*` from the plan read (pattern 06)                                                                                              |
| `PageRereadListener`                                                                                                                | `components/layout/page-reread-listener` in `(protected)/layout.tsx`                                                                   | D-05-18 already re-reads the server gate via `router.refresh()`; nothing to add                                                          |
| Goal Details route                                                                                                                  | `/[locale]/goals/[id]`                                                                                                                 | target of the Goal name link                                                                                                             |

## Answered by the repository

| #   | Question                                               | Answer                                                                                                                                                                                                                               | Source                                              |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| R1  | Where is the plan read?                                | In the Plan tab's server gate through a new `lib/api/get-weekly-plan.ts`; no BFF route handler, no TanStack query                                                                                                                    | story Notes; ADR-019 Server gate; pattern 06        |
| R2  | Which week is read?                                    | `view.weekStart` of `requireWeekView` (already corrected to a Monday, D-06-06), so the read never gets a `400` for `week`                                                                                                            | `require-week-view.ts`                              |
| R3  | Plan read fails?                                       | `session_*` → `redirectIfSessionEnded`; any other failure → the existing `WeekLoadError` in the card                                                                                                                                 | pattern 06; README Messages; US-06-19-web           |
| R4  | A week beyond the D40 range?                           | Keeps the beyond block of US-06-19-web; it cannot have a plan, so no Empty and no Create                                                                                                                                             | BR-020 D40; `week-tab-gate`                         |
| R5  | When are Create Weekly Plan and Edit Plan shown?       | Only on a week that is `plannable` and not `finalized` (planning state); past and finalized weeks show none                                                                                                                          | WF-AC-03, 27, 28; FR-032; §4.4                      |
| R6  | Version badge text?                                    | `version` 1 → "Original · Current v1"; N > 1 → "Current vN", and the confirmation line adds "· Original Plan v1 is kept in Version History" (mockup 08 `saved`). `badge-accent`                                                      | README Confirmed view; mockup 08                    |
| R7  | Total, unallocated, Needs Review?                      | Shown from `totalPlannedAttention`, `unallocated`, `needsReview` of the response; the web computes no rule. Needs Review `badge-warning` with a warning icon beside the version badge; "Not allocated: N%" under Total in the footer | root AGENTS §3.2; epic §8; mockup 08 `needs-review` |
| R8  | Badge of an inactive Goal?                             | One badge per row, first of: Project archived → Archived → Completed (mockup `ineligible`); one hint line under the table when any row has one; allocation unchanged                                                                 | mockup 08 `inactive`; BR-022; D-06-03               |
| R9  | Goal cell?                                             | `th scope="row"`: Goal name as a link to Goal Details, badge beside it, Project name as a muted line under it; columns Focus Goal and Planned Attention ("Planned" below `sm`); footer row Total                                     | mockup 08 note, `snapshotTable`; README Tables      |
| R10 | Confirmation time?                                     | `formatDateTime(locale, confirmedAt, timeZone)` with the response's `timeZone`, in a `<time dateTime>`                                                                                                                               | ADR-020 Instants; README sample dates               |
| R11 | Row order?                                             | As the api returns it (plan order); no client sort                                                                                                                                                                                   | BR-020 D41; §4.3; README Where the order lives      |
| R12 | Copy                                                   | `en` / `uk` texts of mockups 01 (Empty: "No weekly plan yet"), 08 (read view), 11 (`past-empty`: "No confirmed plan") in `weekly-focus.js`; existing `focus.page.sections.plan` heading kept                                         | README Precedence; pattern 10                       |
| R13 | Carry Forward offer, Comparison/History without a plan | Not here: US-06-09-web; US-06-10-web AC-3, US-06-11-web AC-4                                                                                                                                                                         | backlog                                             |

## Questions for the human

### Q1 [scope] — not blocking

- **Question:** The story places Create Weekly Plan (AC-4) and Edit Plan (AC-5) here and leaves
  their action to US-06-02-web (AC-1) and US-06-07-web (AC-1). Until then: (a) a real
  `<button type="button">` (Create `default`, Edit Plan `outline`) with no action yet, wired by
  those stories; or (b) the same buttons `aria-disabled` until then?
- **Why it matters:** the spec's AC wording, the tests (presence, name and variant only), and
  whether a later story only adds a handler or also removes `aria-disabled`.
- **Recommended:** (a). The story asks for the buttons and their place; the epic branch is merged
  only after both stories (stage map → git), so no user sees an idle button, and the later
  stories only add a handler.

### Q2 [a11y] — not blocking

- **Question:** Mockup 08 puts the version and Needs Review badges inside the `h2`, which also
  names the card and the table (README Tables). The names then read "Weekly Plan Original ·
  Current v1 Needs Review". Keep that, or put the badges beside the `h2` in the heading row?
- **Why it matters:** the accessible names tests query by (ADR-001), and what screen readers say
  for the table.
- **Recommended:** beside the `h2`, same look; the heading and table stay "Weekly Plan", and the
  badges are read as text after it.

## Needs an ADR

None.

## Drift

- Epic §7 state 08 "Edit Plan and Version History" vs README EPIC-06 → Tabs (no Version History
  button) and epic §7 Navigation (tabs): History is a tab; this story adds no button for it.
- Mockup 01 `error` note ("a `?week=` that is not a Monday … is the Not Found page") vs D-06-06:
  the decision wins and is already built (US-06-19-web).

## Mockups (web)

| File                                                                  | States to open                                                                                                              |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html`     | `confirmed`, `needs-review`, `inactive`, `saved` (Current v2 line), `future-confirmed`                                      |
| `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html`         | `empty` (current week), `future` (future week Empty), `loading`, `error`                                                    |
| `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` | `past` (Plan tab, not finalized, with a plan), `past-finalized`, `past-empty`                                               |
| `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js`            | `planSection` (confirmed and empty branches), `snapshotTable`, `goalCell`, `ineligible`, `text` — markup and `en`/`uk` copy |
