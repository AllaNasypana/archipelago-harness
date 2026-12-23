---
artifact_type: context
story: US-07-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T08:40:15Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 7fb603e2697f }
---

# US-07-01-api — Context

## Story in one line

One authorized read, by period (`current` | `previous`), of the week the Dashboard shows: which
week it is, its finalization state, its Tracked Time, and its Original and Current plan versions compared with the
recorded minutes, deviations included. It writes nothing and adds no table.

Not here: the further Goal details and recorded time that US-07-02-api adds (D-07-01), insights
(US-07-03-api), all texts and rounding (web), Review Week (EPIC-08). The rows of `WeekAttention`
already carry the Goal's Project.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Draft

> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |

#### Glossary — Original and Current Plan

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### Glossary — Planned Attention

> | Planned Attention | User-entered integer % (1–100) per Focus Goal | Expected Attention | S6 D6–D7 |

#### Glossary — Actual, Tracked, Focus, Unplanned

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |
> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |
> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |
> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

#### Glossary — Deviation

> | Deviation | Actual % − Planned %, in percentage points (pp) | Relative % change | S7 D8 |

#### Glossary — Finalized Week

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### Glossary — missing data

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |
> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-010 — status and archived

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 — D22, D48

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.
> - **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.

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

#### FR-034

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-035

> - **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.

#### FR-038

> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010 — latency and its data profile

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.
> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### D71

> - **Decision:** D71 — An invalid `period` shows Current Week and the parameter is dropped from the URL, as for other page URLs (D-03-20, D60). Affects FR-038, EPIC-07 §3.

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decision 8

> 8. Show deviations in percentage points: **Actual − Planned**.

#### §2 decisions 13–19

> 13. Tracked Time sums all Contributions in the selected week, including Unplanned Attention (Goals outside the selected plan version).
> 14. Focus Attention = time contributed to Goals in the selected Focus snapshot / total tracked time × 100%.
> 15. Calculate using exact contribution minutes; display Actual percentages and deviations to one decimal place.
> 16. A planned Goal with zero contributed minutes displays **0.0% Actual** if total tracked time is positive.
> 17. No confirmed plan but Contributions exist: display Tracked Time and No Weekly Plan; do not calculate Focus/Unplanned percentages or Planned vs Actual.
> 18. Previous Week without confirmed plan: show No Confirmed Plan and historical Contributions; read-only, no retroactive plan creation.
> 19. Confirmed plan but no Contributions: Tracked Time = 0h; Focus/Unplanned and deviations = No Actual Data; show Planned values.

#### §2 decisions 21–23

> 21. Previous Week displays distinct **Past Week — Not Finalized** and **Past Week — Finalized** statuses.
> 22. Contributions changed before week finalization recalculate Actual and Insights; after finalization historical data are immutable.
> 23. Original/Current toggle changes the planned baseline; raw contribution minutes and Tracked Time do not change.

#### §2 decision 29

> 29. Focus membership is **relative to the selected snapshot**. A Goal removed from Current but present in Original counts as Unplanned under Current and as Focus under Original. Reclassify its Contributions when toggling baselines.

#### §3 — periods, versions, drafts, history

> - **Current Week** and **Previous Week** are the only selectable periods in MVP; weekly boundaries follow EPIC-06's Monday 00:00 to next Monday 00:00 exclusive and the timezone fixed for each week.
> - The selected period is the URL source of truth. Bare `/dashboard` defaults to Current Week; an invalid `period` value shows Current Week and the web drops the parameter from the URL (BRD D71, as D-03-20 and D60).
> - Use only persisted Weekly Plan snapshots, Contributions, and Goal/Project data for the authenticated user's authorized workspace. Do not fabricate values in the product UI.
> - **Original Plan** is first confirmed Weekly Plan version; **Current Plan** is latest confirmed version for that week. Both are immutable snapshots under EPIC-06.
> - An unconfirmed carry-forward Draft is **not** a confirmed plan and must not be used as an analytics baseline.
> - Goal completion/archive changes do not remove a Goal from previously confirmed snapshots. Historical Goal labels/statuses remain viewable subject to authorization.
> - Goal Progress Events and manual progress percentage do not enter attention calculations. Progress changes can trigger a refresh of Goal presentation only.
> - A past week is read-only for Weekly Planning even if not finalized. Contribution changes remain possible only under EPIC-04 rules until Reflection finalization.

