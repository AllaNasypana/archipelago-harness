---
artifact_type: specification
story: US-08-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T10:51:36Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T10:51:11Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-11-web — Open the review of the Previous Week from the Dashboard

## Summary

The header of the Dashboard gets the link **Review Week** for a Previous Week that is not finalized. It
opens the Reflection page of that week. Once the week is finalized there, the Dashboard shows it as
Finalized, without the link.

"R1"–"R12" are the rows of `context.md` → Answered by the repository, confirmed by C2.

## Acceptance criteria

- **AC-1** Given a Previous Week that is not finalized, with or without a plan and with or without time,
  then the header offers Review Week, after View Plan when there is one. When it is pressed, the
  Reflection page of that week opens, in the same language.
  _(WR-AC-06, AD-AC-09, AD-14, EPIC-07 decision 28, FR-040,
  D-08-06, EPIC-08 §4, §11, §12, R1–R5)_
- **AC-2** Given the Current Week, a finalized Previous Week, or a Previous Week before the first week of
  use, then there is no Review Week, not even a disabled one. With no View Plan either, the header has no
  empty space in their place. _(AD-AC-09, AD-AC-53, EPIC-07 §5, FR-038, D69,
  BR-028, R3)_
- **AC-3** Given the Previous Week was finalized on the Reflection page, the finalization was answered and
  the browser is online, when the user returns to the Dashboard by browser Back, or by the sidebar and
  Previous Week, then it shows Finalized without Review Week. Tracked Time, shares, Planned, Δ and
  insights are the same as before, and there is no Updated line. The plan and the recorded time reached
  from there offer no edit and no delete. _(AD-AC-32, AD-AC-34, EPIC-07 state 10, D-07-02, D-08-03, BR-020,
  BR-029, WR-AC-34, EPIC-08 §11, C1, R8–R12)_
- **AC-4** Given the Dashboard could not be read, then there is no Review Week. Given a background re-read
  fails while the week is shown, then the link already shown stays, unless a save made in this tab has
  outdated the values: then it goes with them. _(D-05-22, R7)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| A re-read of the Dashboard for a finalization not answered yet when the user left (Q1, C1) | accepted as a known state, see UI states |
| A link from the Reflection page to the Dashboard (R8) | none |
| A new lock on the plan or the time (R12); the api refusals (WR-AC-39, WR-AC-40, BR-029) | delivered; US-08-11-api |
| The past-week banner link of Weekly Focus; the Updated notice | US-08-12-web; US-08-13-web |
| A Goal's time in all weeks, Progress, name and state, which stay live (AD-AC-54, D-08-02) | delivered |
| The badge and the notice of the three statuses (EPIC-07 decision 21, AD-AC-32, D-08-10) | US-07-07-web, delivered, unchanged |
| Real Safari and row DB-21 of the keyboard runbook (D-08-01) | US-08-01-ops |

## Design — web

### Route

| Item | Decision |
| --- | --- |
| Page | `/[locale]/dashboard?period=previous` (FR-034), route group `(protected)`; no new route, redirect or metadata |
| Target | `/[locale]/reflection?week=<Monday>`, delivered |
| Navigation | `next/link` through `ButtonLink` (`01-app/03-api-reference/02-components/link.md`), a client navigation |

### Components

| File (under `apps/web/src/`) | Change |
| --- | --- |
| `features/analytics/components/review-week-gate/index.tsx` (new) | `ReviewWeekGate({ locale, searchParams }: DashboardGateProps)`, async Server Component of the shape of `PlanLinkGate`: the period from `dashboardQuerySchema`, the week from `requireDashboard`, every outcome inside `KeptContent`. Draws the link only for `finalization === 'not_finalized'` |
| `features/analytics/index.ts` | exports `ReviewWeekGate` |
| `features/reflections/index.ts` | exports `reflectionWeekHref`. No cycle: `reflections` does not import `analytics` (R6) |
| `app/[locale]/(protected)/dashboard/page.tsx` | `actions` stays one `PeriodBoundary` (fallback `null`); inside it one `div` holds `PlanLinkGate`, then `ReviewWeekGate` |
| `features/i18n/messages/en.json`, `uk.json` | the key below |

- `PlanLinkGate`, `PageHeader`, `DashboardGate` and `KeptContent` do not change.
- The `div` is inside the boundary, so `dashboard/page.spec.tsx`,
  `puts the plan link in the header actions in its own PeriodBoundary (AC-6, AC-7)`, keeps holding.

### Form

None.

### UI states

| State | View Plan | Review Week |
| --- | --- | --- |
| Previous Week, not finalized, with a plan | shown | shown |
| Previous Week, not finalized, without a plan | — | shown, alone |
| Previous Week, finalized, with a plan | shown | — |
| Previous Week, finalized, without a plan | — | — |
| Previous Week before the first week of use | — (no plan can exist, BR-020) | — |
| Current Week | as delivered: Edit Plan, only with a plan | — |
| Being read | — (fallback `null`, as delivered) | — |
| First read failed | — | — |
| Background re-read failed | stays as shown; after a save in this tab — | stays as shown; after a save in this tab — |

Two states in which the Dashboard may be older than the finalization:

- Accepted (C1), not tested: Back before the finalization was answered may show Not finalized with Review Week until the Dashboard is
  read again (Q1). The link opens the week as it is then.
- Offline, outside AC-3, from web-patterns §13 (D-06-40): when the answer arrives offline, `useFinalizeWeek` refreshes nothing, so Back may show the Dashboard as
  last read. The page re-read on `online` (`usePageReread`) then brings Finalized.

### Design

