---
artifact_type: context
story: US-08-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T06:36:37Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: f256d3972ea4 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 7edde32158c0 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 12c474030e37 }
---

# US-08-03-api — Context

## Story in one line

The one review read of a past week, `GET /reflections/weeks/{week}`, also gives each reviewed Goal's
progress at the start and at the end of that week and the change between them, from the stored
Progress Events and the week's boundaries as instants, never from the Goal's current progress.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Progress Event | Immutable record of one successful Progress change (previous %, new %, server timestamp, note) | Contribution | S5 §2.2 |

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

> - **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: deduplicated union of Original and Current Focus Goals; without a plan, Goals with Contributions or Progress Events in the week.

#### FR-041 — progress part

>   - Given a Goal with last event 20% before the week and 35% inside it, then Start 20%, End 35%, Change +15 pp; with no event inside the week, Change 0 pp.

>   - Given the toggle is switched, then the Progress Review Goal set does not change.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.

#### D48

> - **Decision:** D48 — The current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged. (Worded on 2026-12-21 as the delivered `weeks` module and the ADR-014 amendment have it; the interview said "the current week is longer after a move west", which D-05-07 does not give.) The story that writes the timezone entry never writes one whose start has already passed (D-05-08). Written into ADR-014 (Amendment of 2026-12-21). Affects BR-018, FR-008, EPIC-09 (SET-05, SET-AC-05), ADR-014.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D13–D16, D25, D26, D29, D30

> | D13 | Start Progress is the latest Progress Event strictly before the week start; if none exists, use 0%. |

> | D14 | End Progress is the latest Progress Event strictly before the week end (exclusive), even when finalization happens later. |

> | D15 | Weekly Progress Change = End Progress − Start Progress, in pp; negative changes are valid. |

> | D16 | Progress Review includes Goals in Original or Current Plan; when no confirmed plan exists, include Goals with Contributions or Progress Events during the week. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

> | D26 | Contributions added late to a past, unfinalized week update Actual Attention and the final review. |

> | D29 | Progress Review shows the **union** of Goals in Original and Current Plans, without duplicates, regardless of comparison-toggle selection. |

> | D30 | With no Progress Event inside the week but a prior event, Start = End = prior value and Change = 0 pp. |

#### §4 — week boundaries are instants

> - Week boundaries are **instants**, and every instant belongs to exactly one week. Around a profile timezone change the boundary is the one the `weeks` module already gives (D-03-33, D-05-07; confirmed by BRD D48, ADR-014 → Amendment 2026-12-21), not each week's own local Monday taken separately: after a move east the new week starts at Monday 00:00 in the new timezone, before the old timezone's Monday; after a move west an instant between the old timezone's Monday 00:00 and the new timezone's Monday 00:00 belongs to the new week and is read in the old timezone (D-05-07). Reflection takes the week of a Progress Event and the start and end of a week from that contract and computes no boundary of its own.

#### §5.2 Historical Goal Progress

> - **Start:** last Progress Event timestamp strictly before week start; default 0% when no earlier event exists. Week start and week end are the instants of §4 (D-03-33, D-05-07).
> - **End:** last Progress Event timestamp strictly before week end (exclusive); if there is no event within the week, carry forward the start value.
> - **Change:** End − Start in pp, including negative values.
> - The display is historical: a Goal's current progress today must not overwrite its historical week-end value.
> - With a confirmed plan, review the **deduplicated union** of Goals in Original and Current Plan; changing the attention-comparison toggle must not change this set.
> - With no confirmed plan, include Goals with Contributions or Progress Events in that week; do not add all user Goals without relevant activity.
> - Completed/Archived Goals already present in an applicable historical plan remain visible in the review.
> - Reflection never creates or edits Progress Events and does not derive progress percentages from tracked time.

#### WR-04

> | WR-04 | Review Historical Progress | See union of plan Goals, start/end/delta; no duplicate Goals or dependence on attention toggle. |

#### WR-AC-11…16, 18

> | WR-AC-11 | Start Progress is the last event before week start, or 0% if none. |
> | WR-AC-12 | End Progress is the last event before the exclusive week end, carrying forward the start value if no event occurs during the week. |
> | WR-AC-13 | Weekly Progress Change equals End − Start in pp. |
> | WR-AC-14 | Negative weekly Progress Change is supported. |
> | WR-AC-15 | With a confirmed plan, Progress Review includes Goals from Original or Current Plan. |
> | WR-AC-16 | Without a confirmed plan, Progress Review includes Goals with Contributions or Progress Events during the week. |

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

