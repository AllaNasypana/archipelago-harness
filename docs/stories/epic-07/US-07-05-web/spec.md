---
artifact_type: specification
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:42:41Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
---

# US-07-05-web — Show the insights of the chosen plan version

## Summary

The Dashboard of a week with a confirmed plan ends with an Insights section: up to four sentences
about the chosen plan version, with their real values, in `en` and `uk`. In the current week two of
them link to where the user can act: Edit Plan and Add Contribution.

## Acceptance criteria

- **AC-1** Given a plan version with insights, then the Insights section, after Focus Goals, lists
  them in the order of the api, each with a title and one sentence that holds its real values: the
  unallocated share; the Unplanned share with its time; or a Goal's name, Actual, Planned and signed
  deviation, the title saying above or below the plan;
  at most four, as the api gives them. _(FR-034, FR-037; AD-AC-04, 35…39, 45; AD-11; BR-026, BR-027,
  BR-032; R1, R7)_
- **AC-2** Given two versions, when Original Plan is chosen, then the insights are those of the
  Original version, with its values; Current brings the first list back. A page re-read shows the new
  insights of the chosen version. _(AD-AC-21, 41, 42; AD-04; R9)_
- **AC-3** Given a plan and no insight, then the section says so in one line, worded for the current
  or the Previous Week; given no confirmed plan, then the section is not rendered. _(README → EPIC-07;
  C1)_
- **AC-4** Given the current week, then Underallocated Plan links to Edit Plan, the Plan tab of that
  week, under the Current and the Original Plan alike, and Missing Activity links to Add Contribution
  when an eligible Goal exists. In the Previous Week neither has a link, and Missing Activity is
  worded for a past week. _(FR-038; AD-AC-08, 29, 51; AD-13; D57; C1, C2; R5)_
- **AC-5** Given Missing Activity in the current week and no eligible Goal, or a failed read of the
  eligible Goals, then the insight has its text and no link, and the rest of the Dashboard is as
  without the failure. That read is made only for Missing Activity in the current week. _(AD-AC-29; D-07-03; R2, R3, R4)_
- **AC-6** Given the Dashboard is loading, then a third section skeleton stands for Insights.
  _(D-07-06)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Which insights are valid, the 10 pp threshold, order, tie-break, cap of four, suppression without time (BR-024, BR-027, D55; AD-AC-39, 40, 45, 46, 48) | the api (D-07-01), delivered in US-07-03-api; the web repeats none of it |
| Who is an eligible Goal (BR-014, BR-022) | the api's eligible Goals read (D-07-03) |
| A link to create a Project or a Goal when none is eligible, the other half of AD-AC-29 | US-07-06-web (R4) |
| The section without a plan, No Actual Data in the cards and the table (AD-AC-30, BR-025), the version pills | delivered in US-07-01-web and US-07-02-web |
| Previous Week by its status (AD-AC-31), its badge and banners; the Updated notice | US-07-07-web; US-07-08-web |
| Needs Review badge (BR-019, D-07-08), rounding tooltip (BR-026) | delivered in the comparison table |
| A link from a Goal's name in an insight; opening the plan's edit form | R6; R5 |
| Keyboard pass in real Safari | US-07-01-ops |

## Design — web

### Route

`/[locale]/dashboard`, unchanged: same gates, `PeriodBoundary` and redirects. No new Next.js API. The
section is server-rendered per version; `DashboardSections` stays the only client part that chooses.

### Components

All in `features/analytics/`; `gate/` = `components/dashboard-gate/`.

