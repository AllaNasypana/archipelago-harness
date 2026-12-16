---
artifact_type: context
story: US-06-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:17:28Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 10aecf9dfaf3 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: 49a3a34857ae }
---

# US-06-11-api — Context

## Story in one line

The one attention calculation of the product: for a week of the caller's Workspace, the tracked
minutes and each Goal's minutes from all its Contributions (any Goal state), and — against the
Original and the Current confirmed version — Focus and Unplanned minutes and shares from exact
integer minutes, undefined without a plan or with 0 tracked minutes (BR-024…026, WF-AC-36…40). It
is published as one application contract that the Weekly Focus Comparison read uses and EPIC-07
and EPIC-08 reuse (epic §8 "One owner"); it writes nothing. Its owning module is not decided yet
(Q1).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — attention terms

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |
> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |
> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |
> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

#### Glossary — Plan Version, Original Plan, Current Plan

> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### Glossary — missing-data states

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |
> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-012 (integer minutes)

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013 (week membership)

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-020 (cont., D40)

> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip.

#### FR-033

> - **Acceptance criteria:**
>   - Given a confirmed plan and logged time, then Original vs Actual and Current vs Actual are shown, with Unplanned Attention as a separate row.
>   - Given no Contributions in the week, then "No Actual Data" is shown instead of 0%.
> - **Related rules:** BR-024, BR-025 · **Source:** S6 WF-08, WF-AC-36–40

#### FR-035 (EPIC-07 reuse)

> - **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.

#### FR-041 (EPIC-08 reuse)

> - Given a pending week, then attention uses the same formulas as the Dashboard with an Original/Current toggle.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.2 decisions 26, 27

> 26. Actual Attention for a Goal is its Contribution duration divided by all Contribution duration in the selected week, multiplied by 100.
> 27. Contributions outside the selected Weekly Focus appear as **Unplanned Attention** and remain included in the denominator.

#### §2.3 decision 29

> 29. If the week has zero Contributions, display **No Activity / No Actual Data**, not a misleading 0% for each Goal.

#### §3 Concepts — Actual, Unplanned

> | Actual Attention | Contribution-duration share across all recorded work for the selected week. |
> | Unplanned Attention | Actual share of Contributions attributed to Goals outside the selected plan version. |

#### §4.5 Actual and Unplanned

> - For Goal G, `actualPct(G, W) = 100 * minutes(G, W) / totalMinutes(W)` when `totalMinutes(W) > 0`.
> - For comparison against plan version V, `unplannedPct(V, W) = 100 * minutes(for Goals not in V, W) / totalMinutes(W)`.
> - Include all Contributions in the denominator, even if the Goal is outside the Focus. The `Unplanned Attention` grouping is relative to the version being compared (Original or Current), so its membership may differ across comparisons.
> - If `totalMinutes(W) = 0`, show `No Activity / No Actual Data`; percentages are undefined and should not be shown as 0%.
> - Contributions may be created/edited/deleted only under EPIC-04 rules; permitted changes recompute Actual without creating plan versions. Progress Events (EPIC-05) do not affect Actual.
> - Percentage display rounding must preserve underlying precision; the displayed sum may require a documented rounding strategy. Never mutate raw Contribution durations to force a visual 100%.

#### WF-08

> ### WF-08 — Compare Planned and Actual
>
> 1. Open Comparison for a week with Contributions.
> 2. Show Original vs Actual and Current vs Actual.
> 3. Include Unplanned Attention for work outside the compared version.
> 4. If no Contributions exist, show No Actual Data instead of 0%.

#### WF-AC-01

> - **WF-AC-01:** Weekly periods begin Monday 00:00 in the fixed weekly timezone.

#### WF-AC-36…40

> - **WF-AC-36:** Actual Attention uses all Contributions for the selected week; zero total duration displays No Actual Data.
> - **WF-AC-37:** Actual Attention per Goal equals its Contribution duration divided by all weekly Contribution duration.
> - **WF-AC-38:** Contributions outside the compared Weekly Focus version appear as Unplanned Attention.
> - **WF-AC-39:** Actual changes do not create Weekly Plan versions.
> - **WF-AC-40:** Original vs Actual and Current vs Actual comparisons are available.

