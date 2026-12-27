---
artifact_type: context
story: US-08-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T08:24:53Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-02-web — Context

## Story in one line

`/reflection?week=<Monday>` becomes the page of one past week: its dates as the title, its status, the
three cards and the Attention Comparison of the Dashboard, read from the review of the api. It only
reads; an invalid `week` falls back to the overview.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |

> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |

> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### BR-027

> - **Rule:** Deviation = Actual − Planned (pp). Insights are deterministic, rule-based, max 4, ordered: Missing Activity → Underallocated Plan → Unplanned Attention → deviations with |Δ| ≥ 10.0 pp (unrounded) by descending absolute deviation, ties by Goal ID ascending (D55). No synthetic Alignment Score; no AI.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.

>   - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).

#### FR-041

>   - Given a pending week, then attention uses the same formulas as the Dashboard with an Original/Current toggle.

#### FR-049

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D60

> - **Decision:** D60 — An invalid `/reflection?week=` value: the api answers 400 `validation_failed` as the lists do (D-03-20, D-04-25); the web normalizes the URL, drops the parameter and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday. Affects FR-040, EPIC-08.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D05, D11, D12, D25, D26

> | D05 | Reflection supports **Original vs Actual** and **Current vs Actual**, with a comparison toggle. |

> | D11 | A week without a confirmed Weekly Plan can still be finalized; show **No Confirmed Plan**. |

> | D12 | A week without Contributions can still be finalized; show **No Actual Data**. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

> | D26 | Contributions added late to a past, unfinalized week update Actual Attention and the final review. |

#### §4

> - A past week is **Pending Reflection** until explicitly finalized, then **Finalized**. The current week is not eligible for finalization.

> - Canonical overview URL: `/reflection`. Selected-week URL: `/reflection?week=YYYY-MM-DD`, where the value is the Monday date for the week (e.g., `/reflection?week=2026-11-02`).

> - **Invalid `week` value** (BRD D60): the current week, a future week, a week before the first week of use, a date that is not a Monday, or anything unparsable. The api answers `400 validation_failed`, as the lists do (D-03-20, D-04-25); the web normalizes the URL — drops the parameter — and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday.

> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### §5.1

> Reuse the `analytics` contract `WeekAttention.of` (D-06-23, module map) and the EPIC-07 presentation rules; do not implement a competing formula.

> - **Tracked Time:** sum of all Contribution durations within the selected week, including Contributions to Goals outside the selected plan.

> - **Actual Attention for a Goal:** that Goal's Contribution minutes divided by all tracked Contribution minutes in the week, times 100.

> - **Focus Attention:** sum of Contribution minutes attributed to Goals in the **selected Original/Current plan baseline**, divided by total tracked minutes, times 100.

> - **Unplanned Attention:** sum of Contribution minutes attributed to Goals **outside the selected plan baseline**, divided by total tracked minutes, times 100.

> - **Planned vs Actual deviation:** Actual % − Planned %, in **percentage points**, for rows with a defined Planned %.

> - **Original vs Current toggle:** changes the selected planned baseline, and therefore potentially Focus/Unplanned classification and aggregates; it does not change underlying Contribution minutes or Tracked Time.

> - Use exact minutes for calculations; display percentages and pp deviations to **one decimal**. Explain rounding differences where relevant. A share that is not zero and rounds to 0.0% reads **"<0.1%"** (BRD BR-026, as on the Dashboard and in Weekly Focus — EPIC-06 §12, design README).

> - With a confirmed plan but **zero Contributions**, show Planned values and **No Actual Data** rather than fabricated 0% actual shares or deviations.

> - With **no confirmed plan**, show Tracked Time if present, but Focus/Unplanned Attention and Planned vs Actual comparison are unavailable (`—`). **Do not label all tracked time as 100% Unplanned.**

> - A Goal with zero Contributions shows 0% Actual **only if total weekly tracked time is greater than zero**.

> - The Unplanned Attention row has no Planned Attention baseline; its **Δ (pp) must be `—`**, not a calculated deviation.

#### WR-02, WR-03

> | WR-02 | Select Pending Week | Open `/reflection?week=YYYY-MM-DD` and load current Review. |

