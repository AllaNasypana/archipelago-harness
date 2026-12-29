---
artifact_type: context
story: US-08-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T13:05:59Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: 20976a16208e }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
---

# US-08-03-web — Context

## Story in one line

The page of a past week gets the section Goal Progress under the Attention Comparison: each reviewed
Goal with its Start, End and Change of that week, as the api gives them, the same whichever plan
version is compared. It only reads.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

> | Focus Goal | Goal included in a confirmed plan version (at least 1 per version; at most 100, BR-019) | Goal in general | S6 |

> | Progress Event | Immutable record of one successful Progress change (previous %, new %, server timestamp, note) | Contribution | S5 §2.2 |

#### BR-026 (one decimal: values computed from minutes)

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: deduplicated union of Original and Current Focus Goals; without a plan, Goals with Contributions or Progress Events in the week.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-041

>   - Given a Goal with last event 20% before the week and 35% inside it, then Start 20%, End 35%, Change +15 pp; with no event inside the week, Change 0 pp.

>   - Given the toggle is switched, then the Progress Review Goal set does not change.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D06, D13, D14, D15, D16, D29, D30

> | D06 | Historical Goal Progress shows start, end, and change in percentage points (pp). |

> | D13 | Start Progress is the latest Progress Event strictly before the week start; if none exists, use 0%. |

> | D14 | End Progress is the latest Progress Event strictly before the week end (exclusive), even when finalization happens later. |

> | D15 | Weekly Progress Change = End Progress − Start Progress, in pp; negative changes are valid. |

> | D16 | Progress Review includes Goals in Original or Current Plan; when no confirmed plan exists, include Goals with Contributions or Progress Events during the week. |

> | D29 | Progress Review shows the **union** of Goals in Original and Current Plans, without duplicates, regardless of comparison-toggle selection. |

> | D30 | With no Progress Event inside the week but a prior event, Start = End = prior value and Change = 0 pp. |

#### §5.2

> - **Change:** End − Start in pp, including negative values.

> - The display is historical: a Goal's current progress today must not overwrite its historical week-end value.

> - With a confirmed plan, review the **deduplicated union** of Goals in Original and Current Plan; changing the attention-comparison toggle must not change this set.

> - With no confirmed plan, include Goals with Contributions or Progress Events in that week; do not add all user Goals without relevant activity.

> - Completed/Archived Goals already present in an applicable historical plan remain visible in the review.

> - Reflection never creates or edits Progress Events and does not derive progress percentages from tracked time.

#### WR-04

> | WR-04 | Review Historical Progress | See union of plan Goals, start/end/delta; no duplicate Goals or dependence on attention toggle. |

#### WR-AC-11…16, 41, 42, 52

> | WR-AC-11 | Start Progress is the last event before week start, or 0% if none. |

> | WR-AC-12 | End Progress is the last event before the exclusive week end, carrying forward the start value if no event occurs during the week. |

> | WR-AC-13 | Weekly Progress Change equals End − Start in pp. |

> | WR-AC-14 | Negative weekly Progress Change is supported. |

> | WR-AC-15 | With a confirmed plan, Progress Review includes Goals from Original or Current Plan. |

> | WR-AC-16 | Without a confirmed plan, Progress Review includes Goals with Contributions or Progress Events during the week. |

> | WR-AC-41 | Progress Review deduplicates the union of Original/Current Plan Goals and does not change the Goal set when the attention comparison toggle changes. |

> | WR-AC-42 | If no Progress Event occurs during the week, End carries forward Start and Change is 0 pp, including when Start is nonzero. |

> | WR-AC-52 | Around a profile timezone change every Progress Event is reviewed in exactly one week, the one the `weeks` contract gives for its instant; an Event in the hours after a move west is in the new week (D-03-33, D-05-07, BRD D48). |

#### Screens 04, 08

> | 04 | `/reflection?week=2026-11-02` | Weekly Reflection | Historical Goal Progress; Start, End, Change. |

> | 08 | `/reflection?week=2026-11-02` | Weekly Reflection | No Confirmed Plan / No Actual Data; Finalize allowed if Draft saved. |

#### §10.1

> - Do not fabricate analytics: use actual saved data, or clearly show unavailable/empty states.

> - **No Confirmed Plan** and **No Actual Data** are distinct and can coexist.

#### §11 — EPIC-05, EPIC-06

> - Historical Start/End values use event timestamps and fixed week boundaries, not current Goal progress.