#### §8 EPIC-04

> ### EPIC-04 — Contributions
>
> - Contribution durations and their week assignment determine Actual Attention.
> - Respect historical timezone and finalized-week editing restrictions.
> - Recalculate Actual when a permitted Contribution is created/edited/deleted; do not mutate Weekly Plan versions.

#### §8 EPIC-07

> ### EPIC-07 — Alignment Dashboard
>
> - Expose Original and Current plan snapshots plus calculated Actual Attention for current/previous-week comparison.
> - Do not invent data for weeks without confirmed plans or without Contributions.

#### §8 One owner; Week contract

> - **One owner of the attention calculation.** Actual, Focus and Unplanned Attention (§4.5) are shown on Weekly Focus, the Dashboard (EPIC-07 §4) and Reflection (EPIC-08 §5.1, "do not implement a competing formula"). This epic is delivered first, so its api story puts the calculation behind one application contract that EPIC-07 and EPIC-08 reuse; the owning module (the `analytics` module is the candidate) is named in that story's specification.
> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §9 rows — no Contributions, outside work

> | No weekly Contributions | No Activity / No Actual Data, not 0%. |
> | Work outside selected plan | Unplanned Attention; included in denominator. |

#### §9 row — Contribution edited

> | Contribution edited in open week | Recompute Actual; no plan version. |

#### §11 DoD 5, 6

> 5. Actual Attention correctly integrates EPIC-04 Contributions; recommendations use approved priority weighting without altering stored plans.
> 6. Current/previous week comparison data is available to EPIC-07, and finalized/past-week rules integrate with EPIC-08.

#### §12 rounding (resolved)

> - ~~Percentage rounding/display precision for Actual Attention and how to show small values while preserving accurate totals~~ — **resolved 2026-12-15 (owner):** BRD BR-026 applies here as on the Dashboard and in Reflection — exact minutes, one decimal, no row adjusted to reach 100.0%, a tooltip for rounding differences; a share that is not zero and rounds to 0.0% reads "<0.1%".

### docs/epics/EPIC-04_Contributions_Management.md

#### §7 EPIC-06

> ### EPIC-06 — Weekly Focus Planning
>
> - Contributions feed Actual Attention calculations.
> - Changing Contributions in open weeks updates current aggregates, not stored Original Plan or plan versions.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### Decisions 13–19

> 13. Tracked Time sums all Contributions in the selected week, including Unplanned Attention (Goals outside the selected plan version).
> 14. Focus Attention = time contributed to Goals in the selected Focus snapshot / total tracked time × 100%.
> 15. Calculate using exact contribution minutes; display Actual percentages and deviations to one decimal place.
> 16. A planned Goal with zero contributed minutes displays **0.0% Actual** if total tracked time is positive.
> 17. No confirmed plan but Contributions exist: display Tracked Time and No Weekly Plan; do not calculate Focus/Unplanned percentages or Planned vs Actual.
> 18. Previous Week without confirmed plan: show No Confirmed Plan and historical Contributions; read-only, no retroactive plan creation.
> 19. Confirmed plan but no Contributions: Tracked Time = 0h; Focus/Unplanned and deviations = No Actual Data; show Planned values.

#### §4 definitions

> Let `W` be the selected week, `C(W)` its Contributions, `M(c)` each Contribution's duration in **integer minutes**, and `S` the set of Goal IDs in the selected confirmed Weekly Plan snapshot (Original or Current).

#### §4 calculation