| File | Change |
| --- | --- |
| `gate/insights-section.tsx` | new, Server Component. Props `locale`, `week` (its `period` and `weekStart`), `version`, `canAddContribution`. The card, its heading, then the list or the "no insight" line |
| `gate/insight-item.tsx` | new, UI only. One `li` from an `InsightView` |
| `utils/insight-view.ts` | new, pure. One insight with its `locale`, `week`, `unplannedMinutes` and `canAddContribution` → `InsightView`; the only place that knows the four kinds |
| `types.ts` | `InsightView`: `icon`, `tone`, `title`, `text`, `link: { href, label } \| null`; `DashboardVersionView` gains `insights: ReactNode` |
| `gate/dashboard-sections.tsx` | draws `shown.insights` after `shown.focusGoals` |
| `gate/index.tsx` | `viewOf` adds the section; the gate makes the eligible Goals read (BFF and data) |
| `constants.ts` | `INSIGHTS_TITLE_ID` |
| `components/dashboard-fallback/index.tsx` | three section skeletons instead of two, all alike |
| `gate/summary-card.tsx` | takes the shared icon circle class (Design); looks the same |

### The four kinds

| `kind` | Icon, tone | Values in the sentence | Link, current week only |
| --- | --- | --- | --- |
| `missing_activity` | `CalendarClock`, `bg-info-soft text-info` | none | `addContributionHref(locale)` of `@/features/contributions`, if `canAddContribution` |
| `underallocated_plan` | `TriangleAlert`, `bg-warning-soft text-warning-text` | `unallocated` by `formatPercent` | `weeklyFocusHref(locale, { week: weekStart, tab: 'plan' })` of `@/features/focus`; no condition on the version (C2) |
| `unplanned_attention` | `Zap`, `bg-muted text-muted-foreground` | `unplanned` by `formatShare`; the version's `unplannedMinutes` by `formatDuration` | none |
| `deviation` | `TrendingUp` when `deviation` > 0, else `TrendingDown`; `bg-primary-soft text-accent-foreground` | `goalName`; `actual` by `formatShare`; `plannedAttention` by `formatPercent`; `deviation` by `formatPercentagePoints` | none |

The values go through the functions of `@/features/i18n` (ADR-020). The list is rendered as given: no sort, filter, threshold or cap. No score and no AI wording
(AD-AC-16, AD-AC-35).

### UI states

| State | The section |
| --- | --- |
| Loading, first or after a period change | skeleton card, the last of three |
| Load error, session ended | none; as delivered, the error block or the redirect |
| Plan with insights | the list |
| Plan, no insight | one line, by period |
| Plan, no time, current week | Missing Activity first, with or without its link (AC-4, AC-5); then Underallocated Plan, if given |
| Previous Week | the same list without links |
| Two versions; page read again | the chosen version's insights (AC-2) |
| No plan, either week | not rendered: the gate returns before the sections |

### Design

- Mockups: `01-dashboard.html` (Rule-based Insights, No insights, Unplanned Attention, Negative and
  Positive Deviation, Underallocated Plan, Original), `05-dashboard-empty.html` (Plan + No Actual
  Data), `09-dashboard-previous.html` (no links); markup in `dashboard.js` → `insights`.
- Over the mockup: Add Contribution needs an eligible Goal (AD-AC-29); Previous Week texts (C1);
  Edit Plan opens the Plan tab, not its edit state (R5); three section skeletons (D-07-06).
- `section.card.section-card` with `h2.section-title`. List: `ul`, `flex flex-col gap-4`; item:
  `flex items-start gap-3`, the icon circle, then a `min-w-0` block with the title
  (`text-sm font-medium`), the sentence (`text-sm text-muted-foreground`), both `wrap-anywhere`, and
  the link (`Link`, `icon-link mt-1`, label then `ArrowRight`).
- "No insight" line: `p.hint-line` with `CircleCheck` in `line-icon`.
- New shared class `.icon-circle` in `styles/components.css`: `flex shrink-0 items-center
  justify-center rounded-full`, no size or colour. The set is inline in
  `summary-card.tsx`, so this use moves it (pattern 09). Callers add size and tone: `size-10` and its
  position there, `size-9` with a `size-4` icon here. The avatar of `profile-menu`, the step number of
  `wizard-progress` and `.status-icon` hold the same utilities and stay as they are.
- No new token or dependency. Light theme only (NFR-007).

### Strings

New keys under `dashboard.insights` (BR-032):

