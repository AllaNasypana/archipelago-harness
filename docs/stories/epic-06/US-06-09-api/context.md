---
artifact_type: context
story: US-06-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T21:44:06Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 10aecf9dfaf3 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 327695232163 }
---

# US-06-09-api — Context

## Story in one line

A protected read in `focus` that, for a week, gives the Current version of the **immediately
preceding** week's plan (week, version, Goals in that plan's order with their stored allocations
and their live Goal/Project state), or nothing when that week has no confirmed plan; it never
searches older weeks, stores nothing and confirms nothing (BR-021, FR-029, WF-AC-21…24, 26). The
web (US-06-09-web) turns the answer into the client-only Carry Forward Draft.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Draft, Carry Forward Draft

> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |
> | Carry Forward Draft | Draft prefilled from the immediately previous week's Current Plan | Confirmed plan | S6 D4, D17 |

#### Glossary — Current Plan

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### Glossary — No Confirmed Plan

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

#### BR-018 — week ID

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-020 — current/future only, D40

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-020 — D41 order

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-021

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### FR-029

> - **Acceptance criteria:**
>   - Given the previous week has a Current Plan, when an unplanned current/future week is opened, then its Goals and allocations prefill an unsaved draft labelled with the source week/version.
>   - Given a carried Goal is now Completed/Archived, then it shows a warning and Confirm stays disabled until it is removed or replaced.
>   - Given the previous week has no confirmed plan, then the draft is empty.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decision 4

> 4. Previous Focus Goals are prefilled as an unconfirmed **Carry Forward Draft**, which requires explicit confirmation.

#### §2.2 decisions 17–20

> 17. Carry Forward reads the immediately preceding week's latest confirmed **Current Plan**.
> 18. Completed/Archived Goals carried into a *new week's unconfirmed draft* remain visible with a warning but must be removed or replaced before first confirmation.
> 19. Carry Forward copies both Focus Goals and their last confirmed Planned Attention values.
> 20. If the immediately previous week has no confirmed plan, the new draft starts empty; do not search older weeks.

#### §3 Draft

> | Draft | Client-side unsaved selection and allocation; not a confirmed plan or server-side draft. |

#### §3 Current Plan

> | Current Plan | Most recently confirmed snapshot for the week. |

#### §3 Order of Focus Goals

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §3 Week identification

> **Week identification:** `YYYY-MM-DD` identifies the local Monday in the relevant week's fixed timezone. The API must validate that the date is a Monday and resolve the same week consistently; it must not treat a date-only value as an arbitrary UTC timestamp.

#### §4.1 carried order

> - The user can change the order of the selected Goals, by dragging and from the keyboard (BRD D41). A carried draft starts in the order of the plan it comes from.

#### §4.2 Carry Forward

> - On entering a new unplanned week, prefill the UI-only draft from the immediately preceding week's latest confirmed version, including allocations.
> - If the previous week has no confirmed plan, show the empty state.
> - Show explicit source-week/version information and allow users to modify or remove prefilled Goals.
> - For a first confirmation of the new week, carried Goals that are now ineligible must be removed or replaced before confirmation; the confirm action stays disabled while such entries remain.
> - Carry Forward never creates a saved plan until the user confirms.

#### WF-02

> ### WF-02 — Carry Forward Previous Focus
> 1. Navigate to a new unplanned week.
> 2. UI prepopulates previous week's Current Plan Goals and percentages as Draft.
> 3. User reviews and adjusts; no plan is persisted yet.
> 4. User explicitly confirms to create Original v1.

#### WF-12 step 2

> 2. Current/future week: allow creation; use carry-forward if an immediately previous confirmed plan exists.

#### WF-AC-21…26

> - **WF-AC-21:** Carry Forward uses the immediately preceding week's latest confirmed plan.
> - **WF-AC-22:** Carried Goals and allocations populate an unconfirmed Draft.
> - **WF-AC-23:** Carry Forward never confirms a plan automatically.
> - **WF-AC-24:** Ineligible carried Goals remain visible with warning.
> - **WF-AC-25:** Ineligible carried Goals must be removed/replaced before first Confirm.
> - **WF-AC-26:** Without a confirmed previous-week plan, the new Draft is empty.

#### §8 EPIC-03 — Goal IDs in snapshots

> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

#### §9 rows

> | No previous confirmed plan | Empty draft, no carry-forward from older weeks. |
> | Carried Goal now inactive | Keep visible with warning; require removal/replacement before first confirmation. |

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, calendar dates

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.
> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — Lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read

> - **Read.** Every response DTO of such a resource includes `version`.