> trackedMinutes = sum(M(c) for c in C(W))
> focusMinutes = sum(M(c) for c in C(W) if c.goalId in S)
> unplannedMinutes = trackedMinutes - focusMinutes
>
> if confirmedSnapshotExists and trackedMinutes > 0:
> focusAttentionPct = 100 * focusMinutes / trackedMinutes
> unplannedAttentionPct = 100 * unplannedMinutes / trackedMinutes
> actualPct(goal) = 100 * sum(M(c) for c.goalId == goal.id) / trackedMinutes
> deviationPp(goal) = actualPct(goal) - plannedPct(goal, selectedSnapshot)
> else:
> focusAttentionPct, unplannedAttentionPct, actualPct, deviationPp = No Actual Data / unavailable

#### §4 no confirmed snapshot

> **Important:** When no confirmed snapshot exists, Focus/Unplanned are **undefined**, even if Contributions exist; do not label all time Unplanned by default. When a confirmed snapshot exists but trackedMinutes = 0, actual percentages are **No Actual Data**, not zero. When trackedMinutes > 0, a Focus Goal with zero minutes has actual = 0.0%.

#### §4 snapshot-relative example

> **Snapshot-relative example:** Original contains Goal A and Goal B; Current contains Goal A only. Goal B's contributed minutes remain in Tracked Time. Under Original they contribute to Focus; under Current they contribute to Unplanned. Thus toggling snapshots may change **Focus Attention**, **Unplanned Attention**, and corresponding insights, but never the raw recorded time.

#### §4 rounding

> **Rounding:** Focus and Unplanned summaries are computed directly from precise minute totals; they are complementary before rounding. Independently rounded Goal rows may not sum to the displayed total. Explain with a tooltip: “Percentages are rounded for display; totals are calculated from exact tracked minutes.” Do not distort a Goal's percentage to force the displayed rows to sum to 100.0%.

#### §11 reuse of the EPIC-06 calculation

> - Reuse the attention calculation contract introduced with EPIC-06 (EPIC-06 §8); the Dashboard read model adds summaries and insights on top of it and does not recompute the shares its own way.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §5.1 no competing formula

> Reuse EPIC-07 calculations and presentation rules; do not implement a competing formula.

#### §5.1 definitions

> - **Tracked Time:** sum of all Contribution durations within the selected week, including Contributions to Goals outside the selected plan.
> - **Actual Attention for a Goal:** that Goal's Contribution minutes divided by all tracked Contribution minutes in the week, times 100.
> - **Focus Attention:** sum of Contribution minutes attributed to Goals in the **selected Original/Current plan baseline**, divided by total tracked minutes, times 100.
> - **Unplanned Attention:** sum of Contribution minutes attributed to Goals **outside the selected plan baseline**, divided by total tracked minutes, times 100.

#### §5.1 no plan, zero minutes

> - With **no confirmed plan**, show Tracked Time if present, but Focus/Unplanned Attention and Planned vs Actual comparison are unavailable (`—`). **Do not label all tracked time as 100% Unplanned.**
> - A Goal with zero Contributions shows 0% Actual **only if total weekly tracked time is greater than zero**.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 4

> 4. The attention calculation (US-06-11-api) reads four modules' contracts and is the one
>    contract EPIC-07 and EPIC-08 reuse (epic §8): `risk: high`; the owner may lower it.

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read. Refines D-06-12:
>   US-06-03-api changes the confirm's response and its e2e accordingly.

#### D-06-16

> - **Decision:** A save whose only change is the order of the Focus Goals (BR-020 D41) carries the
>   `version` it read and is refused `409 stale_write` unless it equals the plan's Current version;
>   it rewrites positions only and leaves `version` unchanged, so `version` keeps naming the latest
>   stored version (ADR-012 One name). No second concurrency field; no ADR-012 amendment.

#### D-06-20

> - **Decision:** Version History is `GET /focus/plans/{week}/versions` (`listWeeklyPlanVersions`),
>   answering `200` for any valid Monday with `{ weekStart, timeZone, version, items }`, not paged:
>   `version` is the Current number (`0` without a plan, `items` empty). Each item, newest first, is
>   a whole snapshot: `number`, `confirmedAt`, `original`, `current`, `goals` (the plan read's Goal
>   row), `totalPlannedAttention`, `unallocated`, `needsReview`. No per-version read. A Goal a later
>   version dropped is listed after the plan's current Goals (settles the D-06-11 hand-off).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — lists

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
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Decision — contract, week of a local date

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/design/README.md

