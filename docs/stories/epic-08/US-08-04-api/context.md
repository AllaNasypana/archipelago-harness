---
artifact_type: context
story: US-08-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T08:52:13Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: 88211aef5b4b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 7edde32158c0 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 88211aef5b4b }
---

# US-08-04-api — Context

## Story in one line

The one review read of a past week, `GET /reflections/weeks/{week}`, also gives the minutes of each
Goal on each day, Monday to Sunday, so that the cells add up exactly to the Tracked Time of the same
answer.

Not here: the chart, the grid, the filter, the colours and Other goals (US-08-04-web, US-08-05-web); what
is kept for a finalized week (US-08-10-api); what a confirmation covers (US-08-09-api).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-020 — order of the plan

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

#### FR-041 — Weekly Attention

>   - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.

#### D76

> - **Decision:** D76 — The week page of Reflection shows **Weekly Attention** between the summary and the attention comparison, for a pending and for a finalized week: the time recorded in the week by day and Goal. A day is the date of the Contribution; the Goals are those with recorded time in the week. **By day** is a stacked bar per day with a segment per Goal and the times of a day on demand; **By goal** is a grid of Goals and days with the minutes of each cell. A filter chooses the Goals shown and acts on this section only, with Select all. A Goal keeps its colour whatever is filtered; at most eight Goals have their own colour, the rest are shown together as "Other goals". The chosen view is not kept in the URL. The section is not shown for a week with no recorded time. It is a display of recorded time and changes no share, deviation, progress value or insight. Affects FR-041, EPIC-08 (§5.3, WR-AC-54…57).

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D22, D25, D26, D32

> | D22 | Concurrent Contribution changes invalidate finalization; refresh the review and require a new confirmation. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

> | D26 | Contributions added late to a past, unfinalized week update Actual Attention and the final review. |

> | D32 | Any relevant change to Contributions, historical Progress/Plan state, Draft revision, or week status invalidates Finalize Confirmation and requires renewed review and confirmation. |

#### §5.1 — Tracked Time, one contract

> Reuse the `analytics` contract `WeekAttention.of` (D-06-23, module map) and the EPIC-07 presentation rules; do not implement a competing formula.

> - **Tracked Time:** sum of all Contribution durations within the selected week, including Contributions to Goals outside the selected plan.

#### §5.3 Weekly Attention

> A section of the week page between the summary and the attention comparison, for a Pending and for a Finalized week. It shows how the recorded time of the week fell on its days.

> - **Data:** the minutes of the week's Contributions by Goal and by day. A day is the date of the Contribution (ADR-006), Monday to Sunday of the week; the Goals are those with recorded time in the week, in the order of the Current Plan and then the Goals outside it.

> - **By day** (the view the page opens with): one stacked bar per day, one segment per Goal, the axis in hours. The times of a day by Goal and their total are shown for the day under the pointer or the keyboard focus.

> - **By goal:** a grid of Goals and days with the minutes of each cell, also shown as a step of one hue; a day without time reads "–". It is the table view of the same data, so nothing is told by colour alone.

> - **Filter:** a chip per Goal is the legend and switches the Goal on or off in this section only; **Select all** shows every Goal again. The summary, the attention comparison and the Progress Review always count every Goal.

> - **Colours:** a Goal keeps its colour whatever is filtered. At most eight Goals have a colour of their own; further Goals are shown together as **Other goals**.

> - A week with no recorded time does not show the section.

> - It is a display of recorded time: it changes no share, deviation, Progress value or the finalization, and it is read-only in every state.

#### WR-AC-17, 18, 54, 55, 56, 57

> | WR-AC-17 | Late Contributions to an unfinalized past week update Actual Attention. |

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

> | WR-AC-54 | The week page of a past week with recorded time shows Weekly Attention between the summary and the attention comparison, for a Pending and for a Finalized week; a week with no recorded time does not show it. |

> | WR-AC-55 | By day shows one stacked bar per day of the week with a segment per Goal; the sum of a day's segments is the time of the Contributions dated that day, and the sum of all days is the Tracked Time of the week. The times of a day by Goal and their total can be read with the pointer and with the keyboard. |

> | WR-AC-56 | By goal shows the same minutes as a grid of Goals and days, each cell with its number; a day without time reads "–". |

> | WR-AC-57 | Switching a Goal off removes it from both views and changes nothing else on the page; the other Goals keep their colours; Select all shows every Goal again. More than eight Goals: the ninth and further ones are shown together as Other goals. |

#### §11 — late additions, same denominator

