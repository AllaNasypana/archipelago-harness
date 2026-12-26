---
artifact_type: context
story: US-08-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T21:43:35Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: 05430b17797e }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: e93666ce97d8 }
---

# US-08-12-api — Context

## Story in one line

`GET /focus/planning-state?week=<Monday>` says one more thing about its week: whether Reflection
reviews it, that is, whether it is a past week from the first week of use on. It reads only.

Not here: the link in the past-week banner and its texts (US-08-12-web), any Reflection endpoint, the
Dashboard's `finalization`.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.

#### BR-020

> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards. A `week` that is a valid date but not a Monday opens the week that contains it and the URL is corrected to its Monday; a value that is not a date opens the current week (D-06-06). Reflection differs on purpose (FR-040, D60).

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.

>   - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D61

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D01, D03

> | D01 | Reflection and finalization are available only after the calendar week has ended; the current week cannot be finalized. |

> | D03 | All past weeks, starting with the user's first week of app use (the calendar week containing account creation, in the registration timezone — A2), are available in the MVP. |

#### §4 — Lifecycle and weeks before the first week of use

> - A past week is **Pending Reflection** until explicitly finalized, then **Finalized**. The current week is not eligible for finalization.

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### WR-AC-02, WR-AC-48

> | WR-AC-02 | All past weeks from the user's first week of use can be selected. |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

#### §11 EPIC-06

> - The past-week banner of Weekly Focus (Past Week · Not Finalized) gets its link to `/reflection?week=<Monday>`, left to this epic by EPIC-06 (design README → EPIC-06 → Past weeks).

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §5 — Previous Week before the first week of use

> | Previous Week before the first week of use (BRD D61, D69) | Historical sum | Unavailable | Disabled | No finalization status and no Review Week: the week is outside Reflection |

### docs/adr/ADR-006-date-time-handling.md

#### Decision

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Timezone per week

> - Registration writes the first entry, effective from the registration week (REG-05, A2). The
>   registration workflow calls the `weeks` contract in its Unit of Work. The EPIC-04 story that
>   introduces the module backfills one entry per existing Workspace from `users.time_zone`.

#### Decision → Contract

> Other modules use only these operations, inside their own transaction:

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker           |

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Amendment (2026-12-21) — current week

> - **The current week and "today" (BRD D47, D48; D-04-14).** The current week is the latest week
>   that has started: the local Monday of the current instant in the timezone of the entry that
>   owns it. "Today" is the date in that timezone, so the date does not go back at the switch. This
>   is what "the week that contains it" means under Timezone per week.

### docs/design/README.md

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan". The banner of a week that is not
>   finalized carries a link to its Reflection page (drawn with the EPIC-08 mockups).

### docs/stories/epic-08/decisions.md

#### D-08-01