#### EPIC-06 — Comparison

> - **Comparison.** One table at a time; the compared version is chosen with pills (Current by
>   default, Original), page state. Unplanned Attention is always a row and lists the outside
>   Goals with their share and time. Below `sm` Planned is a line under the Goal.

#### EPIC-06 — Actual percentages

> - **Actual percentages** follow BRD BR-026, as on the Dashboard and in Reflection: from exact
>   minutes, one decimal, no row adjusted to reach 100.0%; an info button beside the Total opens
>   the shared Tooltip with the rounding explanation. Planned stays a whole percent. A share that
>   is not zero and rounds to 0.0% reads "<0.1%". (The whole-percent rounding first chosen at the
>   review was withdrawn the same day because it contradicted BR-026.)

## Existing code

| What                                                                                                                                                                                                             | Where                                                                               | Use                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `analytics/` skeleton (`contracts/`, `application/`, `domain/`, `infrastructure/`, `presentation/`, each only `.gitkeep`); no `AnalyticsModule`, not in `app.module.ts`                                          | `apps/api/src/modules/analytics/`                                                   | the candidate home (Q1)                                                                                                    |
| `contributions/contracts/` and `focus/contracts/` hold only `.gitkeep`: neither module publishes a contract yet                                                                                                  | `modules/contributions/`, `modules/focus/`                                          | the story publishes the reads it needs from each (module map → Expected)                                                   |
| `ContributionRepository.total({ workspaceId, from, to, goalIds, excludeId })` → `{ totalMinutes, count }`, Workspace-scoped, date `from`/`to`; `GetContributionTotal` (FR-023)                                   | `contributions/application/contribution-repository.ts`, `get-contribution-total.ts` | pattern for a per-Goal sum over a date range; Contribution `date` is a `date` column, `duration_minutes` an `Int` (BR-012) |
| `WeeklyPlanRepository.findCurrent`, `findVersions` (one `$queryRaw`, versions with Goals in position order, `version`), `StoredPlanVersion`, `StoredPlanHistory`                                                 | `focus/application/weekly-plan-repository.ts`                                       | the Original (number 1) and Current (number = `version`) Goal sets and allocations; reuse, do not duplicate                |
| `WeeklyPlanAssembler`, `planTotalsOf`                                                                                                                                                                            | `focus/application/weekly-plan-assembler.ts`, `focus/domain/weekly-plan.ts`         | how a version becomes a Goal row with live state                                                                           |
| `GoalReferences.summariesOf(caller, ids, tx)` (name, archived, Completed, Project; `500` on a missing ID)                                                                                                        | `goals/contracts`                                                                   | live names and state of outside Goals                                                                                      |
| `WeekCalendar.weekOf` (Monday + zone of a local date, no week row), `positionOf`, `weekAfter(week, n)`, `isMonday`                                                                                               | `weeks/contracts`                                                                   | the week's dates Monday…Sunday and zone; no timezone arithmetic outside `weeks` (ADR-017)                                  |
| `WeeklyPlanParamsDto` + `monday.validator.ts`; `SESSION_CODES`, `NO_STORE` header usage                                                                                                                          | `focus/presentation/`                                                               | `{week}` validation and the read's OpenAPI shape, as `GET /focus/plans/{week}` and `/versions`                             |
| `CallerWorkspace.of`, `UnitOfWork.run`, `SessionGuard`, `@CurrentPrincipal()`                                                                                                                                    | `workspaces/contracts`, `common/`, `identity/contracts`                             | Workspace scope (ADR-011, pattern 08); one transaction per read (pattern 01)                                               |
| `insertProject`/`insertGoal`/`seedGoals`, `createUserWithWorkspace`, `FakeClock`, `finalizeWeek`, `planRowsOf`, `weekRowsOf`; plan versions 2…N through `SavePlanChanges` / `PUT` (spec of US-06-10-api → Tests) | test helpers                                                                        | fixtures; Contributions inserted through the repository or `POST /contributions`                                           |

