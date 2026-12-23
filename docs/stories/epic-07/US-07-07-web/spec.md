---
artifact_type: specification
story: US-07-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T20:53:22Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T20:52:39Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-07-web — Show the Previous Week by its status

## Summary

The Previous Week of the Dashboard gets a badge beside the title and, under the period pills, a banner
(not finalized, finalized) or a line (before the first week of use). Without a confirmed plan, its
comparison block links to that week's Contributions when time was recorded. The sections, texts and
links of the Previous Week delivered by earlier stories stay as they are.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Tests, badge row: `not_finalized` and `finalized` each with a plan and without one; Components says that the badge does not depend on the plan |
| F2 | Loading and Page re-read name the delivered tests that prove them, in the notes under the Tests table |
| F3 | New Tests row: the banner stays, unchanged, after Original Plan is chosen |

## Acceptance criteria

- **AC-1** Given a previous week that is not finalized, with or without a plan, then the badge reads
  Past week · Not finalized and the not finalized banner stands above the Summary Cards. With a plan,
  the comparison, Focus Goals and Insights are drawn as for the current week, the header link reads
  View Plan, and no link edits. _(AD-AC-08, 32; AD-09; BR-020; epic §10.7; C2, C3)_
- **AC-2** Given a finalized previous week, with or without a plan, then the badge reads Past week ·
  Finalized with a lock icon, and the finalized banner stands in the same place and says only that
  the plan and the recorded time are locked. _(AD-AC-32, 34, 54; BR-029; C2, C3)_
- **AC-3** Given a previous week without a confirmed plan, whatever its status, then its Tracked Time
  is shown with No confirmed plan. With tracked time above 0 min the block has one link, to the
  Contributions of that week's Monday to Sunday; with 0 min it has none. There is no Create Weekly
  Plan. _(AD-AC-24, 26, 31; FR-038; BR-020, BR-025; epic §10.8; C1, R9)_
- **AC-4** Given a previous week before the first week of use, then the badge reads Past week, with no
  status and no lock, and a line in the banner's place says why the week has no review; there is no
  finalization banner. _(AD-AC-53; D61, D69; R2, R3)_
- **AC-5** Given the week is still being read, the page shows the Load error, or the period is the
  Current Week, then no past badge, banner or line is shown. An answer whose finalization does not
  fit its period is a failed read. _(epic §5, §11; R4; D-07-07)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Review Week in any state, also disabled (AD-AC-09, AD-09 "Reflection available") | EPIC-08 (D-07-02, R8) |
| A banner variant for a week without a plan | C3 |
| The Updated notice (FR-039, mockup state `updated`) | US-07-08-web |
| New values after a changed Contribution (AD-AC-33); refusing changes to a finalized week (AD-AC-34, BR-029) | the api calculates and refuses; the page draws each read (R6) |
| Which week is the previous one, its first-week and finalization rules (BR-018, BR-028, A2) | the api (US-07-01-api); the web computes no week (ADR-014) |
| Skeleton (D-07-06), Load error block, period pills, date range, Current week badge | delivered, unchanged |
| A failed background re-read keeps the values shown (epic §5) | delivered, unchanged |
| Section order and the period in the URL (FR-034); when Add Contribution is offered (FR-038) | delivered, unchanged |
| Toasts (FR-049) | no action here can fail |

Delivered already and proven by existing tests, under `apps/web/src/features/analytics/components/`:

| Part of AC-1 | File | Test |
| --- | --- | --- |
| View Plan, to that week's plan (AD-13) | `plan-link-gate/index.spec.tsx` | "in %s for the %s week links to the plan of that week as %s (AC-6)" |
| Insights without links | `dashboard-gate/insights-section.spec.tsx` | "has no link on the Previous Week, with the past text, in %s (AC-4)" |
| Comparison of that week | `dashboard-gate/comparison-table.spec.tsx` | "says "that week" on the Previous Week in %s (AC-1)" |
| Focus Goals, all-time minutes included (AD-AC-54, D73) | `dashboard-gate/focus-goals-section.spec.tsx` | "in %s on the %s week gives the week and all-time durations in cells and lines (AC-2)" |

## Design — web

### Route

`/[locale]/dashboard?period=previous`, group `(protected)`: no new route, redirect or parameter. All
new parts are Server Components. `searchParams` stays a promise that the gates await
(`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`), each
inside `<Suspense>` (`…/01-app/02-guides/instant-navigation.md`, pattern 06).

| Part | Place | Boundary |
| --- | --- | --- |
| Badge | in the page title, after `CurrentWeekBadge` | its own `PeriodBoundary`, `fallback={null}` |
| Banner or line | first in the body, above the Summary Cards | that of `DashboardGate`, so it appears together with the sections |

### Components

Under `apps/web/src/`; `an/` = `features/analytics/`.