| Item | Decision |
| --- | --- |
| Mockups | `epic-07-alignment-dashboard/09-dashboard-previous.html`, all states; the header of `dashboard.js` |
| README | Foundations: Page header, Actions, Mobile; EPIC-07: View Plan; EPIC-08: Links from the earlier epics |
| Link | `ButtonLink` `outline`, icon `NotebookPen` (`size-4`, `aria-hidden`), `w-full whitespace-nowrap sm:w-auto`, as View Plan |
| Wrapper | `flex flex-col gap-2 empty:hidden sm:flex-row`; `empty:hidden` as in the header of `goal-details.tsx`, so that no gap is left without links |
| Tokens, classes | none new; light theme and colours come from the variant (NFR-007) |

### Strings

| Key | `en` | `uk` |
| --- | --- | --- |
| `dashboard.reviewWeek` | Review Week | Рефлексія тижня |

### BFF and data

| Part | Decision |
| --- | --- |
| Read | the one `requireDashboard` of the render (`React.cache`); no new api call, BFF route or query |
| Status | `finalization` as the api gives it (EPIC-08 §4) |
| Address | `reflectionWeekHref(locale, week.weekStart)` with the api's `weekStart`; the web computes no date (ADR-014) |
| After a finalization | nothing added. `useFinalizeWeek` calls `router.refresh()`, whose reducer (`refresh-reducer.js`, `invalidateBfCache`) drops the pages kept for Back. It does not call `reportDashboardSave()`, and `weekSnapshot` leaves the status out, so there is no Updated line |
| Errors | session end as delivered in `requireDashboard`; another failure is AC-4 |

### Accessibility

| Rule | Decision |
| --- | --- |
| Keyboard path (NFR-005) | View Plan → Tab → Review Week → Tab → the Current Week pill. Enter on Review Week opens the Reflection page of the week |
| Semantics | a link named by its text; the icon is decorative; no state by colour |
| 320 px (NFR-006) | one link under the other, full width; no horizontal page scroll in `en` and `uk` |

## Tests

Levels follow ADR-001 and ADR-021.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: the link | component | `en` and `uk`; with a plan, without a plan, without time: one link with the name of Strings and `/<locale>/reflection?week=<weekStart of the read>` |
| AC-2: no link | component | the Current Week and `finalized`, each with and without a plan, and `outside_reflection`: the gate renders nothing |
| AC-4 | component | a first failed read renders nothing; a failed re-read keeps the link with its address, but not after a save reported in this tab; a new answer `finalized` removes it |
| AC-1: place | component | the page has one `PeriodBoundary` in `actions`, with `PlanLinkGate` before `ReviewWeekGate`, both with `{ locale, searchParams }` |
| AC-2: no empty space | browser | at 320 px, a new account on `?period=previous` (before its first week, no plan): neither link, and the header ends where its date range ends |
| AC-1, NFR-005: keyboard path | browser | the path of Accessibility on a week with a plan, in Chromium, Firefox and WebKit; Enter ends on `/en/reflection?week=<Monday>` with the title of that page |
| AC-3: Back | browser | a week with a plan and time, its figures and insights noted, Review Week pressed, the week finalized on the page; after its title shows Finalized, Back → `?period=previous`; once the badge and the notice of the body both say finalized: no Review Week, the same Tracked Time, comparison table and insights, no Updated line |
| AC-3: sidebar | browser | from the finalized page: Dashboard in the sidebar, then Previous Week; once the badge and the notice both say finalized: no Review Week, no Updated line |
| AC-3: plan and time | browser | from that Dashboard: View Plan → the plan without Edit Plan; the Goal's link → its Contributions row says Finalized, without Edit and Delete |
| Offline: the re-read on `online` | component, existing | `use-page-reread.spec.tsx`, `re-reads on online although a listener that re-renders the hook ran first (AC-6)` |
| AC-3: the snapshot ignores the status | unit, existing | `week-snapshot.spec.ts`, `is equal for %s, which the page does not draw (AC-3)`, row `another finalization` |
| AC-3: read-only plan | component, existing | `week-tab-gate/index.spec.tsx`, `shows the plan of %s without Edit Plan (AC-5)`, row `a finalized past week` |
| AC-3: read-only time | component, existing | `goal-contribution-table.spec.tsx`, `gives the row of %s neither Edit nor Delete, only its badge (AC-1)`, row `a finalized week` |
| NFR-006: 320 px | browser | `en` and `uk`, no horizontal scroll: both links; Review Week alone; View Plan alone on a finalized week; a finalized week without a plan. The Current Week, reading and failed states leave the header as delivered and add no check |
| NFR-006: before the first week of use | browser, existing | `no-horizontal-scroll.browser-spec.ts`, `Dashboard before the first week of use ${state} has no horizontal scroll at 320 px` |
| Strings in both files (BR-032) | unit, existing | `en and uk have the same keys (AC-5)` |

## Open points

- Browser checks finalize through the page: no BFF route returns the `reviewVersion` that the finalize body
  needs, and SQL is not allowed (D-08-18). `pastWeekData` gives a not finalized Previous Week (D-08-04).
- The Back check waits for the Finalized title before it leaves; earlier it would meet the state of Q1.
- At acceptance: the row `analytics` (web) of the module map gets Review Week in place of "comes with
  EPIC-08 (D-07-02)".

## Feedback addressed

Round of 2026-12-28T10:51:11Z, from SPEC_REVIEW:

| Finding | Change |
| --- | --- |
| F1 | Tests, "AC-3: read-only time" names the test that renders the row with both the Edit and the Delete owner on, so an Edit or a Delete offered on a finalized week fails it |
| F2, F3 (non-blocking, for the human) | no change: the header classes stay as R1 (C2), the offline state stays as in UI states |