Dependency spec US-06-10-api (read whole by later stages): consumes `findVersions` and the Goal row
shape `WeeklyPlanGoalResponseDto`; `GET /focus/plans/{week}`, `/versions` and `/carry-forward`
are the precedents for a week-keyed read (`200` for any valid Monday, `400` otherwise, `401`,
`no-store`, no `403`/`404`).

## Answered by the repository

| #   | Question                                | Answer                                                                                                                                                                  | Source                                      |
| --- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| R1  | Which Contributions count?              | All of the week, whatever the state of their Goal or Project; Progress never                                                                                            | BR-024, WF-AC-36, story AC-1, EPIC-08 §5.1  |
| R2  | How is a Contribution placed in a week? | By its local `date`: Monday…Sunday of the week (`weekOf`, `weekAfter(week, 1)` exclusive); the date already carries the week's fixed timezone, so no instant arithmetic | BR-013, BR-018, ADR-014 contract, ADR-017   |
| R3  | Rounding in the api?                    | None: exact integer minutes; display rounding, one decimal and "<0.1%" are the web's (US-06-11-web); no value adjusted to reach 100                                     | BR-026, epic §12, story Notes               |
| R4  | Focus and Unplanned membership          | Relative to the compared version: a Goal in the Original only is Focus for the Original, Unplanned for the Current; tracked minutes equal for both                      | BR-024, EPIC-07 §4 example, story AC-2      |
| R5  | Unplanned = 100 − Focus?                | Yes; in minutes, unplanned = tracked − focus, so both shares come from exact minutes and are complementary                                                              | BR-024, EPIC-07 §4 calculation, §4 rounding |
| R6  | Tracked 0                               | No share at all (No Actual Data), never 0%                                                                                                                              | BR-025, WF-AC-36, decision 29               |
| R7  | No confirmed plan                       | Focus and Unplanned not given, never "100% Unplanned"                                                                                                                   | BR-025, EPIC-07 §4 Important                |
| R8  | A planned Goal with 0 minutes           | Listed with 0 minutes; 0.0% only when tracked > 0                                                                                                                       | BR-025, EPIC-07 decision 16                 |
| R9  | Contribution added, edited or deleted   | Read on every request, nothing cached or stored; no plan version written                                                                                                | WF-AC-39, §8 EPIC-04, EPIC-04 §7            |
| R10 | Workspace                               | Resolved from the principal; every read filtered by `workspace_id`; no Workspace ID from the client                                                                     | NFR-002, ADR-011                            |
| R11 | Which version is Original / Current     | Number 1 / the plan's `version` (order-only saves do not raise it)                                                                                                      | D-06-11, D-06-16, US-06-10-api spec         |
| R12 | Planning range, finalized state         | Not checked: a read; past, current and future weeks are readable                                                                                                        | BR-020 D40, D-06-13 precedent               |
| R13 | Concurrency                             | One `UnitOfWork.run`, no lock, nothing written; NFR-003 and ADR-016 do not apply                                                                                        | pattern 01                                  |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Which module owns the calculation and its contract? (a) a new module `analytics`,
  approved by the owner at this clarification and recorded as an EPIC-06 decision; (b) an ADR
  first, the story waits for it; (c) inside `focus`.
- **Why it matters:** the epic (§8 "One owner") leaves the name to this story's specification;
  root `AGENTS.md` §3.12 and the module map ask for an ADR for a new module, and the backlog
  ("Needs an ADR (or the owner's approval of the module)") asked to settle it before the story
  started; nothing in `decisions.md` settles it. It fixes the module's folder, its `contracts/`,
  the dependency direction and the module map row promoted at HUMAN_ACCEPTANCE. In `focus` (c),
  `focus` would depend on `contributions`, and EPIC-08 `reflections` would depend on `focus` for a
  formula that is not about planning.