> - Goals present in historical plans remain eligible for review even if currently Completed or Archived.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
>   Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
>   approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
>   were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
>   (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
>   Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
>   US-08-10-api does it. If the owner wants live names here as well, the gate is the place to say so:
>   US-08-10-api then shrinks to tests.

#### D-08-04

> - **Decision:** Proposed placement. The browser checks and the manual pass need an account with past
>   weeks that hold a plan, Contributions and progress. The application cannot make one: a new account
>   starts in the current week (A2, D61), a plan is never made for a past week (BR-020) and a progress
>   update is never backdated (BR-017). US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4). The runbook
>   uses it for past weeks, where earlier passes made their data through the application only
>   (US-07-01-ops AC-4) or by the owner's own SQL; the data are still made through the application
>   first and only then moved. The owner approves that departure with this decision.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

### docs/design/README.md

#### Foundations — Tables, Badges, Mobile

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-07 — Δ

> - Δ is coloured by its sign (owner, 2026-12-23): above the plan `text-info`, below it
>   `text-warning-text`, a Δ that reads 0.0 pp muted. Blue and orange, not green and red: the
>   success green does not reach 4.5:1 as text, and a deviation is not a good or a bad result.

#### EPIC-08

> - **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
>   Attention, Attention Comparison, Goal Progress, Your Reflection, the finalization. The boards' tabs (Plan &
>   Results / Reflection / Summary) and the History tab (A7) are not drawn.

> - **Goal Progress.** Start, End and Change in whole percentage points; the Change is coloured
>   by its sign as the Δ of the Attention Comparison (owner, 2026-12-27; it replaces the
>   uncoloured Change of 2026-12-25): a rise `text-info`, a fall `text-warning-text`, a 0 pp
>   muted; below 640 px Start and End stand under the Goal.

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

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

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

Paths without a root are under `apps/web/`; `V/` = `src/features/reflections/components/reflection-view/`.

| What | Where | Use |
| --- | --- | --- |
| `progress` of `GET /api/v1/reflections/weeks/{week}`: per Goal `goalId`, `name`, `completed`, `archived`, `project`, `start`, `end` (integers 0–100), `change` (integer −100…100), none nullable; `[]` only without a plan and activity; no new error, no vector set | dependency spec → Response DTO; `WeekReviewGoalProgressResponseDto` in `packages/api-client` | consume, already generated. The dependency spec says names are live; since US-08-10-api a finalized week gives the kept ones, and the web shows what it gets |
| `getWeekReview`, `WeekReview` | `src/lib/api/get-week-review.ts` | extend: it drops `progress` today. No second request |
| Check of a Goal's common fields | private in `toGoal`, `src/lib/api/version-attention.ts`; `isCount`, `isNumber` in `body-checks.ts`, `isRecord` in `get-weekly-plan.ts` | share, do not copy |
| `WeekContent` | `V/week-content.tsx` | two branches, with and without a plan: the section stands last in both |
| `WeekSections` | `V/week-sections.tsx` | client part that follows the pills. The section is not one of its version views, so the pills cannot change it (AC-2) |
| `PlanGoalCell`, `planGoalState` | `src/components/ui/plan-goal-cell/`, `src/lib/utils/` | reuse: row header with the link to Goal Details, one state badge, the Project, and `children` for the line below `sm`; its goal type fits an item |
| `deviationTone` | `src/components/ui/comparison-table/deviation-tone.ts` | the colour by sign, right for integers too. Private to that folder: a second user moves it to a shared place (§8), no copy |
| `formatPercent`; `formatPercentagePoints` | `src/features/i18n/utils/format-number.ts` | the first for Start and End. The second gives one decimal ("+15.0 pp"), so the whole-pp value ("+15 pp", "−10 pp", "0 pp"; «в. п.») needs a named style there with its spec (ADR-020); the message `common.percentagePoints` is reusable |
| "30% → 45%" with `sr-only` words | `src/features/goals/components/goal-details-gate/goal-progress-history-table.tsx` | model for the line under the Goal |
| Section and table | `card section-card`, `section-title`, `data-table*`, `hint-line` + `line-icon` in `src/styles/components.css`; markup models `comparison-table/`, `insights-section.tsx` (one line when empty) | reuse |
| `WeekReviewFallback` | `src/features/reflections/components/week-review-fallback/` | `SummarySkeleton sections={1}` counts the sections under the cards |
| Messages | `goals.list.columns`, `goals.details.history.columns.change`, `focus.plan.columns.goal`, `reflections.week` in `src/features/i18n/messages/` | "Goal" and "Change" exist; the title, Start, End and the texts are new |
| Page data for browser checks | `e2e/past-weeks.ts` (`pastWeekData` with `beforeMove`, `moveBackWeeks`), `e2e/dashboard-data.ts` (`versions: 2`: the second Goal only in the Original) | no helper makes progress: `PATCH /api/goals/{id}/progress` (`progress`, `note`, `version`) in `beforeMove` gives an Event of that week. A Start above 0 needs an Event, a move back, a second Event and another move |
| Tests this story touches | `get-week-review.spec.ts` (`body` has no `progress`), `src/test/fixtures/week-review.ts`, `reflection-fallback/index.spec.tsx` (counts skeletons), `V/week-review-gate.spec.tsx`, `e2e/reflection-week.browser-spec.ts`, `e2e/no-horizontal-scroll.browser-spec.ts` | the gate spec expects no table at all on a week without a plan; with activity there is one now. A Goal's name now stands in two tables |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which Goals, in which order? | The api's list as it comes: Current Plan order, then Goals only in the Original; without a plan by time, then Goals with only a progress update. The web neither sorts nor filters | dependency spec AC-3, AC-4 |
| R2 | Does the web compute the Change or handle a timezone change? | No, it shows `change`; the week of an Event is the api's | dependency spec AC-1, AC-5; ADR-014 |
| R3 | Is "whole percentage points" against BR-026? | No. Its one decimal is for shares computed from minutes; progress is a stored integer, and FR-041 writes "Change +15 pp" | BR-026, FR-041; README → EPIC-08 |
| R4 | Do Start and End have a sign or "pp"? | No, they read "30%"; only the Change has the sign and "pp", with 0 unsigned | FR-041; mockup `goalProgress` |
| R5 | When does the one line stand instead of the table? | When the list is empty, which only a week without a plan can give; then no description either. A plan without time keeps its table | dependency spec AC-4; Glossary, Focus Goal; mockup `no-plan-no-data`, `no-actual` |
| R6 | How does a Completed or archived Goal look? | Its row stays, with at most one badge, also Project archived, as in the comparison above it | `planGoalState`; epic §5.2 |
| R7 | Is the name a link? | Yes, to Goal Details, the only control of the row | mockup; `PlanGoalCell` |
| R8 | What does a screen reader get below 640 px, where the Start and End columns are hidden? | The line under the Goal names both values with `sr-only` words; the arrow is decoration | `goal-progress-history-table.tsx`; NFR-005 |
| R9 | Is colour the only sign of a fall? | No, the Change has its sign | NFR-005; README → EPIC-07 |
| R10 | `progress` missing or malformed in a `200`? | The load error of the whole week, as for any other shape: it is one read | US-08-02-web spec → BFF and data; D-08-11 |
| R11 | A second skeleton section? | Yes, the skeletons count the delivered sections | US-08-02-web context R9 |
| R12 | Is a finalized week different here? | No, the same section for both statuses | mockup 10; D-08-02 |