#### WR-AC-41, 42, 52

> | WR-AC-41 | Progress Review deduplicates the union of Original/Current Plan Goals and does not change the Goal set when the attention comparison toggle changes. |

> | WR-AC-42 | If no Progress Event occurs during the week, End carries forward Start and Change is 0 pp, including when Start is nonzero. |

> | WR-AC-52 | Around a profile timezone change every Progress Event is reviewed in exactly one week, the one the `weeks` contract gives for its instant; an Event in the hours after a move west is in the new week (D-03-33, D-05-07, BRD D48). |

#### §11 — EPIC-05, EPIC-06

> - Progress Events are independent of Contributions; neither implies the other.

> - Historical Start/End values use event timestamps and fixed week boundaries, not current Goal progress.

> - Reflection reads historical events; it never synthesizes events or modifies progress.

> - Goals present in historical plans remain eligible for review even if currently Completed or Archived.

#### §12 — ordering, D-05-02

> - Derive historical progress at the fixed local-week boundaries converted to instants; define deterministic ordering for Progress Events with identical timestamps (e.g., timestamp plus stable ID).

> - The precise autosave debounce, exact backend DTOs, lock strategy, and tie-break ordering are technical-design details, not new product decisions.

> - **Carried over** (hand-offs of delivered epics that name this epic; the backlog places each): D-05-02 — the `goals` contract that answers the weekly starting and ending progress does not exist yet and is added by the first story of this epic that reads it (PRG-AC-32, BR-030); D-04-10, D-05-03 — Finalize racing a Contribution mutation and a progress update is proven through the real workflow (CON-AC-41, PRG-AC-33); D-06-02 — WF-AC-31 and the plan versions of a really finalized week (WR-AC-37, WR-AC-40).

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-32

> - **PRG-AC-32:** Weekly starting Progress equals the last value before week start, or 0% if none exists.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, calendar dates

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, lists

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — tests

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

> | the week containing an instant              | Progress Event timestamp → week; "current week"; "today"                             |

> | the boundaries of a week as instants        | Queries over `timestamptz` columns (history, Start/End progress)                     |

#### Amendment 2026-12-21

> - **Which entry owns an instant (D-03-33).** The entry whose `effective_from_week` Monday 00:00,
>   taken in the entry's **own** timezone, is the latest such start ≤ the instant. A new entry
>   therefore takes over at Monday 00:00 in the **new** timezone.

> - **The weeks around the switch.** After a move east the new timezone's Monday comes first, so
>   the week in which the change was made is shorter by the difference. After a move west the old
>   timezone keeps the instants up to the new timezone's Monday; they already belong to the week
>   of that Monday, with the old timezone (D-05-07), so that week is longer by the difference. Past
>   weeks are unchanged.

> - **Fixed and owning timezone.** The timezone of week `W` is still the entry with the greatest
>   `effective_from_week` ≤ `W`. The timezone that owns an instant differs from it only inside the
>   gap of a move west (D-05-07).

> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.

### docs/stories/epic-03/decisions.md

#### D-03-33

> - **Decision:** For an instant, the Workspace's timezone is that of the entry whose
>   `effective_from_week` Monday 00:00, taken in the entry's **own** timezone, is the latest
>   instant ≤ the given instant. Moving east (overlap) the new entry takes over at its own Monday
>   00:00; moving west (gap) the old entry keeps the instant until the new entry's Monday 00:00.
>   `weeks` implements it in US-03-11-api and unit-tests it with two entries both ways; EPIC-04
>   and EPIC-09 (which writes the second entry) inherit it.

### docs/stories/epic-05/decisions.md

#### D-05-02

> - **Decision:** Proposed placement. PRG-AC-32 (the starting progress of a week is the last value
>   recorded before the week begins, else 0%) has no reader in EPIC-05: no screen of §6 shows it.
>   Its readers are the Progress Review of EPIC-08 (BR-030, FR-041) and, maybe, EPIC-06/07
>   analytics. The `goals` contract method that answers it is added by the first story that reads
>   it, as EPIC-02 published no contract without a consumer (D-02-02) and EPIC-04 added the Goal
>   lifecycle read when it needed it (D-03-05). EPIC-05 keeps what makes it computable: every
>   Event stores its previous and new value and a server timestamp, and Events are never changed
>   (US-05-02-api, US-05-05-api). Alternative for the owner: a small `goals` contract story in
>   this epic, tested without a caller.