- **Recommended:** (a). The module map already lists `analytics` as the candidate ("Named in the
  EPIC-06 api story") with its expected reads (`contributions`, `focus`, `goals`, `weeks`);
  ADR-014 Ownership already names `analytics` among the modules that depend on `weeks`; the
  `analytics/` skeleton exists. The owner settled D-06-08 the same way ("No ADR is needed"), and
  EPIC-07 adds its Dashboard read models to the same module. Dependencies: `analytics` →
  `contributions`, `focus`, `goals`, `weeks`, `workspaces` contracts; none of them imports
  `analytics`.

### Q2 [rules] — non-blocking

- **Question:** Without a confirmed plan, are tracked minutes and each Goal's minutes still given?
- **Why it matters:** BR-024 gives Actual(G) only "With a confirmed version V and trackedMinutes >
  0" and EPIC-07 §4 makes `actualPct` unavailable without a snapshot; EPIC-07 decision 17 and
  EPIC-08 §5.1 still show Tracked Time without a plan. It shapes the response for a week with No
  Confirmed Plan and the tests of AC-1 and AC-3.
- **Recommended:** tracked minutes and each Goal's minutes always; Actual shares, Focus and
  Unplanned only with a confirmed version and tracked > 0 (BR-024, BR-025). The Comparison tab
  shows an empty block without a plan (US-06-11-web AC-4); the Dashboard and Reflection need
  Tracked Time.

### Q3 [response] — blocking

- **Question:** What does the HTTP read return, and where is it routed?
- **Why it matters:** the web (US-06-11-web) shows one version at a time with pills as page state,
  Planned beside Actual, and outside Goals with share, time and a link; EPIC-07 adds Deviation
  (BR-027) on top of the contract. The route sits in the owning module's `presentation/`, so a
  `focus` controller calling `analytics` would make a cycle with `analytics` → `focus`.
- **Recommended:**
  - one read for both versions: `GET /analytics/weeks/{week}/attention` (route in `analytics`,
    Q1 a), `200` for any valid Monday, `400` otherwise, `401`, `Cache-Control: no-store`, no
    `403`/`404` (D-06-13, D-06-20 precedent);
  - body: `weekStart`, `timeZone`, `trackedMinutes`, `goals` (every Goal with minutes > 0:
    `goalId`, live name and state, `minutes` only), and `original` / `current` — `null` without
    a plan, else `version`, `focusMinutes`, `unplannedMinutes`, `focus`, `unplanned`, `goals` (the
    version's Goals in plan order with `plannedAttention`, `minutes`, `actual`) and
    `unplannedGoals` (outside Goals with `minutes`, `actual`);
  - shares as unrounded numbers `100 · minutes / tracked` (`null` when tracked is 0), minutes as
    integers, so the web only rounds for display (BR-026) and never computes a share;
  - `current` equals `original` in content when the plan has one version; both present.

### Q4 [response] — non-blocking

- **Question:** In which order are the outside Goals of Unplanned Attention listed?
- **Why it matters:** no source sets it; the mockup lists them under the row; a stable order makes
  the tests deterministic.
- **Recommended:** minutes descending, then `goalId`; no name ordering, which would bring in
  ADR-018.

### Q5 [nfr] — non-blocking

- **Question:** May EPIC-07 and EPIC-08 call the contract for one week at a time, or must it take
  several weeks at once?
- **Why it matters:** the Dashboard compares the current and previous week (DoD 6).
- **Recommended:** one week per call; the Dashboard calls it twice in its own transaction. No
  batch until a story needs it.

## Needs an ADR

Only if the owner answers Q1 with (b): a new module (`analytics`) and its ownership under root
`AGENTS.md` §3.12; the story then waits for it. With (a) the owner's approval is the decision, as
the backlog allows, and the module map row is added at HUMAN_ACCEPTANCE.

## Drift

- `EPIC-06 §4.5` "all **eligible** Contributions" vs BRD BR-024 "all Contributions" (and
  WF-AC-36, story AC-1 "whatever its state"): the BRD wins; every Contribution of the week counts.
  The losing §4.5 bullet is not quoted.