> - Late additions to an unfinalized week recalculate Reflection Actual Attention.

> - Both surfaces use the same tracked-minute denominator, baseline-dependent Focus/Unplanned classification, percentage rounding, and No Actual Data semantics.

#### §12 — coherent read, Weekly Attention

> - Use a server-authoritative week identifier and revision/version for Draft writes; use a consistent read snapshot or version vector for review and finalize confirmation.

> - **Weekly Attention (§5.3)** needs the minutes of a week by Goal and by day, which no read returns yet: the story that builds it adds that read through the `contributions` contract. The web draws it with **Recharts**, a new dependency of `apps/web` approved by the owner on 2026-12-25 (the version is pinned by the story that adds it); the colours and the mark rules are in the design README → EPIC-08.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, lists, tests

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

#### Decision → Contract

> Other modules use only these operations, inside their own transaction:

> | the week of a local date                    | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday)           |

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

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

### docs/stories/epic-06/decisions.md

#### D-06-23

> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.

### docs/stories/epic-07/decisions.md

#### D-07-01 item 1

>   1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>      steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>      details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>      `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>      the web's.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 3

>   3. `risk: high` for every api story that spans more than one backend module or writes under the week
>      lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>      outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>      `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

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

### docs/design/README.md

#### EPIC-08 — Weekly Attention

> - **Weekly Attention** (BRD D76, EPIC-08 §5.3, WR-AC-54…57; owner, 2026-12-25). A section between the cards and the Attention Comparison with two views of the time recorded
>   in the week by day and Goal: **By day**, a stacked bar per day with a segment per Goal and a
>   tooltip with the day's times; **By goal**, a grid of Goals and days with the minutes of each
>   cell, also as a step of one hue. The chips under it are the legend and a filter of this
>   section only, with Select all. Drawn in the product with Recharts. Eight Goal colours in a
>   fixed order, checked for colour-vision deficiency; a Goal keeps its colour when others are
>   filtered; from the ninth Goal on, one grey "Other goals". The grid is blue, not the brand
>   orange, which is a Goal colour. The view is not kept in the URL; the section is not drawn
>   for a week with no recorded time.

## Existing code

Paths under `apps/api/`. The endpoint, its errors, its authorization and `attention` are in the
dependency spec (US-08-02-api). The base commit also has US-08-03-api, which that spec does not
describe: the body has `progress` beside `attention`, and `ReviewableWeek` also answers `bounds`. No
shared vector set is consumed.

