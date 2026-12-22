---
artifact_type: context
story: US-06-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T09:17:39Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 76cdcb6e05e3 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
---

# US-06-10-web — Context

## Story in one line

The History tab of `/weekly-focus?week=<Monday>&tab=history` lists every confirmed version of the
week's plan, newest first and not paged, each with its number, the Original / Current labels, its
server confirmation time in the week's timezone, its Goal count, total and Needs Review as the api
gives them; View opens that version's read-only snapshot under the list (stored allocations, Goals
in the plan's current order, names and states read live); a week without a confirmed plan shows an
empty block (FR-030, BR-020, WF-AC-13, 18, 19, D-06-20).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Plan Version, Original Plan, Current Plan

> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### Glossary — No Confirmed Plan

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-019 (cont., D44) — History

> The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005 — Tables

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.2 decisions 13, 16

> 13. Every confirmation or subsequent save stores a complete, immutable snapshot of the plan.

> 16. Version History exposes version number, confirmation date/time, and a read-only snapshot.

#### §3 Order of Focus Goals

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §4.3 Editing and Versioning (History)

> - A new order of the Focus Goals is not a substantive change (BRD D41): saved alone, it updates the order of the plan and writes no version; every version is shown in the current order of the plan.

> Past weeks and earlier versions in Version History are marked by their total only.

> - Display read-only Version History with accurate version numbers and server timestamps. A selected historical version shows its own exact allocations, not live recalculated values.

#### §4.4 No Confirmed Plan

> - If the week has no confirmed plan, show `No Confirmed Plan` for past-week history/Reflection rather than inventing a plan.

#### WF-05

> ### WF-05 — Review Version History
> 1. Open **Version History** for a selected week.
> 2. Select a version with its timestamp and label (Original/Current where applicable).
> 3. View its immutable Focus Goal list and Planned Attention in read-only mode.

#### WF-AC-13, WF-AC-18, WF-AC-19

> - **WF-AC-13:** Original Plan remains unchanged after later edits.

> - **WF-AC-18:** Version History shows version number, server timestamp, and read-only snapshot.
> - **WF-AC-19:** Previous versions cannot be modified.

#### §7 state 11, Navigation

> | 11 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Version History / Read-only Snapshot | Accurate versions, timestamps, and frozen allocations. |

> Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only.

#### §8 EPIC-03 — names

> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

### docs/stories/epic-06/decisions.md

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

#### D-06-20

> - **Decision:** Version History is `GET /focus/plans/{week}/versions` (`listWeeklyPlanVersions`),
>   answering `200` for any valid Monday with `{ weekStart, timeZone, version, items }`, not paged:
>   `version` is the Current number (`0` without a plan, `items` empty). Each item, newest first, is
>   a whole snapshot: `number`, `confirmedAt`, `original`, `current`, `goals` (the plan read's Goal
>   row), `totalPlannedAttention`, `unallocated`, `needsReview`. No per-version read. A Goal a later
>   version dropped is listed after the plan's current Goals (settles the D-06-11 hand-off).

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

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate, one place

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, instants, styles, plurals

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(messages, count, locale)` picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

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

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — sample dates (confirmation time)

> Dates, percentages and plurals follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md); a confirmation time is the server's, in
> the timezone of the week (ADR-014).

#### EPIC-06 — Tabs

> - **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
>   `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
>   the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
>   empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
>   Version History button and no "⋯" menu in the header.

#### EPIC-06 — Where the order lives

> Every snapshot in History is listed in the
>   current order of the plan.

#### EPIC-06 — Needs Review (History)