> | WR-03 | Review Attention Alignment | Toggle Original/Current vs Actual; show consistent attention data. |

#### WR-AC-02, 04, 07, 08, 09, 10, 17, 47, 48, 51

> | WR-AC-02 | All past weeks from the user's first week of use can be selected. |

> | WR-AC-04 | Past, unfinalized weeks display Pending Reflection. |

> | WR-AC-07 | Historical week boundaries use the timezone fixed for that week. |

> | WR-AC-08 | Reflection offers Original vs Actual and Current vs Actual comparison. |

> | WR-AC-09 | Actual Attention is derived from weekly Contributions, using EPIC-07 formulas. |

> | WR-AC-10 | Focus/Unplanned classification follows the selected plan baseline. |

> | WR-AC-17 | Late Contributions to an unfinalized past week update Actual Attention. |

> | WR-AC-47 | A `week` value that is the current week, a future week, a week before the first week of use, not a Monday, or unparsable is answered by the api with `400 validation_failed`; the web drops the parameter from the URL and shows the overview. A non-Monday date is not rounded to its Monday (BRD D60). |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

> | WR-AC-51 | A share that is not zero and rounds to 0.0% is shown as "<0.1%" (BRD BR-026). |

#### Screens 02, 03, 08, 15

> | 02 | `/reflection?week=2026-11-02` | Weekly Reflection | Pending Week — Review; summary and review entry points. |

> | 03 | `/reflection?week=2026-11-02` | Weekly Reflection | Original vs Actual; **Unplanned Attention Δ (pp) = `—`**, not +18.0 pp. |

> | 08 | `/reflection?week=2026-11-02` | Weekly Reflection | No Confirmed Plan / No Actual Data; Finalize allowed if Draft saved. |

> | 15 | `/reflection?week=2026-11-02` | Weekly Reflection | No Weekly Plan — Finalize Allowed; Tracked Time may be nonzero; **Focus Attention = `—`, Unplanned Attention = `—`**, not 100%. |

#### §10 — invalid week; §10.1

> - **Invalid `week` value**: no screen of its own; the URL is normalized and the overview (Screen 01) is shown (BRD D60, §4).

> - Do not fabricate analytics: use actual saved data, or clearly show unavailable/empty states.

> - **No Confirmed Plan** and **No Actual Data** are distinct and can coexist.

> - A Finalized status must always be server-confirmed; do not optimistically display permanent success. A success shows no notification (BRD FR-049): the Finalized page state is the confirmation.

> - The correction to Screen 15 supersedes the original mockup's erroneous 100% Unplanned Attention.

#### §11 — EPIC-06, EPIC-07

> - Goals present in historical plans remain eligible for review even if currently Completed or Archived.