#### §4 — formulas

> Let `W` be the selected week, `C(W)` its Contributions, `M(c)` each Contribution's duration in **integer minutes**, and `S` the set of Goal IDs in the selected confirmed Weekly Plan snapshot (Original or Current).
>
> ```text
> trackedMinutes = sum(M(c) for c in C(W))
> focusMinutes = sum(M(c) for c in C(W) if c.goalId in S)
> unplannedMinutes = trackedMinutes - focusMinutes
>
> if confirmedSnapshotExists and trackedMinutes > 0:
>     focusAttentionPct = 100 * focusMinutes / trackedMinutes
>     unplannedAttentionPct = 100 * unplannedMinutes / trackedMinutes
>     actualPct(goal) = 100 * sum(M(c) for c.goalId == goal.id) / trackedMinutes
>     deviationPp(goal) = actualPct(goal) - plannedPct(goal, selectedSnapshot)
> else:
>     focusAttentionPct, unplannedAttentionPct, actualPct, deviationPp = No Actual Data / unavailable
> ```
>
> **Important:** When no confirmed snapshot exists, Focus/Unplanned are **undefined**, even if Contributions exist; do not label all time Unplanned by default. When a confirmed snapshot exists but trackedMinutes = 0, actual percentages are **No Actual Data**, not zero. When trackedMinutes > 0, a Focus Goal with zero minutes has actual = 0.0%.

#### §5 — states

> | State | Tracked Time | Focus / Unplanned | Comparison | CTA / Messaging |
> |---|---|---|---|---|
> | Confirmed plan + Contributions | Sum of all minutes | Computed from selected snapshot | Enabled | Normal Dashboard |
> | No confirmed plan + Contributions, current | Sum of all minutes | Unavailable | Disabled | No Weekly Plan; Create Weekly Plan |
> | No plan + no Contributions, current | 0 min | Unavailable | Disabled | Empty Dashboard; Create Weekly Plan; Add Contribution only with eligible Goal |
> | Confirmed plan + no Contributions | 0 min | No Actual Data | Planned shown; Actual/Δ unavailable | No Actual Data; Missing Activity may appear |
> | No confirmed plan, previous | Historical sum | Unavailable | Disabled | No Confirmed Plan; historical Contributions; no Create Plan |
> | Previous Week, not finalized | Historical sum | Computed if eligible | Read-only | Past Week — Not Finalized; Review Week; actual may update |
> | Previous Week, finalized | Historical sum | Computed if eligible | Read-only | Past Week — Finalized; locked historical data |
> | Previous Week before the first week of use (BRD D61, D69) | Historical sum | Unavailable | Disabled | No finalization status and no Review Week: the week is outside Reflection |

#### AD-AC-02

> - **AD-AC-02:** Current Week is the default period.

#### AD-AC-05

> - **AD-AC-05:** All metrics use real persisted data; no invented Dashboard values.

#### AD-AC-10…13

> - **AD-AC-10:** Tracked Time sums all weekly Contributions, including Unplanned Attention.
> - **AD-AC-11:** Focus Attention uses Goals in the **selected confirmed snapshot**, divided by all weekly tracked minutes.
> - **AD-AC-12:** Unplanned Attention includes Contributions to Goals outside the **selected confirmed snapshot**.
> - **AD-AC-13:** Actual Attention uses exact integer contribution minutes and all-week denominator.

#### AD-AC-15

> - **AD-AC-15:** Deviation is Actual − Planned, measured in percentage points.

#### AD-AC-17

> - **AD-AC-17:** A Focus Goal with zero minutes has 0.0% Actual only if total tracked minutes >0.

#### AD-AC-23…24

> - **AD-AC-23:** Planned values derive from immutable selected Weekly Plan version.
> - **AD-AC-24:** Without a confirmed plan, comparison is unavailable.

#### AD-AC-26

> - **AD-AC-26:** No plan leaves Focus/Unplanned percentages and comparisons unavailable.

#### AD-AC-30…34