| What | Where | Use |
| --- | --- | --- |
| `GetWeekReview` | `src/modules/reflections/application/get-week-review.ts` | extend. Order today, one `tx`: Workspace, reviewable week, status, attention, progress |
| `WeekReviewResponseDto` | `src/modules/reflections/presentation/week-review.response.dto.ts` | the new part goes beside `attention` and `progress` |
| `ContributionMinutes.byGoal`, `allTimeByGoal` | `src/modules/contributions/application/contribution-minutes.ts` | the contract the read is added to (epic §12); no method answers by day |
| `minutesByGoal` | `src/modules/contributions/infrastructure/prisma-contribution-repository.ts` | the query to follow: `workspace_id`, `date >= from AND date < before`, `SUM` per Goal, any Goal state |
| `contributions` | `prisma/schema.prisma`, model `Contribution` | `date` is a `date` column, raw SQL only (pattern 06); index `(workspace_id, date DESC, id DESC)`; `duration_minutes` 1–1440 by CHECK |
| `WeekAttention.of` | `src/modules/analytics/application/week-attention.ts` | reads `byGoal` once; also serves `GET /analytics/dashboard` and `GET /analytics/weeks/{week}/attention`, whose answers must not change |
| `weekAttentionOf`, `mostMinutesFirst` | `src/modules/analytics/domain/week-attention.ts` | the sums and the order of `goals` and `unplannedGoals`; `mostMinutesFirst` is not exported |
| `liveGoalOf`, `AttentionGoalResponseDto` | `src/modules/analytics/contracts/index.ts` | a Goal's live fields without minutes, as `progress` uses them |
| `WeekCalendar.weekAfter`, `weekEndOf` | `src/modules/weeks/application/week-calendar.ts` | the date range of a week; no operation gives its seven dates |
| Fakes of `ContributionRepository` | `create-`, `update-`, `delete-contribution.spec.ts`, `list-contributions.spec.ts`, `get-contribution-total.spec.ts` | implement every port method, so a new one is added there too |
| Mocks of `byGoal` and read counts | `get-week-review.spec.ts`, `get-dashboard.spec.ts`, `week-attention.spec.ts` | assert one minutes read, after the status; they change if that read changes |
| `minutesByGoal` cases | `prisma-contribution-repository.minutes.int-spec.ts` | the closest integration cases: range edges, Goal states, another Workspace |
| `reflections-week-review.e2e-spec.ts`, `openapi.e2e-spec.ts` | `test/` | the first compares whole bodies with `toEqual`, so the new part changes those expectations |
| `packages/api-client` | repository root | regenerated and committed (pattern 07) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the story add an endpoint? | No. It extends `GET /reflections/weeks/{week}`; the week check, errors and authorization stay as they are | D-08-11, D-08-12, dependency spec |
| R2 | Can the day cells come from a second query beside `byGoal`? | Not as it stands. The Unit of Work is READ COMMITTED: a Contribution committed between two statements makes the cells differ from `trackedMinutes`, or brings a Goal that `attention.goals` lacks. Reading the status first does not help a pending week. The cells and the Tracked Time of one answer must come from the rows of one statement; how is for the spec and plan | AC-2, WR-AC-55, epic §12, D-08-05; pattern 01; `apps/api/AGENTS.md` → Queries |
| R3 | What is the day of a Contribution? | Its stored `date`, with no timezone conversion. The range is `weekStart` to before the next Monday, as `byGoal` takes it; `bounds` are instants, for Progress Events only | ADR-006, D76, BR-013 |
| R4 | Where does the order of the Current Plan come from? | `attention.current.goals` is in plan order; no second read of the plan. Its Goals without minutes are left out | `week-attention.ts`, AC-3 |
| R5 | Where does a Goal only in the Original Plan stand? | Outside the plan: the order follows the Current Plan, and does not change with the comparison toggle | epic §5.3 |
| R6 | Is another read of Goals needed? | No. Every Goal with time is in `attention.goals` with its live name, state and Project | `week-attention.ts` |
| R7 | Are Completed and archived Goals included? | Yes, any Goal with time in the week | BR-024, `minutesByGoal` |
| R8 | Are names and states of a finalized week kept? | Not here: live until US-08-10-api stores them | D-08-02 |
| R9 | Does the api apply the limit of eight Goals? | No. It gives every Goal with time; Other goals is a display rule | epic §5.3, WR-AC-57 |
| R10 | Rounded or in hours? | No, whole minutes | BR-024, WR-AC-56 |
| R11 | Is an index or paging needed? | No. The existing index covers the Workspace and the date range; the answer has at most seven values per Goal with time | `schema.prisma`, `apps/api/AGENTS.md` → Queries |
| R12 | Does the read write or lock anything? | No | WR-AC-18, epic §5.3 |
| R13 | Does the confirmation version belong here? | No. The response stays an object that US-08-09-api can extend | D-08-05 |
| R14 | Is there a new module dependency? | Not for the reuse of `WeekAttention.of`. If `reflections` itself calls `contributions`, that is new, has no cycle, and goes into the module map at acceptance | module map |

## Questions for the human

### Q1 [response] — not blocking

- **Question:** In which order do the Goals outside the Current Plan come, and all Goals in a week
  without a plan?
- **Why it matters:** the epic orders only the planned Goals. The order also decides which eight Goals get
  a colour of their own and which fall into Other goals. The story asks to settle it together with the
  Dashboard's Unplanned Attention, whose Goals the api already gives most minutes first, ties by Goal ID.
- **Recommended:** the same order: most minutes in the week first, ties by Goal ID, for the Goals outside
  the plan and for all Goals without a plan. One order everywhere, the Dashboard does not change, and of
  these Goals the ones with most time get their own colour first.

### Q2 [response] — not blocking

- **Question:** What does the new part carry for each Goal and day?
- **Why it matters:** it is the contract of US-08-04-web and US-08-05-web, and what US-08-10-api keeps for a
  finalized week.
- **Recommended:** one list `weeklyAttention` beside `attention` and `progress`. Each item has the live Goal
  fields of a `progress` item (`goalId`, `name`, `completed`, `archived`, `project`) and `days`: always seven
  `{ date, minutes }`, Monday to Sunday, `0` for a day without time. The list is `[]` in a week without
  recorded time. The dates are sent because the web computes no dates of a week (ADR-014), the zeros so
  that it fills no gaps. The Goal fields are also in `attention.goals`; they are repeated so that both web
  views draw from one ordered list, as with `progress`. Totals per day or Goal are not sent: they are sums
  of the cells, and the filter changes them.

## Needs an ADR

None.

## Drift

None.
