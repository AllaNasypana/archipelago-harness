---
artifact_type: context
story: US-08-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T20:18:55Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: f256d3972ea4 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: f256d3972ea4 }
---

# US-08-02-api — Context

## Story in one line

One authorized read of a single past week from the first week of use: its dates, timezone,
reflection status, Tracked Time and, against the Original and the Current Plan, the attention that
`analytics` already calculates, with deviations. `reflections` adds the check of the week and the
status; it writes nothing, adds no table and computes no share.

Not here: Goals' progress (US-08-03-api), time by day (US-08-04-api), answers (US-08-06-api),
finalizing and what a confirmation carries (US-08-08-api, US-08-09-api), kept names of a finalized
week (US-08-10-api), the page, its texts and rounding (US-08-02-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

> | Focus Goal | Goal included in a confirmed plan version (at least 1 per version; at most 100, BR-019) | Goal in general | S6 |

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |

> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |

> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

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

#### FR-040, invalid week

> - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).

#### FR-041, attention

> - Given a pending week, then attention uses the same formulas as the Dashboard with an Original/Current toggle.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.

#### BRD D60, D61

> - **Decision:** D60 — An invalid `/reflection?week=` value: the api answers 400 `validation_failed` as the lists do (D-03-20, D-04-25); the web normalizes the URL, drops the parameter and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday. Affects FR-040, EPIC-08.

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D01, D03, D04, D05, D11, D12, D25, D26

> | D01 | Reflection and finalization are available only after the calendar week has ended; the current week cannot be finalized. |

> | D03 | All past weeks, starting with the user's first week of app use (the calendar week containing account creation, in the registration timezone — A2), are available in the MVP. |

> | D04 | Unfinalized past weeks are marked **Pending Reflection**; they do not block work in later weeks. |

> | D05 | Reflection supports **Original vs Actual** and **Current vs Actual**, with a comparison toggle. |

> | D11 | A week without a confirmed Weekly Plan can still be finalized; show **No Confirmed Plan**. |

> | D12 | A week without Contributions can still be finalized; show **No Actual Data**. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

> | D26 | Contributions added late to a past, unfinalized week update Actual Attention and the final review. |

#### §4 Week identity and lifecycle

> - A profile timezone change affects future weeks only; historical week boundaries remain unchanged.

> - A past week is **Pending Reflection** until explicitly finalized, then **Finalized**. The current week is not eligible for finalization.

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - **Invalid `week` value** (BRD D60): the current week, a future week, a week before the first week of use, a date that is not a Monday, or anything unparsable. The api answers `400 validation_failed`, as the lists do (D-03-20, D-04-25); the web normalizes the URL — drops the parameter — and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday.

> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### §5.1 Attention alignment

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

#### WR-AC-07…10, 17, 18, 47, 48

> | WR-AC-07 | Historical week boundaries use the timezone fixed for that week. |

> | WR-AC-08 | Reflection offers Original vs Actual and Current vs Actual comparison. |

> | WR-AC-09 | Actual Attention is derived from weekly Contributions, using EPIC-07 formulas. |

> | WR-AC-10 | Focus/Unplanned classification follows the selected plan baseline. |

> | WR-AC-17 | Late Contributions to an unfinalized past week update Actual Attention. |

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

> | WR-AC-47 | A `week` value that is the current week, a future week, a week before the first week of use, not a Monday, or unparsable is answered by the api with `400 validation_failed`; the web drops the parameter from the URL and shows the overview. A non-Monday date is not rounded to its Monday (BRD D60). |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

#### §11 Invariants with EPIC-04, 06, 07

> - Late additions to an unfinalized week recalculate Reflection Actual Attention.

> - Goals present in historical plans remain eligible for review even if currently Completed or Archived.

> - Both surfaces use the same tracked-minute denominator, baseline-dependent Focus/Unplanned classification, percentage rounding, and No Actual Data semantics.

#### §12 Coherent review read

> - Use a server-authoritative week identifier and revision/version for Draft writes; use a consistent read snapshot or version vector for review and finalize confirmation.

### docs/adr/ADR-006-date-time-handling.md

#### Decision

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, validation, mapping

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Timezone per week

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Decision → Contract

> Other modules use only these operations, inside their own transaction:

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker |

#### Decision → Finalized state

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

#### Amendment (2026-12-21)

> - **The current week and "today" (BRD D47, D48; D-04-14).** The current week is the latest week
>   that has started: the local Monday of the current instant in the timezone of the entry that
>   owns it. "Today" is the date in that timezone, so the date does not go back at the switch. This
>   is what "the week that contains it" means under Timezone per week.

> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.

### docs/adr/ADR-017-date-library.md

#### Decision — boundary

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/stories/epic-04/decisions.md