| File | Role | Change |
| --- | --- | --- |
| `an/components/past-week-badge-gate/index.tsx` | component (gate) | new, `PastWeekBadgeGate(props: DashboardGateProps)`, exported from `an/index.ts`. Reads `requireDashboard`, cached per render, so there is no second api call; nothing for a `null` week or `finalization: null`. Unlike `PlanLinkGate`, it does not look at `week.current`: a week without a plan has its badge |
| `an/components/dashboard-gate/past-week-notice.tsx` | component, only used by `DashboardGate` | new, `PastWeekNotice({ locale, finalization })`: the banner, the line, or nothing for `null` |
| `an/components/dashboard-gate/index.tsx` | component (gate) | draws `PastWeekNotice` before the cards, with and without a plan, outside `DashboardSections`: it does not follow the Current / Original choice |
| `an/components/dashboard-gate/no-plan-comparison.tsx` | component | gets the week's `period`, `weekStart`, `weekEnd` and `trackedMinutes` instead of `period` alone; draws the link of AC-3. The Current Week's block does not change |
| `features/contributions/index.ts` | public API | also exports `contributionListHref` |
| `app/[locale]/(protected)/dashboard/page.tsx` | page | adds the badge |
| `lib/api/get-dashboard.ts` | adapter | see BFF and data |

Reused: `LockBadge`, `Banner` (`tone="info"`), `StateBlock` (its `action` is left out with 0 min, so no
empty space is drawn). `CurrentWeekBadge` is not touched.

### Form

None.

### UI states

The finalization alone selects the badge and the notice; a plan or its absence changes neither.

| `finalization` | Badge | Notice |
| --- | --- | --- |
| `not_finalized` | `badge badge-neutral`, `focus.page.badge.past` | `Banner`, `dashboard.pastWeek.notFinalized` |
| `finalized` | `LockBadge`, `focus.page.badge.finalized` | `Banner`, `dashboard.pastWeek.finalized` |
| `outside_reflection` | `badge badge-neutral`, `dashboard.pastWeek.badge` | line, `dashboard.pastWeek.beforeFirstWeek` |
| `null` (Current Week) | none; `CurrentWeekBadge` as delivered | none |

| State | Shows |
| --- | --- |
| Loading, also after a change of the period | the delivered skeletons; no past badge, no notice |
| Load error | the delivered block alone; no past badge, no notice |
| No plan, tracked time > 0 | cards; two disabled pills; No confirmed plan with its text; the link |
| No plan, 0 min | the same without the link |
| Page re-read | the delivered re-read renders the gates again, so the badge and the notice come from the new answer |

### Design

- Mockup `09-dashboard-previous.html`: `not-finalized` (without Review Week), `finalized`, `no-plan`,
  `before-first-week`, `finalized-no-plan`. "That week" replaces its "this week" (C2).
- README corrections: EPIC-07 (View Plan; the finalized banner), EPIC-06 Past weeks, Foundations
  Badges, Messages, Page header, Mobile.
- Both plain badges add `whitespace-nowrap`, as on Weekly Focus. The line is `p.hint-line` with the
  `Info` icon in `.line-icon`. The link has the markup of the Current Week's Contributions link:
  `.icon-link` with `ArrowRight`. No new token, class or variant; info tone, not orange (NFR-007).

### Strings

New keys under `dashboard`, in both languages (BR-032):

| Key | en | uk |
| --- | --- | --- |
| `pastWeek.badge` | Past week | Минулий тиждень |
| `pastWeek.notFinalized.title` | That week is not finalized | Той тиждень не фіналізовано |
| `pastWeek.notFinalized.description` | The plan is read-only. Contributions of that week can still change, and the values here change with them. | План доступний лише для перегляду. Внески того тижня ще можна змінювати, і значення тут зміняться разом із ними. |
| `pastWeek.finalized.title` | That week is finalized | Той тиждень фіналізовано |
| `pastWeek.finalized.description` | Its plan and recorded time are locked. | Його план і записаний час заблоковано. |
| `pastWeek.beforeFirstWeek` | That week is before your first week in Archipelago, so it has no review. | Той тиждень передує вашому першому тижню в Archipelago, тож рефлексії для нього немає. |
| `comparison.noPlan.viewPreviousContributions` | View the contributions of that week | Переглянути внески того тижня |

Reused: `focus.page.badge.past` "Past week · Not finalized" / «Минулий тиждень · Не фіналізовано»;
`focus.page.badge.finalized` "Past week · Finalized" / «Минулий тиждень · Фіналізовано».
`comparison.noPlan.viewContributions` keeps its key and texts.

### BFF and data

- No route handler, endpoint or browser request is added. The source is `GET /api/v1/analytics/dashboard`
  (US-07-01-api), read by `getDashboard`.
- `DashboardWeek` gains `finalization`, typed from the generated client: `'not_finalized' | 'finalized' |
  'outside_reflection' | null`.
- Body check: for `current` it is `null`; for `previous` it is one of the three values. Anything else, a
  missing key included, is `unexpectedFailure`, which the page shows as the Load error.
- Api errors and an ended session are handled as today.
- The link is `contributionListHref(locale, { from: weekStart, to: weekEnd })`, with the api's dates.

### Accessibility