| Key | en | uk |
| --- | --- | --- |
| `title` | Insights | Спостереження |
| `none.current` | Nothing stands out this week: the recorded time follows the plan. | Цього тижня нічого не вирізняється: записаний час відповідає плану. |
| `none.previous` | Nothing stands out that week: the recorded time follows the plan. | Того тижня нічого не вирізнялося: записаний час відповідає плану. |
| `missingActivity.title` | Missing activity | Немає активності |
| `missingActivity.text.current` | The week has a confirmed plan, but no time is recorded yet. | Тиждень має підтверджений план, але часу ще не записано. |
| `missingActivity.text.previous` | That week has a confirmed plan, but no time is recorded. | Той тиждень має підтверджений план, але часу не записано. |
| `underallocatedPlan.title` | Underallocated plan | План розподілено не повністю |
| `underallocatedPlan.text` | {percent} of Planned Attention is not allocated to any goal. | {percent} запланованої уваги не розподілено на жодну ціль. |
| `unplannedAttention.title` | Unplanned attention | Незапланована увага |
| `unplannedAttention.text` | {share} of the tracked time ({duration}) went to goals outside the plan. | {share} записаного часу ({duration}) пішло на цілі поза планом. |
| `deviation.above` | Above the plan: {goal} | Більше, ніж у плані: {goal} |
| `deviation.below` | Below the plan: {goal} | Менше, ніж у плані: {goal} |
| `deviation.text` | Actual {actual}, Planned {planned} ({deviation}). | Фактична {actual}, запланована {planned} ({deviation}). |

A key without `current` / `previous` reads the same in both weeks. Reused link labels:
`focus.plan.edit` (Edit Plan / Редагувати план), `contributions.add.action` (Add Contribution /
Додати внесок). A Goal's name is user content and is not translated.

### BFF and data

No BFF route and no TanStack Query (ADR-019).

**`lib/api/get-dashboard.ts`.** `DashboardVersion` gains `insights`, the union on `kind` typed from the
four generated `*InsightResponseDto`; a deviation also carries `goalName`, resolved here from the
version's `goals` by `goalId`, so the UI has no "Goal not found" branch. Only the fields below are
kept; order and length are kept as given.

| `kind` | Accepted |
| --- | --- |
| `missing_activity` | no other field |
| `underallocated_plan` | `unallocated`: `isCount` |
| `unplanned_attention` | `unplanned`: finite number |
| `deviation` | `goalId` of a Goal in this version's `goals`; `plannedAttention`: integer; `actual`, `deviation`: finite numbers |

A missing or non-array `insights`, another `kind`, or a field not accepted is `unexpectedFailure`, so
the Load error, as for every other wrong field of this answer.

**Eligible Goals.** `DashboardGate` awaits `requireEligibleGoals(locale)` of `@/features/focus` after
the Dashboard read, only when the period is current and the Current version has `missing_activity`.
That insight depends on the week's tracked time alone and comes first, so both versions have it or
neither (dependency spec → Domain rules). The read is made once and its result, one boolean, goes to
both versions, because `requireEligibleGoals` is not cached. The skeleton stays until it has ended, so
the link never appears late.

| Outcome | `canAddContribution` |
| --- | --- |
| at least one Goal | true |
| no Goal, or `null` (failed read) | false; no toast, no error block |
| session ended | none: `requireEligibleGoals` redirects itself through `redirectIfSessionEnded` |

### Accessibility

