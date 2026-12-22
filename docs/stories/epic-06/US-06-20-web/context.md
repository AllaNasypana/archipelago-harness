---
artifact_type: context
story: US-06-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T11:19:14Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: d9a4b4026d0a }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d9a4b4026d0a }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9a4b4026d0a }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
---

# US-06-20-web — Context

## Story in one line

The read-only confirmed plan on the Plan tab of `/weekly-focus` renders the api's derived Needs
Review as it now comes: the badge beside the version badge, one line under the table per reason
(`unallocated`, `inactive_goals`), and a highlight on each Goal row with `causesNeedsReview`,
keeping its state badge; a Goal completed in the plan's own week, a past week and an earlier
version show nothing for inactive Goals. The web renders the read and derives no reason (BR-019
D44, FR-028, WF-AC-09, 10, 41…43, D-06-29, D-06-30).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Needs Review

> | Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.

> - **Example:** A Goal of the plans of this week and the next is completed on Wednesday → this week's plan shows it as Completed without Needs Review; the next week's plan is marked Needs Review, also after that week becomes the current one.

#### D44

> - **Decision:** D44 — The Current Plan of the current or a future week is marked Needs Review while it contains an archived Goal, a Goal of an archived Project or a Completed Goal, except a Goal completed during that same week, even if archived afterwards. The mark is derived; versions are not changed. Extends C6. Affects BR-019, BR-022, FR-028, EPIC-06.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

#### FR-028 — inactive Goal

> - Given a confirmed plan of the current or a future week contains an inactive Goal, then the plan is marked Needs Review with that reason and the Goal is highlighted, except for a Goal completed during that same week (BR-019, D44).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005 — requirement, Tables

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2 decisions 28, 33

> 28. A plan with total Planned Attention below 100% can be confirmed; display its unallocated percentage and **Needs Review** status.

> 33. The Current Plan of the current or a future week is marked **Needs Review** while it contains an inactive Goal: archived, of an archived Project, or Completed. A Goal completed during the plan's own week does not mark the plan of that week, even if archived afterwards (BRD BR-019, D44).

#### §3 Needs Review

> | Needs Review | Valid plan that asks for attention: its total Planned Attention is below 100%, or it is the Current Plan of the current or a future week and contains an inactive Goal (decision 33). Derived on reading, never stored. |

#### §4.3 inactive Goals

> - While such a Goal makes the plan need a review (decision 33), show Needs Review with its reason and highlight the Goal. A plan can have both reasons. The mark disappears when the Goal is removed, restored or reopened; no version is written. Past weeks and earlier versions in Version History are marked by their total only.

#### §9 rows

> | Confirmed Goal later inactive | Keep in later versions with warning; the plan needs a review (decision 33); block newly adding inactive Goals. |
> | Goal completed during the plan's own week | Completed badge only; the plan does not need a review for it. |

#### WF-AC-09, 10, 41, 42, 43

> - **WF-AC-09:** A plan below 100% can be confirmed with Needs Review.
> - **WF-AC-10:** Unallocated Attention is displayed when total is below 100%.
> - **WF-AC-41:** The Current Plan of the current or a future week that contains an archived Goal, a Goal of an archived Project or a Completed Goal is marked Needs Review with that reason, and the Goal is highlighted; plans of past weeks and earlier versions are not marked for this reason.
> - **WF-AC-42:** A Goal completed during the plan's own week, in the timezone of that week, does not mark the plan of that week, even if it is archived afterwards; a Goal completed before the week began does.
> - **WF-AC-43:** The mark disappears when the Goal is removed from the plan by a new version, restored or reopened, and no stored version is changed by it.

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/stories/epic-06/decisions.md

#### D-06-29