> - Both surfaces use the same tracked-minute denominator, baseline-dependent Focus/Unplanned classification, percentage rounding, and No Actual Data semantics.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-02 (names kept once finalized)

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
>   Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
>   approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
>   were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
>   (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
>   Weekly Focus stay live.

#### D-08-04

> - **Decision:** Proposed placement. The browser checks and the manual pass need an account with past
>   weeks that hold a plan, Contributions and progress. The application cannot make one: a new account
>   starts in the current week (A2, D61), a plan is never made for a past week (BR-020) and a progress
>   update is never backdated (BR-017). US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

#### D-08-10

> - **Decision:** The Reflection read models name the status of a past week `pending` (Pending
>   Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
>   `not_finalized` / `finalized` / `outside_reflection`.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

#### D-08-12

> - **Decision:** A `week` that is a Monday but is the current week, a future week or a week before
>   the first week of use is answered `400 validation_failed` with `fieldErrors.week` =
>   `week_not_reviewable`, one code for the three cases. `calendar_date` and `monday` stay for a
>   value that is not a date or not a Monday. Every Reflection endpoint that takes a week refuses
>   these weeks the same way.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/stories/epic-07/decisions.md

#### D-07-08 (the Total row of the shared comparison)

> - **Decision:** On the Dashboard the Needs Review badge stands in the Total row of the Attention
>   Comparison and is shown only while the Planned total of the chosen version is below 100%. The
>   second reason of BR-019 (D44), an inactive Goal in the Current Plan of the current or a future
>   week, is not shown as Needs Review on the Dashboard: the inactive Goals carry their own badges in
>   the rows, and the full mark with its reasons stays on Weekly Focus. The Dashboard answer needs no
>   flag for it and the web makes no second request.

### docs/design/README.md

#### Foundations — Page column, Page header

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Tables, Badges

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Messages, Mobile

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Comparison, Actual percentages

> - **Comparison.** One table at a time; the compared version is chosen with pills (Current by
>   default, Original), page state. Unplanned Attention is always a row and lists the outside
>   Goals with their share and time. Below `sm` Planned is a line under the Goal.

> - **Actual percentages** follow BRD BR-026, as on the Dashboard and in Reflection: from exact
>   minutes, one decimal, no row adjusted to reach 100.0%; an info button beside the Total opens
>   the shared Tooltip with the rounding explanation. Planned stays a whole percent. A share that
>   is not zero and rounds to 0.0% reads "<0.1%". (The whole-percent rounding first chosen at the
>   review was withdrawn the same day because it contradicted BR-026.)

#### EPIC-07 — pills, Δ

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Δ is coloured by its sign (owner, 2026-12-23): above the plan `text-info`, below it
>   `text-warning-text`, a Δ that reads 0.0 pp muted. Blue and orange, not green and red: the
>   success green does not reach 4.5:1 as text, and a deviation is not a good or a bad result.

#### EPIC-08

> summary cards and the Attention Comparison are drawn by the EPIC-07 functions of
> `dashboard.js` (EPIC-08 §5.1), so their figures follow the same formulas.

> - **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
>   Attention, Attention Comparison, Goal Progress, Your Reflection, the finalization. The boards' tabs (Plan &
>   Results / Reflection / Summary) and the History tab (A7) are not drawn.

> - **The title of a week page is the week**, with the status badge **Pending Reflection**
>   (`badge-warning`, hourglass) or **Finalized** (`badge-neutral`, lock) and a back link to the
>   overview. There is no "Ready to Finalize" status.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**

>    - pure functions and Zod schemas (valid and invalid cases, boundaries);

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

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

## Existing code

Paths without a root are under `apps/web/`; `G/` = `src/features/analytics/components/dashboard-gate/`.

| What | Where | Use |
| --- | --- | --- |
| `GET /api/v1/reflections/weeks/{week}` (`getWeekReview`): the week, `status`, `finalizedAt`, `attention`; `400 validation_failed` (`week`), `401 session_*` | dependency spec → Design; `GetWeekReviewData`, `WeekReviewResponseDto` in `packages/api-client` | consume, already generated; no vector set. The answer now also has `progress`, `weeklyAttention` and `reviewVersion` (later api stories), not needed here |
| Adapters of the same shape | `src/lib/api/get-dashboard.ts`, `get-week-attention.ts`, `list-past-weeks.ts` | model for the new one. Reuse `toVersion` (`version-attention.ts`), `isShare`, `isCount` (`body-checks.ts`), `isRecord` (`get-weekly-plan.ts`), `apiFailure`. The check of a version's `focus` and `deviation` is private in `get-dashboard.ts` with priority and insights; the check of a week item is private in `list-past-weeks.ts`: share, do not copy (a second `isRecord` was a blocking finding in US-08-01-web) |
| Cards | `G/summary-cards.tsx`, `summary-card.tsx`, `no-value.tsx`, `../summary-grid/`, `utils/summary-shares.ts` | move and share. Typed on `DashboardWeek` and `period`; the review has no `period`, priority, progress, all-time minutes or insights |
| Comparison | `G/comparison-table.tsx`, `comparison-section.tsx`, `no-plan-comparison.tsx`, `utils/deviation-tone.ts`, `COMPARISON_TITLE_ID` | move and share, same typing note. `no-plan-comparison` imports `@/features/contributions` and the Dashboard's next step, which `components/ui` may not (§8) |
| Pills and the version choice | `G/dashboard-sections.tsx`, `src/hooks/use-compared-version.ts` | the hook is shared already; the component also draws Focus Goals and Insights, which this page has not |
| Weekly Focus has its own Comparison tab | `src/features/focus/components/week-tab-gate/` | not touched |
| `?week=` schema, one cached read, redirect | `src/features/focus/schemas/weekly-focus-query-schema.ts`, `utils/require-week-view.ts`; `src/features/analytics/utils/require-dashboard.ts` | model: `undefined` / `null` / value; `redirect(…, RedirectType.replace)`; `redirectIfSessionEnded`; `null` = Load error |
| `PeriodBoundary` | `src/features/analytics/components/period-boundary/` | model: without a key by `week` the overview stays on screen instead of the skeletons (§6) |
| Page, overview | `src/app/[locale]/(protected)/reflection/page.tsx`, `src/features/reflections/` | the page draws the overview header as its static frame; the header now depends on `week`, and a page awaits no `searchParams` and does not branch (§6, §8). The overview's list must not be read on a week page |
| `WeekStatusBadge` | `src/features/reflections/components/reflection-overview/week-status-badge.tsx` | reuse; a second folder uses it, so it gets its own (§8). It calls `useI18n` with no `'use client'` of its own |
| `reflectionWeekHref` | `src/features/reflections/utils/` | reuse; the overview has no href helper |
| `PageHeader` (back link, badges, `subtitleSlot`), `DetailsSkeleton`, `StateBlock` | `src/components/ui` | reuse |
| `useRetryLoad` + `useRetryButton` | `src/hooks`; together in `src/features/analytics/hooks/use-dashboard-retry.ts` | Try again of a server read that keeps the focus, then the page title (§9a) |
| `formatCalendarRange`, `formatShare`, `formatPercentagePoints`, `formatDuration` | `src/features/i18n` | reuse; `formatShare` gives "<0.1%" |
| Messages `dashboard.summary`, `dashboard.comparison`, `focus.comparison`, `focus.plan` | `src/features/i18n/messages/` | the texts of the shared parts |
| `PageRereadListener` | `(protected)/layout.tsx` | already refreshes the page on return and on a changed revision, so a late Contribution shows (WR-AC-17) |
| `dashboardData` (`versions: 2`, `hasPlan`, `hasTime`), `bffCall`, `signUp`, `moveBackWeeks` | `e2e/` | data in the current week, then moved back: a real pending week. The loading state: the page without JavaScript, as in `e2e/no-horizontal-scroll.browser-spec.ts` |
| **Gap:** no browser state for a Finalized week or a failed read | — | the read is on the server, so `page.route` cannot stub it, and the web has no Finalize before US-08-09-web: component tests |
| Tests this story changes | `reflection/page.spec.tsx`; the specs of the moved parts; the last step of `e2e/reflection-overview.browser-spec.ts` | that step expects the overview table after a week is opened |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Server gate or TanStack Query? | A server gate: one resource, no change in place, and the shared parts render on the server | web-patterns §6; `dashboard-gate` |
| R2 | Which values of `week` reach the api? | One value of the shape `YYYY-MM-DD`; anything else (empty, repeated) is replaced with no call. Every `400` of the api is replaced too. The web checks neither Monday nor range | `weekly-focus-query-schema`; D-08-12, ADR-014 |
| R3 | A new history entry for the dropped parameter? | No, it is replaced; no message is shown | `require-dashboard`; epic §10 |
| R4 | Where is the version choice kept, and until when? | Page state, Current first; another week starts at Current | design README → EPIC-06 Comparison; `dashboard-content` (key by week) |
| R5 | Pills with one version, and without a plan? | One version: none. No plan: both disabled | design README → EPIC-07; mockup |
| R6 | Has the block without a plan a link? | To that week's Contributions, only with time above 0; no Create | delivered Previous Week (US-07-07-web C1); mockup |
| R7 | Needs Review in the Total? | Yes, when the Planned total is below 100%, as the shared table and the mockup draw it | D-07-08 |
| R8 | A banner or the time of finalization on a Finalized week? | Not here: US-08-09-web AC-4. The badge only | US-08-09-web |
| R9 | Skeletons and sections drawn? | Only the delivered ones: cards and comparison. Weekly Attention, Goal Progress, answers and Finalize are US-08-03-web to US-08-09-web | stories; D-07-06 did the same for the Dashboard |
| R10 | Tab title? | One fixed title, as the Details pages have | `projects/[id]/page.tsx` |
| R11 | Back link? | "Weekly Reflection" / «Тижнева рефлексія» to `/reflection` | mockup 02 |
| R12 | Toast on a failed read? | No, the error block | Foundations → Messages |

## Questions for the human

### Q1 [states] — blocking

- **Question:** What stands as the page title while the week is read, and when the read failed?
- **Why it matters:** the mockup draws the dates of the week ("Nov 16 – 22, 2026") in both states. The
  URL gives only the Monday; the Sunday comes with the answer, and the web computes no week
  (ADR-014). The `h1` is also where the focus goes after Try again.
- **Recommended:** while loading, skeleton bars for the back link and the title, as the Details pages
  do. On a failed read, the back link and the title "Past week" / «Минулий тиждень» (a delivered
  text), with no status.

### Q2 [states] — blocking

- **Question:** The week is on screen, the page re-reads itself on return to the tab or after a change
  elsewhere, and that read fails. Does the week stay, or does the error block replace it?
- **Why it matters:** D-05-22 keeps shown data over a failed background re-read; it was made for
  TanStack lists, and the Dashboard follows it. AC-5 says a failed read shows the error block, and
  Weekly Focus and the Details pages do that. The Dashboard's `KeptContent` is tied to its own stores,
  so keeping the week adds a second change outside `reflections`.
- **Recommended:** the error block, as AC-5 says; Try again brings the week back. US-08-06-web, which
  puts typed answers on this page, asks again.

### Q3 [copy] — not blocking

- **Question:** Do the cards and the comparison say "that week" / «той тиждень», as delivered for the
  Previous Week, or "this week", as mockup 02 draws them?
- **Why it matters:** it fixes strings and tests. "That week" was chosen because "this week" is the
  other period of the Dashboard (US-07-07-web C2); this page has no such pair. The mockup's later
  banner here says "This week is finalized" (US-08-09-web).
- **Recommended:** the delivered "that week" texts: one set of strings for the shared parts, and no
  confusion with the current week.

### Q4 [copy] — not blocking

- **Question:** Which wording has the load error? Mockup: "The week could not be loaded", "Nothing is
  shown, so that no outdated value is taken for a current one." The overview of the same feature:
  "Couldn't load the weeks", "Check your connection and try again."
- **Why it matters:** both forms are delivered (the first on the Dashboard).
- **Recommended:** the overview's form, as decided in US-08-01-web C2: "Couldn't load the week" / «Не
  вдалося завантажити тиждень», the same second line, Try again / «Спробувати ще раз»; the shared
  "Loading…" for loading.

### Q5 [copy] — not blocking

- **Question:** Is the mockup's subtitle used now, although Goal Progress and the answers come with
  later stories? Pending: "Compare the plan with the recorded time, look at the progress of the goals
  and write your reflection." Finalized: "The review of this week and your answers, as they were when
  it was finalized."
- **Why it matters:** until US-08-03-web and US-08-06-web the page has neither part.
- **Recommended:** yes, both texts now: the epic is merged as a whole, and the delivered overview
  already says "write your reflection and finalize it".

## Needs an ADR

None.

## Drift

- Mockup 02 shows the full dates of the week while loading and on a load error; ADR-014 wins (Q1).
- Mockup 02 says "this week" and «Спробувати знову» where the delivered texts differ (Q3, Q4).

## Mockups (web)

| File | States |
| --- | --- |
| `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` | `?state=` `review` (Screen 02), `original` (03), `no-plan-no-data` (08), `no-actual`, `no-plan` (15), `loading`, `error`. The other states belong to later stories |
| `docs/design/mockups/epic-08-weekly-reflection/reflection.js` | `weekPage`: header, skeletons, load error, `en` / `uk` |
| `docs/design/mockups/epic-07-alignment-dashboard/dashboard.js` | `summary`, `comparison`: the shared parts |