| Topic | Rule |
| --- | --- |
| Names | section `aria-labelledby` its `h2`, "Insights" |
| Semantics | `ul` / `li`; titles are paragraphs, not headings; icons are `aria-hidden` |
| Not colour alone | title and sentence carry the meaning, the sign is in the text (NFR-005) |
| Tab order | after the last control of Focus Goals, the insight links in list order; nothing else in the section takes focus |
| Enter | Add Contribution opens `/contributions` with its dialog open; Edit Plan opens Weekly Focus on that week |
| 320 px | sentences and names wrap; no horizontal page scroll (NFR-006) |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: the four kinds, both locales | unit (`insightView`) | title and sentence of each kind as in Strings, with formatted values: 10 → "10%"; 40% and 492 min → "40.0%" and "8 h 12 min"; Planned 50, Actual 40 → "Below the plan: …", "Actual 40.0%, Planned 50% (−10.0 pp)."; a positive deviation → "Above the plan: …" with "+" |
| AC-1: a share under 0.05 | unit (`insightView`) | "<0.1%" in `en`, "<0,1%" in `uk` |
| AC-1: list | component | region "Insights" holds one list; four insights, two of them deviations of equal size with the names in reverse alphabetical order, stand in the order given |
| AC-1: section order | component | in `DashboardGate` the section follows Focus Goals |
| AC-1: `getDashboard` | unit | the four kinds of both versions are returned in the order given, only with the accepted fields, unrounded, a deviation with its Goal's name; an empty list is accepted |
| AC-1: `getDashboard` refuses | unit | `unexpected` for: missing `insights`; no array; unknown `kind`; each field of each kind missing or of a wrong type; a `goalId` found only in the other version |
| AC-2 | component | Original with other insights than Current: choosing Original shows only its items, with its Unplanned share and time; Current brings the first list back |
| AC-2: page read again | component | Original chosen, then a re-read with other insights: the new ones of the Original are shown, none of the old |
| AC-3: no insight, both periods and locales | component | the one line of the period, no list, no link |
| AC-3: no plan, both periods | component | no region "Insights"; holds before the code |
| AC-4: Edit Plan | component | current week, Original underallocated and Current not: under Original the item links to `/<locale>/weekly-focus?week=<weekStart>`; an underallocated Current has the same link |
| AC-4: Add Contribution | component | current week without time, one eligible Goal: the item links to `addContributionHref`, under both versions |
| AC-4: Previous Week, both locales | component | Missing Activity and Underallocated Plan without a link, Missing Activity with the text of the past week |
| AC-4: Unplanned Attention, deviations | component | no link in the current week |
| AC-5: no eligible Goal; failed read | component | each: the insight's text without a link; cards, comparison and Focus Goals are drawn; no alert |
| AC-5: when the read is made | component | once for two versions without time; not at all in the Previous Week without time, in a current week with time, without a plan, or on a failed Dashboard read |
| Session ended in that read | unit, existing | `require-eligible-goals.spec.ts`, "runs the session redirect for %s (AC-7)" |
| AC-6 | component | three cards, then three section skeletons, in one status |
| AC-6: skeleton at 320 px | browser, existing | `no-horizontal-scroll.browser-spec.ts`, "Dashboard loading has no horizontal scroll at 320 px (${locale}) (AC-5)" |
| AC-4, Accessibility: keyboard path | browser | current week, plan under 100%, no time: from the last Goal link of Focus Goals, Tab reaches Add Contribution, Tab Edit Plan of the section; Enter on each opens its page: Contributions with the dialog open, Weekly Focus on that week |
| 320 px, `en` and `uk` | browser | the region "Insights" is visible and the page has `scrollWidth <= clientWidth` with: both links (plan under 100%, no time); the "no insight" line; Unplanned Attention with a deviation (Current) and two deviations (Original) |
| Strings | unit | the new texts in both files |

The browser rows follow ADR-021. Not measured at 320 px: the Previous Week with a plan, proven in
component tests only, because the BFF cannot plan a past week; Missing Activity without its link, the
measured state minus the link; the Load error, unchanged, a deferred row of `US-07-01-web/tests.md`.

## Open points

- Existing tests this changes; PLANNING lists them: the exact results of `get-dashboard.spec.ts`, the
  card count of `dashboard-fallback/index.spec.tsx`, the whole `dashboard` object in
  `app-shell-messages.spec.ts`, the fixtures of `test/fixtures/dashboard-week.ts`, and gate specs that
  render a current week whose fixture gets `missing_activity`: they then reach `requireEligibleGoals`.
- `dashboardData` in `apps/web/e2e` has no plan under 100%; the browser rows need an option for it.
- With an underallocated plan the page has two Edit Plan links with one target, the header's and the
  insight's: locators need the region.
- WebKit: Tab takes Alt, as in the delivered keyboard checks.
- For acceptance: the `analytics` web row of the module map names the new section and its second read.