#### D-05-07

> - **Decision:** "The week containing an instant" returns the local Monday of the instant in the
>   timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv
>   from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with
>   `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs
>   from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else
>   they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the
>   returned timezone.

### docs/stories/epic-08/decisions.md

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

#### D-08-06 — item 1

>   1. D-05-02 (the weekly start and end of progress, PRG-AC-32): US-08-03-api.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

### docs/design/README.md

#### EPIC-08 — Goal Progress

> - **Goal Progress.** Start, End and Change in whole percentage points; the Change is not
>   coloured, a 0 pp is muted; below 640 px Start and End stand under the Goal.

## Existing code

Paths under `apps/api/`. The endpoint, its errors (`calendar_date`, `monday`,
`week_not_reviewable`, the session codes), its authorization and its current body are in the
dependency spec (US-08-02-api). This story consumes no shared vector set.

| What | Where | Use |
| --- | --- | --- |
| `GetWeekReview`, `ReviewableWeek` | `src/modules/reflections/application/` | extend the first, reuse the second. Order today: Workspace, reviewable week, status, attention, all with one `tx` |
| `WeekReviewResponseDto` | `src/modules/reflections/presentation/week-review.response.dto.ts` | the new part goes beside `attention` (D-08-11) |
| `WeekAttention.of` | `src/modules/analytics/application/week-attention.ts` | already returns the Goals of `original` and `current` in plan order and, in `goals`, every Goal with minutes (most first, ties by Goal ID), each with live name, Completed, archived and Project |
| `GoalReferences` | `src/modules/goals/application/goal-references.ts`, exported by `goals/contracts` | `summariesOf` gives live name and state by ID. No contract method reads Progress Events; this story adds it (D-05-02) |
| `GoalRepository.progressEventPageOf` | `src/modules/goals/infrastructure/prisma-goal-repository.ts` | the only read of Events today, one Goal per call; its order is `occurred_at DESC, id DESC` |
| `goal_progress_events` | `prisma/schema.prisma`, model `GoalProgressEvent` | `new_progress` 0–100, `occurred_at timestamptz(3)`, `workspace_id`; append-only; one index `(goal_id, occurred_at DESC, id DESC)`, none that starts with `workspace_id` |
| `WeekCalendar.weeksOfInstants` | `src/modules/weeks/application/week-calendar.ts` | the week and owning zone of each instant (D-05-07); throws for an instant before the first timezone entry |
| `WeekCalendar.dayBounds` | same file | the bounds of one day in the **fixed** zone of its week. Not the bounds of a week around a timezone change, see R3 |
| `ownerOf`, `startOf`, `weekOfInstant` | `src/modules/weeks/domain/week.ts` | the rule of D-03-33 and D-05-07; a boundary operation belongs beside them (`temporal-polyfill` only here) |
| `get-week-review.spec.ts` | `src/modules/reflections/application/` | asserts one read each of history, `Clock`, week row, minutes, plan and `summariesOf` per review, and the status before the minutes; a second history or summaries read changes it |
| `reflections-week-review.e2e-spec.ts` | `test/` | compares the whole body with `toEqual`; the new part changes that expectation |
| Fixtures | `test/support/` | `weekCaller(app, entries)` writes a history with two entries; `insertProgressEvent` takes `occurredAt` (and an ID); `seedGoals`, `insertPlanVersion`, `insertContribution` |
| Fake `GoalRepository` | `test/support/goal-references-fakes.ts` | implements every port method, so a new one is added there too |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the story add an endpoint? | No. It extends `GET /reflections/weeks/{week}`; the week check, errors and authorization stay as they are | D-08-11, dependency spec |
| R2 | Does it need an ADR for the week's boundaries as instants? | No. ADR-014 already names the operation in the `weeks` contract, for Start/End progress. It is not delivered yet | ADR-014 → Contract; `week-calendar.ts` |
| R3 | Can the bounds be `dayBounds(Monday).start` and `dayBounds(Sunday).end`, as `focus` takes them (`weekly-plan-assembler.ts`, `affected-weeks.ts`)? | No, not around a timezone change: that is each week's own local Monday, which epic §4 excludes. East (New York, then Kyiv from 2026-11-02): the week before would end at `2026-11-02T05:00Z`, but the new week starts at `2026-11-01T22:00Z`. West (Kyiv, then New York from 2026-11-02): the new week would start at `05:00Z`, but it starts at `2026-11-01T22:00Z` | epic §4, D-03-33, D-05-07 |
| R4 | What must the bounds satisfy? | An instant is in `[start, end)` of a week exactly when `weeksOfInstants` gives that week, and the end of a week is the start of the next | epic §4, WR-AC-52, BR-018 |
| R5 | Which of two Events with one timestamp is the last? | The one with the greater ID, as Progress History orders them. Epic §12 leaves the rule to the design; the spec names it | `progressEventPageOf`; epic §12 |
| R6 | What do Start and End read from an Event? | Its new value. A Goal without any Event has 0, 0 and Change 0: a new Goal starts at 0% | BR-017, BR-030, D30 |
| R7 | Can a value be absent? | No. All three are whole numbers, also in a week without recorded time or without a plan: progress does not depend on Contributions | BR-016, BR-030, epic §11 |
| R8 | With a plan, is a Goal outside it that has time or an Event in the week included? | No, only the union of the two versions | BR-030, D16, AC-3 |
| R9 | Without a plan, are Completed and archived Goals included? | Yes. The rule asks only for a Contribution or an Event in the week, and `attention.goals` has them in any state too | BR-030, AC-4 |
| R10 | How does a Contribution or an Event belong to the week? | A Contribution by its date, Monday to Sunday; an Event by its instant | ADR-006, BR-017, `ContributionMinutes.byGoal` |
| R11 | Is a second read of the plan or the minutes needed for the set? | No. `WeekAttention.of` has both sets in the same request, and one read keeps the two parts in agreement. Only the Goals with an Event and no minutes, in a week without a plan, are missing there | `week-attention.ts`; `apps/api/AGENTS.md` → Queries |
| R12 | May `reflections` depend on `goals`? | Yes. `goals` does not import `reflections` or `analytics`, so there is no cycle. The dependency is new and goes into the module map at acceptance | module map |
| R13 | Are names and states of a finalized week kept? | Not here: read live until US-08-10-api stores them | D-08-02 |
| R14 | Does the confirmation version belong to this story? | No. The response stays an object that US-08-09-api can extend | D-08-05 |
| R15 | Does the read write or lock anything? | No | WR-AC-18, epic §5.2 |
| R16 | Is an index needed for "Goals with an Event in the week"? | The plan decides: the filter covers a whole Workspace and today's index starts with `goal_id`. It adds an index or says why none is needed | `apps/api/AGENTS.md` → Queries |

## Questions for the human

### Q1 [response] — not blocking

- **Question:** In which order does the review list the Goals of the progress part?
- **Why it matters:** no rule, flow or correction names an order. The web shows the rows as the api
  gives them, and the tests assert it.
- **Recommended:** with a plan, the Goals of the Current Plan in plan order, then those only in the
  Original Plan in its order. Without a plan, the Goals with time, most minutes first, then the Goals
  with only an Event, ties by Goal ID. It follows the order of `attention` and that of Weekly
  Attention (epic §5.3), and does not change with the comparison toggle.

### Q2 [response] — not blocking

- **Question:** What does the progress part carry for each Goal?
- **Why it matters:** it is the contract of US-08-03-web, and what US-08-10-api later keeps for a
  finalized week.
- **Recommended:** one list `progress` beside `attention`. Each item has the live Goal fields of the
  `attention` Goals (`goalId`, `name`, `completed`, `archived`, `project`) and the whole numbers
  `start`, `end` and `change`, so the web computes nothing. The Goal fields are repeated because a Goal
  with only an Event is not in `attention`. The list is `[]` in a week without a plan and activity. The
  current progress is not sent.

## Needs an ADR

None.

## Drift

- `docs/architecture/module-map.md` describes no boundary operation of `weeks`, while ADR-014 lists it
  as part of the contract: planned there, delivered by this story (R2).