- The badge is part of the `h1`; each status is text, and the lock is `aria-hidden` (NFR-005).
- `Banner` has `role="status"` and an `h2` title; the line is plain text. Neither takes the focus.
- Keyboard, Previous Week without a plan and with time: from the Previous Week pill, Tab goes to the
  Contributions link (the version pills are disabled), and Enter opens the list of that week.
- 320 px without horizontal page scroll in `en` and `uk` (NFR-006, D-07-01, ADR-021).

## Tests

Component and unit rows that check a text run in `en` and `uk` (ADR-001). No row formats a date or a
number in a new way (ADR-020).

| Case | Level | The test asserts |
| --- | --- | --- |
| BFF and data: accepted answers | unit | `null` for `current` and each of the three values for `previous` are returned unchanged |
| AC-5: finalization that does not fit | unit | `previous` with `null`, `current` with a status, an unknown value and a missing key each give `unexpected` |
| AC-1, AC-2, AC-4: badge; `not_finalized` and `finalized` each with a plan and without one, `outside_reflection` without one (R5) | component | the exact label per status, the same with and without a plan; a lock icon only for `finalized` |
| AC-5: badge | component | nothing for the Current Week and for a failed read |
| AC-1, AC-2: banner, with a plan and without one | component | per status one `status` with the exact title and description, the same in both cases, before the Summary; no line |
| Components: banner and the version choice, a not finalized week with two versions | component | after Original Plan is chosen, the banner is still there with the same title and description, before the Summary |
| AC-1: no link that edits, with a plan | component | in a not finalized week whose insights include Underallocated Plan, all four sections are drawn and the links of the body are exactly those to Goal Details |
| AC-4: line | component | the exact line before the Summary; no `status` |
| AC-5: notice | component | neither `status` nor line in the Current Week, with and without a plan, and on the Load error |
| AC-3: no plan, time recorded, each of the three statuses | component | the Tracked Time and No confirmed plan; the only link of the body is the Contributions link with the exact `from` and `to`; the only buttons are the two disabled pills |
| AC-3: no plan, 0 min, each of the three statuses | component | the same with `0 min` and no link in the body |
| Route: place and boundary of the badge | component | the page puts `PastWeekBadgeGate` in the title, in its own `PeriodBoundary` with a `null` fallback |
| AC-3, AC-4: new account, time in the previous week | browser check | Tab from the Previous Week pill focuses the link; Enter opens Contributions with `from` and `to` of that week (Chromium, Firefox, WebKit) |
| AC-3, AC-4: 320 px, new account, with time and with 0 min | browser check | the line and, with time, the Contributions link are visible, and the page has no horizontal scroll, `en` and `uk` |
| AC-1: 320 px, Not Finalized, with a plan | manual, deferred | on an account older than the previous week, `en` and `uk`: badge, banner and every figure are readable, no horizontal scroll (US-07-01-ops AC-2 covers the Previous Week) |

- Loading needs no new test beyond the Route row, which gives the badge its `null` fallback. Under
  `an/components/`: `period-boundary/index.spec.tsx`, "shows the fallback, not the old week, from %s to
  %s (AC-5)", and `dashboard-fallback/index.spec.tsx`, "shows three skeleton cards then three section
  skeletons under one busy status in %s (AC-6)", which allows no second `status`. That the body has
  this fallback: `dashboard/page.spec.tsx`, "puts each read in a PeriodBoundary with its fallback (AC-5)".
- Page re-read needs no new test: `e2e/dashboard.browser-spec.ts`, "Original stays chosen over a re-read
  that brings new time (US-07-02-web AC-3)", proves that a re-read draws the gates from the new answer.
- A new account reaches only `outside_reflection` in a browser check (R7); the other two statuses are
  proven in component tests (D-07-02).
- Finalized at 320 px has no check here: no user can finalize a week before EPIC-08, and US-07-01-ops
  excludes its look. It uses the same parts as Not Finalized, with shorter texts.
- The Load error at 320 px is unchanged: a deferred row of `US-07-01-web/tests.md`.
- The current week's link is covered by `dashboard-gate/index.spec.tsx`, "in %s for the step %s shows the
  block with it and the Contributions link (AC-1)"; equal keys in both languages by
  `features/i18n/utils/messages.spec.ts`, "en and uk have the same keys (AC-5)".

## Open points

- Existing specs that the change makes wrong are named in `context.md` → Existing code. Also: in
  `dashboard/page.spec.tsx`, "puts each read in a PeriodBoundary with its fallback (AC-5)" expects one
  `PeriodBoundary` among the page's children, and the badge adds a second.
- The `dashboardWeek()` fixture needs a `finalization` that fits its period.
- Test cleanup of the story: `TEST_FIRST` removes the red-run comments and the `toBeDefined()` checks on
  message keys from the two browser specs, as listed in `context.md` → Test cleanup. No other
  expectation of the two files changes; the new checks follow the same rule.
- For acceptance: the web `analytics` row of the module map still says that the Previous Week by its
  status follows.