> Placement in this backlog:
> US-06-20-api (the Needs Review rule, one function), US-06-21-api (the read of what an action
> affects, on the `focus` side), US-06-22-api (the cascade in the workflow `project-archiving`,
> `risk: high`, with the migration), US-06-23-api (a Goal archived with its Project is told
> apart); US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`), US-06-22-web
> (`projects`); US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.

#### D-06-30

> - **Decision:** The exception of BR-019 (D44) for a Goal completed during the plan's own week holds
>   only while that completion stands. A Goal completed in the week, then reopened and afterwards
>   archived (itself or with its Project), is an archived Goal and marks the plan Needs Review. A Goal
>   archived without being reopened keeps the exception.

#### D-06-03

> The
> warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
> by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
> (US-06-07-api, US-06-07-web)

### docs/stories/epic-06/US-06-10-web/clarification.md

#### Q1 — History highlights handed to this story

> - **Decision:** History shows the item's `needsReview` badge and each Goal's state badge only; row highlights (`causesNeedsReview`) and the reason line (`needsReviewReasons`) in History belong to US-06-20-web.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Badges, Goal statuses

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it when the plan needs a review, and Edit Plan
>   as an `outline` button in the heading row; no Expected column.

#### EPIC-06 — Needs Review

> - **Needs Review** (BRD BR-019, D44; owner, 2026-12-17). The badge has up to two reasons, each one
>   line under the table: the share that is not allocated, and the inactive Goals ("Some goals are
>   no longer active. Edit the plan to remove them, or restore or reopen them."). The row of each
>   Goal that causes it is highlighted and keeps its state badge. A Goal completed during the plan's
>   own week has only its Completed badge. While editing, a retained inactive Goal does not block
>   Save Changes. A past week and an earlier version in History have the badge by their total only.

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

## Existing code

| What                                                                                                                                                                                                                                                                                                                                                                                             | Where                                                                                                                                                         | Use                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Contract: `needsReview` (either reason), `needsReviewReasons` (`'unallocated' \| 'inactive_goals'`, always that order, `[]` when false) on the plan and each History item; `causesNeedsReview` on every Goal row; same on all five routes (read, confirm `201`, save `200`, carry-forward, versions `current` item); `false` / total only outside the `current` plan of a current or future week | `docs/stories/epic-06/US-06-20-api/spec.md` (AC-1…AC-5, Response DTO); `packages/api-client/src/generated/types.gen.ts` (already regenerated, lines ~546–600) | the only source of reasons and causes; no new endpoint, no new error                                                                  |
| Plan reader `toGoal` / `toPlan` / `toRead`, types `PlanGoal`, `PlanVersion` (strict guards, `unexpectedFailure` on a bad shape)                                                                                                                                                                                                                                                                  | `apps/web/src/lib/api/get-weekly-plan.ts`                                                                                                                     | drops both new fields today; `toGoal` is shared with the versions and carry-forward readers                                           |
| Versions reader `toItem`, `PlanHistoryItem`                                                                                                                                                                                                                                                                                                                                                      | `apps/web/src/lib/api/list-weekly-plan-versions.ts`                                                                                                           | drops `needsReviewReasons`; its spec fixture uses a wrong literal `'not_fully_allocated'` (line 38) that a strict parser would refuse |
| `PlanTable` (Goal rows via `PlanGoalCell`, Total row with "Not allocated" from `needsReview`, `isSnapshot` → from `unallocated > 0`)                                                                                                                                                                                                                                                             | `features/focus/components/week-tab-gate/plan-table.tsx`                                                                                                      | shared by the Plan view and the History snapshot; line 22 must follow the total (R2)                                                  |
| `WeeklyPlanView` (time, `PlanTable`, `inactiveHint` line whenever `planGoalState` finds an inactive Goal)                                                                                                                                                                                                                                                                                        | `week-tab-gate/weekly-plan-view.tsx`                                                                                                                          | the Plan tab read view, also the `view` slot of `WeeklyPlanEdit`; the hint is a web-derived line (Q1)                                 |
| `PlanVersionBadges` (+ `NeedsReviewBadge`, `badge-warning` + `TriangleAlert`)                                                                                                                                                                                                                                                                                                                    | `week-tab-gate/plan-version-badges.tsx`, `needs-review-badge.tsx`                                                                                             | badge already keyed on `needsReview`; its doc comment "when its total is below 100" goes stale                                        |
| `PlanGoalCell`, `GoalStateBadge`, `planGoalState` (Project archived → Archived → Completed)                                                                                                                                                                                                                                                                                                      | `week-tab-gate/plan-goal-cell.tsx`, `goal-state-badge.tsx`, `features/focus/utils/plan-goal-state.ts`                                                         | the row's state badge stays (AC-1, AC-3)                                                                                              |
| `HistoryBody` / `VersionHistory` (badge from item `needsReview`, snapshot `PlanTable isSnapshot`)                                                                                                                                                                                                                                                                                                | `week-tab-gate/history-body.tsx`, `version-history.tsx`                                                                                                       | see Q4                                                                                                                                |
| Row highlight precedent: plan form refused rows `bg-warning-soft`; tokens `--warning-soft`, `--warning-text`; `.hint-line`, `PlanNoticeLine` (`tone="warning"`)                                                                                                                                                                                                                                  | mockup `weekly-focus.js` `formRow`; `styles/theme.css`, `styles/components.css:136`, `week-tab-gate/plan-notice-line.tsx`                                     | reuse; no raw colors (§9)                                                                                                             |
| Messages `focus.plan.needsReview`, `notAllocated`, `inactiveHint` (en/uk)                                                                                                                                                                                                                                                                                                                        | `features/i18n/messages/en.json` ~866–876, `uk.json` ~886–896                                                                                                 | new key for the inactive-Goals line in both files                                                                                     |
| Fixtures `planGoal`, `planVersion`, `planHistoryItem`                                                                                                                                                                                                                                                                                                                                            | `apps/web/src/test/fixtures/weekly-plan.ts`                                                                                                                   | gain the two fields                                                                                                                   |
| Specs that encode "Not allocated follows `needsReview`"                                                                                                                                                                                                                                                                                                                                          | `plan-table.spec.tsx` (~180, ~192), `week-tab-gate/index.spec.tsx` (~268–292)                                                                                 | change with R2 (spec-backed, not a loosening)                                                                                         |

## Answered by the repository

| #   | Question                                  | Answer                                                                                                                                     | Source                                                |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| R1  | Does the web compute any reason or cause? | No: badge = `needsReview`, lines = `needsReviewReasons`, highlight = `causesNeedsReview`; no week, timezone or completion logic in the web | story AC-4; BR-019 D44; ADR-014 web; root AGENTS §3.2 |
| R2  | What does "Not allocated" follow?         | The total (`unallocated > 0` / reason `'unallocated'`), never `needsReview`: a 100% plan with an inactive Goal shows no "Not allocated"    | US-06-20-api spec Out of scope and F5; WF-AC-10       |
| R3  | Is the client regenerated?                | Yes, `types.gen.ts` already has both fields; only the hand-written readers change                                                          | `packages/api-client`                                 |
| R4  | Unknown reason value?                     | Refuse the read as unexpected (Load error), like every other field of the strict readers; the enum is closed in OpenAPI                    | `get-weekly-plan.ts` guards; spec Response DTO        |
| R5  | Edit mode?                                | Unchanged: a retained inactive Goal keeps its row warning and does not block Save Changes                                                  | story Notes; README Needs Review                      |
| R6  | Past week, earlier version?               | Nothing extra: the api sends total-only reasons and `causesNeedsReview: false`                                                             | BR-019 D44; spec AC-3                                 |
| R7  | Is a BFF route added?                     | No: the Plan tab reads on the server (`requireWeeklyPlan`); fields reach Server Components only                                            | module map `focus`; ADR-019                           |
| R8  | en copy of the inactive line              | "Some goals are no longer active. Edit the plan to remove them, or restore or reopen them."                                                | README EPIC-06 → Needs Review                         |

## Questions for the human

### Q1 [states] — blocking

- **Question:** What happens to today's line "A goal of this plan is no longer active. It stays in the plan as it was confirmed." (`inactiveHint`)?
- **Why it matters:** `WeeklyPlanView` shows it whenever any row is inactive, derived on the web. AC-3 wants no line for a Goal completed in the week, AC-4 none on a past week and no web-derived reason. README Needs Review names only the reason line. Keeping it gives two near-identical lines.
- **Recommended:** remove it; the `inactive_goals` line replaces it on a current or future plan, and on a past week the row state badges alone remain (BR-019 D44: past weeks by total only).

### Q2 [design] — blocking

- **Question:** With both reasons, does "Not allocated: N%" also stay in the Total row, next to the two lines under the table?
- **Why it matters:** story AC-2 and README Needs Review put each reason on its own line under the table; with only the total below 100 the view stays as today (the figure in the Total row, mockup 08 Needs Review). Two places for one figure, or a view that changes shape when a second reason appears.
- **Recommended:** both reasons → two lines under the table (unallocated first, as `needsReviewReasons` orders them) and the Total row keeps its figure; only the total → as today, no line under the table. Copy of the unallocated line: Q5.

### Q3 [a11y] — blocking

- **Question:** How is a causing row highlighted, and what non-color cue does it carry?
- **Why it matters:** NFR-005 forbids status by color alone. A Goal completed before the week (cause) and one completed during it (not a cause) both show only the Completed badge (AC-3), so the highlight would be the only difference.
- **Recommended:** row `bg-warning-soft` (the plan form's refused rows) plus a `TriangleAlert` icon in the row header with a visually hidden label "Needs review" (en) / "Потребує перегляду" (uk); no new badge.

### Q4 [scope] — blocking

- **Question:** Does the History snapshot of the `current` item get the highlight and reason lines too?
- **Why it matters:** US-06-10-web Q1 already gave History highlights and reasons to this story (Sources), and the backlog maps WF-AC-41 "History's Current item too" here, but `story.md` has no AC for History: confirming adds a missing AC.
- **Recommended:** yes, from the item's own fields through the shared `PlanTable`; the list row keeps only its badge. Earlier items need no rule (the api sends total only).

### Q5 [copy] — non-blocking

- **Question:** The `uk` text of the inactive-Goals line, and the `en`/`uk` text of the unallocated line under the table (Q2)?
- **Why it matters:** README gives only the `en` inactive line; the only unallocated sentence is the form status line ("You can confirm the plan…"), which does not fit a read view; BR-032.
- **Recommended:** inactive `uk`: "Деякі цілі більше не активні. Відредагуйте план, щоб вилучити їх, або відновіть чи знову відкрийте їх." (verbs as `Відновити` / `Відкрити знову` in `uk.json`). Unallocated: "{percent} of your attention is not allocated." / "{percent} уваги не розподілено." (the first sentence of the form line).

## Needs an ADR

None.

## Drift

- Mockup `08-plan-confirmed.html` changed only its notes on 2026-12-17; `weekly-focus.js` (2026-12-15) still sets the badge from `total < 100`, draws no row highlight and no reason line, and shows the old inactive hint for any inactive row. README → Needs Review (BR-019 D44) wins.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` with `weekly-focus.js`: **08 Needs Review** (badge beside the version badge, Not allocated in the Total row), **08 Confirmed · goal later completed** (Completed badge only, no review); the note of each state is current, the drawing predates D44 (Drift). `?lang=uk` for Ukrainian.
- `11-history-comparison.html` state **11 Read-only Snapshot** for Q4.