> - **AD-AC-30:** Confirmed plan + no Contributions shows Planned but No Actual Data for Actual, Focus/Unplanned, and Δ.
> - **AD-AC-31:** Previous Week without confirmed plan shows historical Contributions and no retrospective Create Plan.
> - **AD-AC-32:** Previous Week differentiates Not Finalized and Finalized statuses.
> - **AD-AC-33:** Permitted pre-finalization edits to historical Contributions recalculate Actual and Insights.
> - **AD-AC-34:** Finalized historical data and resulting analytics remain immutable.

#### AD-AC-43

> - **AD-AC-43:** Switching baseline reclassifies a Goal removed from Current but present in Original as Unplanned under Current and Focus under Original.

#### AD-AC-49…50

> - **AD-AC-49:** No plan means no Focus/Unplanned classification, even if all recorded Goals might otherwise seem unplanned.
> - **AD-AC-50:** Unconfirmed carry-forward Drafts do not count as confirmed analytics plans.

#### AD-AC-53

> - **AD-AC-53:** When the Previous Week is before the first week of use (BRD D61), the Dashboard shows its Tracked Time, no finalization status and no Review Week (BRD D69).

#### §11 — one read model

> - Expose a single authorized Dashboard read model keyed by workspace/user, week start, selected snapshot, and a data version; server determines week boundaries and finalization state.
> - Aggregate minutes in the backend or a well-tested shared service; avoid client-only floating-point accumulation and avoid rounding intermediate ratios.

#### §11 — reuse of the calculation

> - Reuse the attention calculation contract introduced with EPIC-06: `WeekAttention.of` of the `analytics` module (D-06-23, module map; EPIC-06 §8); the Dashboard read model adds summaries and insights on top of it and does not recompute the shares its own way.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

#### Decision — now

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status and validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-014-weeks-module.md

#### Decision — ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module _(noted 2026-12-21: except the `identity` and `workspaces` contracts, which
> its protected reads import, US-04-02-api C1; `docs/architecture/module-map.md`)_. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Decision — timezone per week, first entry

> - Registration writes the first entry, effective from the registration week (REG-05, A2). The
>   registration workflow calls the `weeks` contract in its Unit of Work. The EPIC-04 story that
>   introduces the module backfills one entry per existing Workspace from `users.time_zone`.

#### Decision — timezone of a week

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Decision — contract, status of weeks

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker           |

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Amendment — current week

> - **The current week and "today" (BRD D47, D48; D-04-14).** The current week is the latest week
>   that has started: the local Monday of the current instant in the timezone of the entry that
>   owns it. "Today" is the date in that timezone, so the date does not go back at the switch. This
>   is what "the week that contains it" means under Timezone per week.

#### Amendment — a week before the first entry

> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.

### docs/stories/epic-03/decisions.md

#### D-03-20