#### D-04-10, finalized weeks are seeded

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
>   (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
>   seed, and the race with a running mutation with a concurrent lock in an integration test.

### docs/stories/epic-05/decisions.md

#### D-05-03, the second timezone entry

> - **Decision:** Proposed placement, as D-04-10. Nothing can finalize a week before EPIC-08 and
>   nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive
>   refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at`
>   is set by the test or a seed; PRG-AC-29 and §2.3.6 with a second timezone-history entry written
>   by the test (D-03-33).

### docs/stories/epic-06/decisions.md

#### D-06-23

> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.

### docs/stories/epic-07/decisions.md

#### D-07-01 item 1

> 1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>   steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>   details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>   `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>   the web's.

#### D-07-11 item 3, first part

> `WeekAttention.of` takes a resolved `WeekRef`, not a `weekStart`

### docs/stories/epic-08/decisions.md

#### D-08-01 items 1 and 3

> 1. The review is read in three steps, each followed by its section of the week page: the attention
>   (US-08-02), the Goals' progress (US-08-03), the time by Goal and day (US-08-04, US-08-05-web).
>   Then the answers (US-08-06, US-08-07-web), the finalization (US-08-08-api to US-08-10-web), the
>   links from the earlier pages, the Updated notice, the manual pass.

> 3. `risk: high` for every api story that spans more than one backend module or writes under the week
>   lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>   outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>   `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
>   Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
>   approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
>   were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
>   (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
>   Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
>   US-08-10-api does it. If the owner wants live names here as well, the gate is the place to say so:
>   US-08-10-api then shrinks to tests.

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
>   checked against covers all of it, whichever read brought it: the attention of both plan versions,
>   the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
>   new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
>   epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
>   carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-06 item 7

> 7. D-07-11: item 1 US-00-40-web; items 2 and 3 US-08-13-web and D-08-03. That `WeekAttention.of`
>   takes a `WeekRef` is a note of US-08-02-api.

#### D-08-10

> - **Decision:** The Reflection read models name the status of a past week `pending` (Pending
>   Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
>   `not_finalized` / `finalized` / `outside_reflection`.

## Existing code

Paths under `apps/api/`. From US-08-01-api (`spec.md` is an input): the module `reflections`, its
controller, `WeekCalendar.pastWeeks` and `WeekStatus.finalizedAtOf`.

| What | Where | Use |
| --- | --- | --- |
| `WeekAttention.of({ caller, week }, tx)`, `WeekAttentionRead` | `src/modules/analytics/contracts/index.ts` | the figures: `weekStart`, `timeZone`, `trackedMinutes`, `goals`, `original` and `current` (version, Focus / Unplanned minutes and shares, Goals, outside Goals). Not in it: `weekEnd`, the status, any deviation |
| `deviationOf` | `src/modules/analytics/domain/dashboard.ts` | the one deviation formula, unrounded, `null` when Actual is; used by the Dashboard and the insights; **not** exported by the contract |
| `GetDashboard` | `src/modules/analytics/application/get-dashboard.ts` | the closest use case: Workspace, week, finalization, then `WeekAttention`, in one Unit of Work |
| `GetWeekAttention`, `GET /analytics/weeks/{week}/attention` | `src/modules/analytics/` | any Monday, no status, no deviation; serves Weekly Focus and stays as it is |
| `WeekAttentionResponseDto` and its parts | `src/modules/analytics/presentation/week-attention.response.dto.ts` | response shape to match; not published by the contract |
| `WeekCalendar.pastWeeks`, `relativeWeek`, `positionOf`, `weekAfter` | `src/modules/weeks/application/week-calendar.ts` | see R5 |
| `WeekStatus.finalizedAtOf` | `src/modules/weeks/application/week-status.ts` | time of finalization, no lock, no row created |
| `IsMonday`, `LAST_WEEK_START`, `IsCalendarDate` | `src/modules/weeks/contracts/`, `src/common/` | the format of `week`; the same DTO shape as `WeekAttentionParamsDto` |
| `reflectionStatusOf`, `REFLECTION_STATUSES` | `src/modules/reflections/domain/reflection-status.ts` | `pending` / `finalized` |
| `ListPastWeeks`, `ReflectionsController`, `ReflectionsModule` | `src/modules/reflections/` | wiring, headers and OpenAPI style; the module does not import `AnalyticsModule` yet |
| `ApiErrorException(status, code, fieldErrors)` | `src/common/api-error.ts` | a refusal made after the DTO |
| `weekCaller`, `getWith` | `test/support/week-e2e.ts` | a signed-in caller with exactly the given timezone entries |
| `insertWeek` (takes `finalizedAt`), `insertContribution`, `seedGoals`, `insertPlanVersion` | `test/support/` | seeds; `insertPlanVersion` needs an existing plan |
| `compileAnalyticsTestModule` | `test/support/analytics-test-module.ts` | integration wiring of `WeekAttention` |
| `analytics-dashboard.e2e-spec.ts`, `reflections-weeks.e2e-spec.ts` | `test/` | the closest e2e cases: both versions, a Contribution edited in the Previous Week, a second user |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is there a formula to write? | No. Shares come from `WeekAttention.of`, deviations from `deviationOf` | epic §5.1, D-06-23, D-07-01 |
| R2 | How does `reflections` get the deviation? | `analytics` publishes it through its `contracts/`; importing its `domain/` is prohibited and a copy is a second formula. The form (the function, or a read that has it) is for the spec and plan | `apps/api/AGENTS.md`, epic §5.1 |
| R3 | How is an absent value sent? | `null`: `original` and `current` without a plan; Actual, deviation, Focus and Unplanned at 0 tracked minutes. Planned and Tracked Time are given | `WeekAttention`, `deviationOf`, BR-025 |
| R4 | Rounded? | No: exact minutes and unrounded numbers; the web rounds | BR-026, D-07-01 |
| R5 | How is a reviewable week recognised? | First week of use ≤ week < current week. `positionOf` lacks the first week and `relativeWeek` takes an offset, but `pastWeeks` with `before` = the next Monday and `take` 1 gives exactly that week when it is reviewable, with its Sunday and timezone, from one history and one `Clock` read. Otherwise it gives nothing (before the first week) or the latest past week (current or future week asked), so the returned `weekStart` is compared with the asked one. An option for PLANNING; US-08-06-api and US-08-08-api need the same rule, so it has one home | `pastWeeksOf`, BR-028 |
| R6 | Where is each refusal made? | Not a date and not a Monday: the DTO (`calendar_date`, `monday`). Current, future, before the first week: after the timezone history is read, so in the use case, mapped in the controller. All are `400`, unlike the `422 week_in_past` of `focus` | BRD D60, pattern 07, ADR-008 |
| R7 | Status and time of finalization? | `status` and `finalizedAt` as in the list | D-08-10, US-08-01-api spec |
| R8 | In which order are status and figures read? | The status first: under READ COMMITTED an answer of `finalized` then always has the final minutes | `GetDashboard`, pattern 01 |
| R9 | Which timezone and dates? | The week's fixed ones. A Contribution belongs to the week by its calendar date, so a timezone change moves no minutes | BR-018, ADR-006, `ContributionMinutes.byGoal` |
| R10 | Names and states of Goals and Projects? | Live, also Completed and archived ones; for a finalized week too until US-08-10-api | `WeekAttention`, D-08-02 |
| R11 | Insights, priority, current progress, all-time minutes? | Not in this read: neither the story nor epic §5.1 names them, and the Dashboard owns them | D-07-01, epic §5.1 |
| R12 | `403` or `404`? | Neither: a week is no resource of a Workspace; each user reads their own week of that Monday | ADR-011, `GET /analytics/weeks/{week}/attention` |
| R13 | Allowed dependency? ADR? | `reflections` → `analytics` is decided; no ADR is needed | module map |
| R14 | Does `WeekAttention.of` need a change for its `WeekRef`? | No: the caller passes the week it resolved | D-07-11 item 3 |
| R15 | Does AC-3 need code? | No: every read computes from the stored Contributions; a test proves it | `WeekAttention` |
| R16 | How does a test get a plan in a past week? | Confirm it with `FakeClock` inside that week, then move the clock; past the access-token lifetime sign in again. The api refuses a plan for a past week | pattern 03, module map `focus` (`422 week_in_past`) |
| R17 | Query count? | Fixed, whatever the number of Goals and weeks | `apps/api/AGENTS.md` Queries, NFR-010 |
| R18 | What else changes with the endpoint? | `packages/api-client` is regenerated and committed. The local move command does not change: no new table | pattern 07, D-08-09 |

## Questions for the human

None is blocking.

### Q1 [response] — one read of the week, or one per section

- **Question:** US-08-03-api adds the Goals' progress and US-08-04-api the time by day. Do they
  extend the read of this story, or are they reads of their own?
- **Why it matters:** the route and shape of this answer, how many reads the page waits for, and
  where US-08-09-api puts what the user confirms (D-08-05).
- **Recommended:** one read, `GET /reflections/weeks/{week}`, that the two stories extend. The page
  is one page, the week is checked once, and a confirmation has one response to cover. The attention
  stands in it so that the later sections go beside it. The answers may stay a separate read
  (US-08-06-api): they are written while the review is open.

### Q2 [errors] — the code for a Monday that Reflection does not review

- **Question:** The status `400 validation_failed` and the field `week` are settled (BRD D60). Which
  code stands in `fieldErrors.week` for the current week, a future week and a week before the first
  week of use: one for all three, or one for each?
- **Why it matters:** it is part of the contract, and US-08-06-api and US-08-08-api refuse the same
  weeks.
- **Recommended:** one code, `week_not_reviewable`. The web does the same in all three cases: it
  drops the parameter and shows the overview. `calendar_date` and `monday` stay for the format.

## Needs an ADR

None.

## Drift

- Story AC-1 says the deviations equal those of `WeekAttention.of`; that contract returns none (R2).
  Read it as: Planned, Actual, Focus and Unplanned from `WeekAttention.of`, the deviation by the
  Dashboard's formula (epic §5.1, BR-027).