## Questions for the human

### Q1 [copy] — not blocking

- **Question:** Do the texts of a week without a plan say "that week" / «того тижня», as the rest of
  the page does, or "this week" / «цього тижня», as the mockup draws them?
- **Why it matters:** it fixes two strings in `en` and `uk` and their tests. US-08-02-web C3 kept "that
  week" for the cards and the comparison, on the same page, but did not decide for new sections.
- **Recommended:** "that week", so that the page has one wording:
  - description: "The goals with time recorded or progress updated in that week. Start and End are the
    progress recorded before the week began and before it ended, not the progress of the goal today." /
    «Цілі, на які того тижня записано час або оновлено прогрес. Початок і кінець — це прогрес, записаний
    до початку тижня і до його завершення, а не прогрес цілі сьогодні.»
  - empty line: "No goal had time recorded or progress updated in that week." / «Того тижня на жодну
    ціль не записано часу й не оновлено прогрес.»

  The other texts are the mockup's: title "Goal Progress" / «Прогрес цілей»; columns Start, End, Change /
  «Початок», «Кінець», «Зміна»; with a plan "The goals of the Original and the Current Plan. Start and End
  are …" / «Цілі початкового та поточного планів. Початок і кінець — …».

## Needs an ADR

None.

## Drift

- README → EPIC-08 says Start and End are "in whole percentage points"; the mockup and FR-041 write them
  as percent, and only the Change in pp (R4).
- The mockup can draw a Completed and an Archived badge together and has no Project archived; the shared
  row shows one badge (R6).
- The mockup says "in this week" (Q1).

## Mockups (web)

| File | States |
| --- | --- |
| `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` | `?state=` `progress` (Screen 04: a rise, 0 pp, a fall), `original` (same Goals), `no-plan`, `no-plan-no-data` (the one line), `no-actual`, `loading` |
| `docs/design/mockups/epic-08-weekly-reflection/reflection.js` | `goalProgress`, `formatChange`: markup, `en` / `uk` texts |