#### Decision — One name

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 3

> 3. Reads are `normal`: the plan (US-06-03-api), Expected (US-06-05-api), Carry Forward
>    (US-06-09-api), History (US-06-10-api). The independence checks are one `normal` story
>    (US-06-12-api), as US-05-05-api was.

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api).

#### D-06-06

> The planning-state read of US-06-01-api accepts only a Monday and refuses anything
>   else with `400`.

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`. The planning state of a week is a new read in `focus/presentation`.
>   `weeks` only adds calendar operations to its contract within ADR-014 Ownership (the status of a
>   week; the Monday N weeks after a Monday, ADR-017); `GET /weeks/today` and `GET /weeks/of` stay
>   unchanged.

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version.

#### D-06-12

> - **Decision:** A successful first confirm is `201` with the plan in the shape US-06-03-api reads
>   it: `weekStart`, `version`, `originalVersion`, `confirmedAt` (ISO UTC), the Goals in plan order
>   (`goalId`, `plannedAttention`), `totalPlannedAttention`, `unallocated`, `needsReview`.
>   US-06-03-api reuses that response DTO and may extend it.

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read.

### docs/design/README.md

#### EPIC-06 — Carry Forward

> - **Carry Forward.** The page opens on the filled form with a banner naming the source week and
>   version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
>   Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
>   week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
>   nothing on leaving.

## Existing code

Dependency spec `US-06-03-api/spec.md` (read it whole): `GET /focus/plans/{week}` →
`WeeklyPlanResponseDto` `{ weekStart, timeZone, plan | null }`; errors `400 validation_failed`
(`week`: `calendar_date`, `monday`), `401`; no `403`/`404`.

| What | Where (`apps/api/src/modules/`) | Use |
| --- | --- | --- |
| `WeeklyPlanRepository.findCurrent({ workspaceId, weekStart }, tx)` | `focus/application/weekly-plan-repository.ts`, `focus/infrastructure/prisma-weekly-plan-repository.ts` | Current version, Goals in position order, stored allocations; `null` without a plan; one read-only SQL statement |
| `WeeklyPlanAssembler.assemble({ caller, weekStart, stored }, tx)` → `WeeklyPlanRead` | `focus/application/weekly-plan-assembler.ts` | adds the week's zone (`weekOf`) and live `name`, `completed`, `archived`, `project` (`GoalReferences.summariesOf`) — AC-3 |
| `GetWeeklyPlan` | `focus/application/get-weekly-plan.ts` | the shape of a read use case: `UnitOfWork.run` → `CallerWorkspace.of` → `findCurrent` → `assemble` |
| `WeeklyPlanResponseDto.from` (+ version, goal, project DTOs) | `focus/presentation/weekly-plan.response.dto.ts` | the plan shape (D-06-13); reuse rather than a parallel DTO |
| `WeeklyPlanParamsDto` (`week`: `calendar_date`, `monday`) | `focus/presentation/weekly-plan.params.dto.ts` | path validation, `400` |
| `WeekPlanningStateQueryDto` | `focus/presentation/week-planning-state.query.dto.ts` | the same rule for a `?week=` query |
| `WeekCalendar.weekAfter(weekStart, count)` | `weeks/application/week-calendar.ts` (contract) | the preceding Monday = `weekAfter(week, -1)`; no date arithmetic in `focus` (ADR-017, D-06-08) |
| `WeekCalendar.positionOf`, `PlanningRange.from`, `isPlannable` | `weeks/…/week-calendar.ts`; `focus/application/planning-range.ts`; `focus/domain/planning-range.ts` | kind of the target week and the D40 range, if Q2 conditions the answer |
| `FocusController`, `NO_STORE`, `SESSION_CODES` | `focus/presentation/focus.controller.ts` | `SessionGuard`, `@Header('Cache-Control', 'no-store')`, OpenAPI decorators of the other reads |
| e2e/int helpers | `weekCaller` (`test/week-e2e.ts`), `seedGoals`, `planRowsOf` (`weekly-plan-fixtures.ts`), `FakeClock` | as listed in US-06-03-api spec → Tests |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which version of the preceding week is carried? | Its Current (latest confirmed) version, never the Original or a draft | epic §2.2 17, BR-021, WF-AC-21 |
| R2 | In what order are the carried Goals? | The source plan's position order, which `findCurrent` already returns | epic §4.1, BR-020 D41, D-06-11 |
| R3 | A Goal an earlier version had but the Current dropped? | Not carried: only the Current version's Goals | R1; US-06-03-api AC-2 |
| R4 | An older week has a plan, the preceding one none? | Nothing is carried; no search of older weeks | BR-021, epic §2.2 20, §9 |
| R5 | How is "now ineligible" shown (AC-3)? | Live `completed`, `archived`, `project.archived` per row through the assembler; the allocation stays the stored one; no computed warning flag (as US-06-03-api C2) | BR-021, BR-022, D-06-03 |
| R6 | Does the read refuse an ineligible Goal? | No; the refusal is the first confirm's (`409` codes of D-06-14, US-06-04-api) | BR-021, WF-AC-25 |
| R7 | Does the read write anything? | No plan, version, position or week row, no `assertOpen`: `findCurrent` and `weekOf` only read (AC-4) | BR-021, WF-AC-23, US-06-03-api R1 |
| R8 | How is the preceding Monday found? | `WeekCalendar.weekAfter(week, -1)`; the web never computes it | ADR-014 Web, ADR-017, D-06-08 |
| R9 | Zone of the source week before the Workspace's first history entry? | `timeZoneOfWeek` falls back to the earliest entry; it throws only with no entry at all, which registration rules out (it writes the first) | `weeks/domain/week.ts`, ADR-014 |
| R10 | Invalid `week`? | `400 validation_failed`, `fieldErrors.week` `calendar_date` / `monday` | epic §3, D-06-06, US-06-03-api AC-6 |
| R11 | `403`/`404`? | None: a week is not a resource by ID; the read filters by the caller's Workspace, another Workspace's plan is invisible | ADR-011, NFR-002 |
| R12 | Caching? | `Cache-Control: no-store`, as every `focus` read | `focus.controller.ts` |
| R13 | What `version` does the web send to confirm the carried draft? | `0` (the target week has no plan); the source's `version` is display only (source-week/version label) | D-06-09, ADR-012 One name, epic §4.2 |
| R14 | Is the source plan's `confirmedAt`, totals, `needsReview` needed? | Not by a rule; they come free with the reused DTO (Q1) | D-06-13 |

## Questions for the human

### Q1 [response] — blocking

- **Question:** Is Carry Forward its own read, and what does it answer? (story Notes)
- **Why it matters:** the endpoint, `operationId`, DTO, OpenAPI e2e and the BFF route of
  US-06-09-web. D-06-13 makes `WeeklyPlanResponseDto` the shape of the plan read *and* of every
  plan write, so a carry field added to it would appear in confirm/save answers too.
- **Options:** (a) own read `GET /focus/plans/{week}/carry-forward` (`getCarryForward`) answering
  `200` with `WeeklyPlanResponseDto` of the **preceding** week (`weekStart` = that Monday, its
  `timeZone`, `plan` = its Current version or `null`); (b) a nullable `carryForward` field added to
  `GET /focus/plans/{week}` only (a second response DTO, the write DTO unchanged); (c) no new read:
  the web reads `GET /focus/plans/{previousMonday}`, the Monday given by a new field of the
  planning state.
- **Recommended:** (a). One extra read the web makes only for an unplanned week, no change to the
  shape D-06-13 fixed, the api names the source week (ADR-014 Web), and `weekStart` + `plan.version`
  are exactly the source-week/version label (epic §4.2, FR-029).

### Q2 [rules] — blocking

- **Question:** What does the read answer when the asked week already has a confirmed plan, or
  cannot be planned (past, or beyond the 4-week range)? (story Notes)
- **Why it matters:** BR-021 and FR-029 scope Carry Forward to an "unplanned current/future week";
  the api owns business rules (root AGENTS §3.2), so either the api applies that scope or the web
  does. Changes ACs, unit tests and whether `positionOf` + `PlanningRange` are read.
- **Options:** (a) the preceding week's plan whatever the asked week's state (a pure read; the web
  gates by the planning state and the plan read it already has); (b) `plan: null` (nothing to
  carry) unless the asked week has no plan and is plannable (current … current + 4, D40), with no
  refusal; (c) refuse: `409 stale_write`-like for a planned week, `422 week_in_past` /
  `week_beyond_planning_range` for an unplannable one (D-06-14 codes).
- **Recommended:** (b). The rule of BR-021 stays in the api, the read keeps the D-06-13 habit of
  answering `200` for every valid Monday, and the web needs no extra error mapping. With (b) the
  response should say *why* nothing is carried only if the web must tell "no previous plan" from
  "not applicable" — it need not: it calls the read only for an unplanned, plannable week.

## Needs an ADR

None. The preceding Monday is a calendar operation `weeks` already publishes (`weekAfter`,
D-06-08); no new convention.

## Drift

None.