> - **Status:** DECIDED
> - **Decision:** The Goals list read answers an invalid filter value (unknown archive view or
>   `status`, a `priority` outside the allowed set, a non-UUID `projectId`) with
>   `400 validation_failed` and `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 does for
>   Projects. The web normalizes the page URL, always sends a known value and shows the default for
>   an unknown one (epic §3.1, GOAL-AC-18 "handled gracefully" stays on the page).
> - **Source:** owner, 2026-12-03 (US-03-04-api CLARIFICATION Q1: "400 validation_failed
>   (Recommended)"); D-02-15, epic §3.1, GOAL-AC-18
> - **Affects:** US-03-04-api, US-03-05-web, US-03-10-web

### docs/stories/epic-04/decisions.md

#### D-04-17

> - **Status:** DECIDED
> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a
>   date before the registration or backfilled first week), the week takes the timezone of the
>   Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace
>   with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as
>   `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).
> - **Source:** owner, 2026-12-08, CLARIFICATION of US-04-01-api (Q1); BR-018 (D22); ADR-014 →
>   Timezone per week; CON-AC-13
> - **Affects:** US-04-01-api, US-04-02-api, US-04-04-api, US-04-05-api, EPIC-09
> - **Hands off to:** EPIC-09 (its timezone change keeps this rule: a week before the first
>   timezone entry takes the earliest entry's timezone)

### docs/stories/epic-06/decisions.md

#### D-06-23

> - **Status:** DECIDED
> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.
> - **Source:** owner, 2026-12-16 ("New analytics module (Recommended)"), clarification of
>   US-06-11-api Q1
> - **Affects:** US-06-11-api, US-06-11-web, EPIC-07, EPIC-08

### docs/stories/epic-07/decisions.md

#### D-07-01 — items 1, 2

>   1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>      steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>      details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>      `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>      the web's.
>   2. US-07-01-api and US-07-02-api are `risk: high` by the rule "spans more than one backend
>      module": the first adds a read to `weeks`, the second widens what the `goals` and
>      `contributions` contracts answer, and every other story and EPIC-08 rest on the first, as on
>      US-06-11-api. US-07-03-api stays inside `analytics` and is `normal`. The owner may lower the
>      second: it is a read and changes no rule of those modules.

#### D-07-02

> - **Status:** DECIDED
> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
>   Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
>   EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
>   and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
>   really finalized week.
> - **Source:** EPIC-07 §11 "Delivery order with EPIC-08"; EPIC-08 §12; D-06-02 precedent;
>   backlog-sync, 2026-12-23; to be confirmed at HUMAN_BACKLOG_APPROVAL
> - **Affects:** US-07-01-api, US-07-07-web, US-07-01-ops
> - **Hands off to:** EPIC-08 (AD-AC-09 and AD-14: Review Week with the week's context, not offered
>   before the first week of use; state 10, AD-AC-32 and AD-AC-34 on a really finalized week)

## Existing code

Paths are under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `WeekAttention.of({ caller, weekStart }, tx)` → `WeekAttentionRead` | `src/modules/analytics/application/week-attention.ts`, exported by `contracts/` | Build on it. Gives `weekStart`, `timeZone`, `trackedMinutes`, `goals` (minutes per Goal, plan or not) and `original` / `current` (`version`, Focus and Unplanned minutes and shares, `goals` with `plannedAttention` and `actual`, `unplannedGoals`). It has no Sunday, kind, finalized state or deviation |
| `weekAttentionOf` | `src/modules/analytics/domain/week-attention.ts` | The only formula (BR-024): unrounded `100 * minutes / tracked`, `null` at 0 tracked. Do not copy it |
| `GetWeekAttention`, `AnalyticsController` | `src/modules/analytics/application/`, `presentation/` | Model for the use case (one `UnitOfWork.run`, `CallerWorkspace.of`) and the route (`SessionGuard`, `no-store`, OpenAPI decorators) |
| `GET /analytics/weeks/{week}/attention` | same controller | Read by the Weekly Focus Comparison tab in `apps/web`: its response must not change |
| Response DTOs of that route | `src/modules/analytics/presentation/week-attention.response.dto.ts` | Reuse where the shape is the same |
| `WeekCalendar`: `currentWeek`, `positionOf`, `weekAfter` (a negative count works), `weekEndOf` | `src/modules/weeks/application/week-calendar.ts` | The week of the period. `positionOf` answers `kind` as `current`, `past` or `future` |
| `TimeZoneHistoryRepository.listOf`, `timeZoneOfWeek` (finds the earliest entry internally) | `src/modules/weeks/application/`, `domain/week.ts` | Data of the new read "first week of use"; nothing publishes it yet |
| `WeekStatus.finalizedOf({ workspaceId, dates }, tx)` | `src/modules/weeks/application/week-status.ts` | Unlocked finalized read. `GetWeekPlanningState` (`focus`) shows its use with `positionOf` |
| `AnalyticsModule` | `src/modules/analytics/analytics.module.ts` | Already imports `WeeksModule`, which exports `WeekStatus` and `WeekCalendar` |
| `ListGoalsQueryDto.view` | `src/modules/goals/presentation/list-goals.query.dto.ts` | Model of an enum query parameter: `@IsOptional() @IsIn(…)`, code `is_in` |
| `compileAnalyticsTestModule` | `test/support/analytics-test-module.ts` | Wires the module by hand for int tests: a new use case is added here |
| `weekCaller(app, entries)` | `test/support/week-e2e.ts` | Signed-in user with chosen timezone entries |
| `insertWeek(workspaceId, monday, true)` | `test/support/week-fixtures.ts` | Seeds a finalized week. `finalizeWeek` only updates a row that exists |
| `weekReadSetup`, `RecordingHistory` | `test/support/week-use-case-fakes.ts` | Unit tests of `weeks` reads; records each history read |
| `analytics-week-attention.e2e-spec.ts`, `openapi.e2e-spec.ts` | `test/` | Model for the e2e file; the OpenAPI drift check (`openapi:generate`, pattern 07) |

Facts that are easy to miss:

- `finalizedOf` calls a week without a row open, also one before the first week of use. AC-4 needs
  its own check against the first week.
- `currentWeek`, `positionOf` and `WeekAttention.of` (through `weekOf`) each read the timezone
  history, and the first two each read the `Clock`. A chain of them repeats a read
  (`apps/api/AGENTS.md` → Queries), and two `Clock` reads can disagree at Monday 00:00.
- `createUserWithWorkspace()` and the default of `weekCaller` start the history on 2000-01-03, so
  their previous week is never before the first week. AC-4 needs a later first entry.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | How is "absent, never 0" expressed? | `null`: `original` / `current` without a plan, every share without tracked minutes. Focus and Unplanned minutes stay 0 there | `WeekAttentionRead`, BR-025 |
| R2 | Who computes the deviation, and is it rounded? | The api, unrounded; the web rounds and writes the text | D-07-01, BR-026, BR-027 |
| R3 | Has a Goal outside the version a deviation? | No, only minutes and share | BR-025 |
| R4 | What is the "state" of a Goal? | Live, not of the week: `completed`, `archived` and its Project with `archived`, already in each row | `GoalReferences.summariesOf`, BR-010 |
| R5 | One confirmed version: are both returned? | Yes, with equal content; the web compares the numbers | `PlanBaselines.of`, US-06-11-api |
| R6 | Can a carry-forward draft leak in? | No, a draft is never stored | Glossary Draft, AD-AC-50 |
| R7 | What marks the first week of use? | The earliest timezone entry: both registration use cases write it with `startHistory` for the registration instant, the backfill used `users.created_at` | A2, ADR-014, `src/workflows/registration/`, migration of `workspace_time_zones` |
| R8 | Does the new `weeks` read need an ADR? | No: it reads data `weeks` owns. `dayBounds`, `positionOf`, `weekAfter` and `weekEndOf` joined the contract the same way | ADR-014 → Ownership, module map |
| R9 | Why does the api refuse a bad `period` when D71 shows Current Week? | Two layers: the api answers `400`, the web drops the value from the URL and never sends it | D-03-20, D71 |
| R10 | `403` or `404`? | Neither: no ID is sent, the Workspace comes from the principal | ADR-011, pattern 08 |
| R11 | Index or migration? | None expected: the same week-range query on `contributions` is delivered | `ContributionMinutes.byGoal` |

## Questions for the human

None is blocking.

### Q1 [response] — how the answer states the finalization of the week

- **Question:** AC-1 and AC-4 need four cases: the current week (no status), and a previous week that
  is not finalized, finalized, or outside Reflection. One field for all of them, or separate flags?
- **Why it matters:** the shape of the contract that US-07-07-web and EPIC-08 read; two flags allow
  a combination that cannot occur (finalized and outside Reflection).
- **Recommended:** one nullable field with the values not finalized, finalized and outside
  Reflection, `null` for the current week. The names are chosen in the spec.

### Q2 [validation] — a request without `period`

- **Question:** Is a missing `period` the current week, or `400 validation_failed`? AC-1 refuses
  "another period value" and does not mention a missing one.
- **Why it matters:** one test and the OpenAPI parameter (optional with a default, or required).
- **Recommended:** the current week. FR-034 and AD-AC-02 make it the default, and the lists treat a
  missing `view` or `status` the same way.

### Q3 [scope] — minutes per Goal in a week without a confirmed plan

- **Question:** Without a plan, does the answer hold Tracked Time only, or also the minutes of each
  Goal? Decision 18 and AD-AC-31 say "historical Contributions"; the §5 table gives that state a
  "Historical sum", AC-3 asks for Tracked Time, and the design README (EPIC-07) renders no Focus
  Goals section without a plan. Mockups 05 and 09 were not opened here.
- **Why it matters:** `WeekAttentionRead.goals` already has these rows; publishing them adds a field
  that the web would have to show or ignore.
- **Recommended:** Tracked Time only, as AC-3 says. The Weekly Focus read keeps its Goal rows.

## Needs an ADR

None.

## Drift

None.