>   3. `risk: high` for every api story that spans more than one backend module or writes under the week
>      lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>      outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>      `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

#### D-08-06

>   6. The link of the past-week banner of Weekly Focus (epic §11): US-08-12-web. The banner must not
>      offer it before the first week of use (D61) and the planning state does not tell such a week,
>      so US-08-12-api adds the fact.

#### D-08-10

> - **Decision:** The Reflection read models name the status of a past week `pending` (Pending
>   Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
>   `not_finalized` / `finalized` / `outside_reflection`.

#### D-08-12

> - **Decision:** A `week` that is a Monday but is the current week, a future week or a week before
>   the first week of use is answered `400 validation_failed` with `fieldErrors.week` =
>   `week_not_reviewable`, one code for the three cases. `calendar_date` and `monday` stay for a
>   value that is not a date or not a Monday. Every Reflection endpoint that takes a week refuses
>   these weeks the same way.

## Existing code

Paths under `apps/api/` unless they start with `packages/` or `apps/`.

| What | Where | Use |
| --- | --- | --- |
| `GetWeekPlanningState` | `src/modules/focus/application/get-week-planning-state.ts` | extend. Order today, one `tx`: Workspace, `WeekCalendar.positionOf`, then `WeekStatus.finalizedOf` for a past week only. The answer spreads `...position` |
| `WeekPlanningStateResponseDto` | `src/modules/focus/presentation/week-planning-state.response.dto.ts` | the new field; `from` is an `Object.assign` of the whole state, so it filters nothing |
| `getWeekPlanningState` | `src/modules/focus/presentation/focus.controller.ts` | query, errors, guard and `no-store` stay as they are |
| `WeekCalendar.positionOf`, `WeekPosition` | `src/modules/weeks/application/week-calendar.ts` | week, zone, kind and current Monday from one history read and one `Clock` read; does **not** give the first week of use. Also called by `weekly-plan-assembler.ts`, `get-carry-forward.ts`, `confirm-first-plan.ts`, `save-plan-changes.ts` |
| `relativeWeek` (`firstWeekStart`), `pastWeek` (`null` for a week Reflection does not review) | same file | the operations of the contract that know the first week of use; each reads the history and the `Clock` itself |
| `firstWeekOf` | `src/modules/weeks/domain/week.ts` | the first week of use from the history; internal to `weeks` |
| `ReviewableWeek` | `src/modules/reflections/application/reviewable-week.ts` | the same rule for the Reflection endpoints, through `pastWeek`; the new fact must agree with it (R4: not importable here) |
| `finalizationOf` | `src/modules/analytics/application/get-dashboard.ts` | the same fact on the Dashboard: `weekStart < firstWeekStart` → `outside_reflection` |
| Unit tests | `src/modules/focus/application/get-week-planning-state.spec.ts` | one case pins exactly eleven fields, another one history read (`repo.listed` has length 1) |
| `positionOf` cases | `src/modules/weeks/application/week-calendar.spec.ts` | exact `toEqual` on the position; changes if `WeekPosition` gets a field |
| E2e | `test/focus-planning-state.e2e-spec.ts` | `KEYS` and one `toEqual` pin the eleven fields |
| OpenAPI | `test/openapi.e2e-spec.ts` (planning state case) | pins the sorted `required` list |
| Test histories | `weekReadSetup` (`test/support/week-use-case-fakes.ts`), `weekCaller(app, entries)` (`test/support/week-e2e.ts`) | take the timezone entries; the usual first week is `2000-01-03`, so the cases around the first week of use pass their own Monday |
| `packages/api-client` | repository root | regenerated by `openapi:generate` and committed (pattern 07) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What is the first week of use? | The earliest `effective_from_week` of the Workspace's timezone history, not a date derived from the account. The first week itself is reviewed once it is past | A2, ADR-014, `firstWeekOf`, `pastWeeksOf` |
| R2 | Does Reflection review a finalized week? | Yes. It lists and shows it read-only, so the fact is true for a finalized past week too and does not depend on `finalized`; US-08-12-web leaves the link out for it by `finalized` | AC-1, WR-AC-02, §4 |
| R3 | May the fact come from a second `WeekCalendar` call beside `positionOf`? | Not as those calls are now: each reads the history and the `Clock` again. The read would repeat a value, and at a week boundary `kind` and the new fact could contradict each other in one answer. Both come from one history read and one `Clock` read; how is for the spec and plan | `apps/api/AGENTS.md` → Queries, `week-calendar.ts` |
| R4 | May `focus` use `ReviewableWeek`? | No. `reflections` depends on `analytics`, which reads `focus`: a cycle. The fact comes from the `weeks` contract | AGENTS.md §3.7, module map |
| R5 | May the first week of use itself appear in the answer? | The story asks for the fact only. A field added to `WeekPosition` reaches the HTTP body through the spread and `Object.assign` unless it is taken out | story AC-1, AC-2, Existing code |
| R6 | Is a week before the first week of use refused here, as in Reflection? | No. Weekly Focus opens past weeks without a limit, so it stays `200`; `week_not_reviewable` belongs to the Reflection endpoints | BR-020 D40, FR-032, D-08-12 |
| R7 | Does `finalized` change? | No. It stays a boolean, read for past weeks only | story, `get-week-planning-state.ts` |
| R8 | Does the new field break the web? | No. `toState` in `apps/web/src/lib/api/get-week-planning-state.ts` ignores unknown fields; US-08-12-web reads the new one. No web file but the generated client changes here | that file and its spec |
| R9 | Which timezone decides "past"? | The one `kind` already uses: the current week of the `weeks` contract | BR-018 D48, ADR-014 Amendment |
| R10 | New error, lock, write or log line? | None. A Workspace without a timezone entry stays `500 internal_error`, as now | e2e spec, ADR-011 |

## Questions for the human

### Q1 [response] — not blocking

- **Question:** In what form does the planning state carry the fact?
- **Why it matters:** it is the contract US-08-12-web reads. The Dashboard has one value of three
  (`not_finalized`, `finalized`, `outside_reflection`); the planning state has `kind` and a boolean
  `finalized`, which the web already uses.
- **Recommended:** one more required boolean beside `finalized`, named `reviewable`, the word the api
  already uses for this rule (`week_not_reviewable`, D-08-12): `true` for a past week from the first week
  of use, finalized or not, else `false`. A value of three would repeat `kind` and `finalized`, and
  replacing `finalized` would break the web that reads it now.

## Needs an ADR

None.

## Drift

None.