> A past week and an earlier version in History have the badge by their total only.

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `GET /api/v1/focus/plans/{week}/versions` (`listWeeklyPlanVersions`), types `WeeklyPlanVersionsResponseDto`, `WeeklyPlanVersionItemResponseDto`, `ListWeeklyPlanVersionsData` | `packages/api-client/src/generated/types.gen.ts`; contract `docs/stories/epic-06/US-06-10-api/spec.md` | the only read; errors `400 validation_failed` (`week`), `401 session_invalid` / `session_expired`; no `403`/`404`; `no-store` |
| Fields the api adds since the US-06-10-api spec: `needsReviewReasons` per item, `causesNeedsReview` per Goal row (US-06-20-api) | `apps/api/src/modules/focus/application/weekly-plan-assembler.ts` `assembleVersions` | the Current item of a current/future week can be `needsReview` for inactive Goals; earlier items by total only. Render as given; see Q1 |
| Plan-read adapter: `satisfies …Data['url']`, `toRead` shape guard, `apiFailure` with the `401` codes and `fields: ['week']`, `unexpectedFailure`, never throws | `apps/web/src/lib/api/get-weekly-plan.ts` (`PlanGoal`, `PlanVersion`, `toGoal`) | template for a new `lib/api` versions adapter; reuse `PlanGoal` |
| Gate helper: result → data, `redirectIfSessionEnded`, `null` = Load error | `features/focus/utils/require-weekly-plan.ts` | template for the History read |
| `WeekTabGate`: reads the plan only when `tab === 'plan'`; History today renders only `WeekTabHeading` with `focus.page.sections.history` | `features/focus/components/week-tab-gate/index.tsx` | add the History branch here |
| `requireWeekView` (`view`: `weekStart`, kind via `weekBadgeKind`, `plannable`, `finalized`; `null` → Load error) | `features/focus/utils/require-week-view.ts`, `utils/week-badge-kind.ts` | tells past/finalized from current/future for the AC-3 text |
| `WeekLoadError` (state block, Try again via `useRetryLoad`) | `features/focus/components/week-load-error` | Load error of the History read |
| `PlanTable` (Goal link, `GoalStateBadge` from `planGoalState`, Project line, Planned, Total, "Not allocated" when `needsReview`) | `features/focus/components/week-tab-gate/plan-table.tsx` | snapshot table; it hard-codes `aria-labelledby={WEEK_TAB_TITLE_ID}` and keys "Not allocated" on `needsReview` (see R6) |
| `WeekTabHeading` (`h2#week-tab-title` + badges + action) | `week-tab-gate/week-tab-heading.tsx` | the History heading row (count on the right in the mockup) |
| `StateBlock` (`inline`), `WeeklyPlanEmpty` (past-week "No confirmed plan" text, `CalendarX`) | `components/ui/state-block`, `week-tab-gate/weekly-plan-empty.tsx` | AC-3 block; the current/future text is new |
| `formatDateTime(locale, instant, timeZone)`, `formatPercent`, `formatInteger`, `formatPlural`, `formatMessage`, `getMessages` / `useI18n` | `features/i18n` | time in the week's zone from the response; "N versions" plural |
| `weeklyFocusHref(locale, { week, tab })`, `WeekMarkedLink` | `features/focus/utils/weekly-focus-href.ts`, `components/week-marked-link` | the "Go to Plan" link of AC-3 |
| `Button` / `buttonVariants`, `link` utility | `components/ui/button`, `styles/button-variants.ts` | the View / Hide disclosure control |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Server gate or BFF route + TanStack? | Server gate through a new `lib/api` adapter, as the plan read; no route handler. The list changes only by navigation or the page refresh after a save (D-06-25). D-06-20's "the BFF route it calls" is read as the BFF's server-side call | ADR-019 Server gate; web-patterns §6; `get-weekly-plan.ts` |
| R2 | Is the list paged? | No: one week-keyed object, no `nextCursor`; ADR-013's envelope does not apply | D-06-20; US-06-10-api spec |
| R3 | Which order, which data? | As the api gives them: items newest first; Goals in the plan's current order, a dropped Goal last; stored allocations, live names and states. The web sorts nothing and computes no total | D-06-11, D-06-20; README History |
| R4 | Labels and time? | Original = `original`, Current = `current` (both on a one-version plan); time = `formatDateTime(locale, confirmedAt, timeZone)` with the response `timeZone` | D-06-20; ADR-020 Instants |
| R5 | Is the open snapshot in the URL? | No: page state, one open at a time; View becomes Hide (`aria-expanded`, `aria-controls`), the focus moves to the snapshot heading | mockup state "11 Read-only Snapshot · v1" note |
| R6 | View is a link in the mockup | A `<button type="button">` with the `link` utility: it does not navigate. "Not allocated" in a snapshot keys on `unallocated > 0`, not on `needsReview` (a Current item can need a review at 100%) | 09a Semantics; mockup `snapshotTable` (`total < 100`) |
| R7 | Needs Review in the list? | The item's `needsReview` as the read gives it; no reason line in History | backlog v24 check of US-06-10-web; BR-019 D44; README Needs Review |
| R8 | Copy | en/uk strings of the History table, snapshot heading, View/Hide, "N versions" and the no-plan block are in `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` (`historySection`, `noPlanTab`); `focus.page.sections.history` exists | mockup; web-patterns §10 |
| R9 | Load error | `WeekLoadError` in the card, as on the Plan tab; no toast (a read, not an action) | README Messages |
| R10 | Edit, restore or delete a version? | None: View is the only action (WF-AC-19) | mockup state "11 Version History" note |

## Questions for the human

### Q1 [scope] — non-blocking

- **Question:** In the snapshot of the Current version, are the Goals that cause Needs Review highlighted, with the reason line under the table, or is that US-06-20-web?
- **Why it matters:** the api already sends `causesNeedsReview` and `needsReviewReasons`. The backlog gives WF-AC-41 "History's Current item too" to US-06-20-web, and README → Needs Review asks for highlighted rows.
- **Recommended:** this story shows the `needsReview` badge and each Goal's state badge only. Highlights and reasons inside History stay with US-06-20-web, so both tabs get them from one place.

### Q2 [states] — non-blocking

- **Question:** What does the History tab show for a week beyond the planning range (the Plan tab shows "This week is not open for planning yet")?
- **Why it matters:** the api answers `version: 0` for any Monday, so AC-3 applies. The mockup has only current/future and past variants of the no-plan block.
- **Recommended:** the current/future block ("Versions appear here after you confirm a weekly plan." with Go to Plan), whose link leads to the beyond block. A past or finalized week gets the past text with no link, as in the mockup `noPlanTab`.

### Q3 [states] — non-blocking

- **Question:** Should the no-plan block be shared with the Comparison tab (US-06-11-web uses the same block with its own icon and text)?
- **Why it matters:** if it is shared, one component lands here, parameterised by tab.
- **Recommended:** no. This story builds only the History block. US-06-11-web extracts it when it needs it (AGENTS.md: no speculative abstraction).

## Needs an ADR

None.

## Drift

- Mockup `historySection` draws Needs Review by `total < 100`; BRD BR-019 D44 (README EPIC-06 Needs Review) also marks the Current item of a current or future week for inactive Goals. The BRD wins; the web renders the api's `needsReview`.
- US-06-10-api spec says `needsReview` is derived from stored allocations only. US-06-20-api later changed the code (see Existing code). The code and BR-019 D44 hold.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` with `weekly-focus.js` (`historySection`, `snapshotTable`, `noPlanTab`): states **11 Version History** (columns: Version with labels; Confirmed from `sm`; Goals and Total from `md`; View; below `sm` muted lines), **11 Read-only Snapshot · v1 / v2** (disclosure under the list, `h3` "Version N — read-only snapshot", lock icon with the time, the snapshot table), **11 History · no plan**, **14 Past Week · No Confirmed Plan** (the past text on History). Open with `?lang=uk` for Ukrainian.
