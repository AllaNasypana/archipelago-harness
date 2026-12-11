---
artifact_type: context
story: US-04-06-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-09T20:03:14Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 28a663ec822b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 0a69a6898118 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 1f3f21fa4547 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: 0a69a6898118 }
---

# US-04-06-api — Context

## Story in one line

A protected, read-only, computed-on-read total (sum of `durationMinutes` and number of entries)
of every Contribution of the caller's Workspace that matches the list filters of US-04-05-api
(`from`, `to`, `projectId`, `goalId`, current week by default), returning the range applied, and
able to leave one Contribution out so Add and Edit can warn when a day passes 24 hours
(BR-012, CON-AC-09, D-04-13). Consumers: the range-and-total line of the list, the Goal Details
section, the daily-total warning of Add (US-04-10-web) and Edit (US-04-18-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### FR-022 — day total

> - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.

#### FR-023

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 — daily total

> The total across Contributions on one calendar day may exceed 24 hours; display a warning, **do not block saving**.

#### §3 Delete — aggregates

> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### §5 — combinable filters

> - Date Range, Project, and Goal filters are combinable.

#### §5 — default range

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### §6 — Create dialog warning

> - If daily aggregate exceeds 24 hours, display a warning but permit Save.

#### §11 — aggregates and scoping

> - Scope Contribution access to the authorized Workspace and Goal/Project hierarchy.

> - Perform mutations and affected aggregate updates consistently; choose transaction/recalculation strategy during implementation.

#### §13 item 5

> 5. Aggregate update mechanism, indexing, and API error-code taxonomy.

#### CON-AC-09

> - **CON-AC-09:** Daily aggregate over 24 hours triggers warning without blocking Save. It applies to Add and to Edit; in Edit the day's total counts the entry with its new values, not its stored ones (owner, 2026-12-08).

#### CON-AC-30

> - **CON-AC-30:** Successful Delete updates affected time aggregates.

#### CON-AC-35

> - **CON-AC-35:** Date Range, Project, and Goal filters are combinable.

### docs/design/README.md

#### EPIC-04 → Range and total

> - **Range and total.** From and To show the current week although the URL has no dates (D15).
>   The line under the filters names the range ("This week · Nov 23 – 29, 2026") and the total
>   time of every row that matches the filters, not only of the rows loaded.

#### EPIC-04 → Daily total over 24 h

> - **Daily total over 24 h** (CON-AC-09) is a warning above the actions that appears as soon as
>   the Date and the Duration give more than 24 hours; it never blocks the save.

#### EPIC-04 → From Goal Details

> - **From Goal Details.** The Contributions section shows the total time and the number of
>   entries, the five newest entries (Date, Duration, Note) with no row actions, and a link to
>   the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`): only
>   To means everything up to that day, so the list shows every Contribution of the Goal and the
>   line under the filters says "Up to Nov 28, 2026".

### docs/stories/epic-04/decisions.md

#### D-04-02

> - **Decision:** A From later than To is not applied: both date fields are marked, one message
>   under them ("From can't be later than To."), the URL and the rows keep the last valid range and
>   no request is sent; a URL opened with such a pair shows the same message and a block instead of
>   rows. The api refuses the pair too. The rule is implemented on both sides, so it has shared
>   validation vectors (ADR-004), written by US-04-05-api.

#### D-04-04

> - **Decision:** The Contributions section of Goal Details links to
>   `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day,
>   so the list shows every Contribution of the Goal and the line under the filters says "Up to
>   <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-06

> - **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId`
>   whose Goal is in another Project than `projectId` answers `200` with an empty page
>   (`items: []`, `nextCursor: null`), the same as a foreign or unknown `goalId`; it is not a
>   validation error and the Goal filter is not cleared by the api.

#### D-04-13

> - **Decision:** The warning when a day's total exceeds 24 hours (CON-AC-09, BR-012) is shown in
>   Edit Contribution too, not only in Add. In Edit the day's total counts the edited entry with its
>   new values and not its stored ones, so the day's total read (US-04-06-api) can leave out one
>   Contribution. The Edit dialog shows the warning in its own web story, US-04-18-web, which
>   depends on that read and extends the Edit dialog (US-04-07-web) with the warning of Add
>   (US-04-10-web). It never blocks the save.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and
>   the limit of "not in the future") and the current week are the date and the week in the
>   timezone of the current week, as ADR-014 and the delivered US-03-11-api already do.

#### D-04-25

> - **Decision:** The api does not normalize or ignore a malformed query value of the Contributions
>   list: a `from` / `to` that is not a calendar date, a `projectId` / `goalId` that is not a UUID,
>   a `limit` outside 1–100 or an undecodable `cursor` is `400 validation_failed` with
>   `fieldErrors` for that field, as the Goals list does (api pattern 07). "Handle invalid or
>   inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never
>   sends an invalid value. Closes the rest of EPIC-04 §13 question 2.

#### D-04-26

> - **Decision:** The Contributions section of Goal Details asks for its total time and number of
>   entries with `goalId` and `to=<today>` and no `from`, the same range as its link to the list
>   (D-04-04), so the section and the list it links to agree. The total (US-04-06-api) has no "all
>   dates" mode: with no date it is the current week, as the list.

### docs/adr/ADR-013-pagination.md

#### Decision — totalCount

> An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

#### Consequences — a total is a filter

> - A list that later needs a total or a jump to a date gets a filter (a date range), not offset
>   paging.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> No endpoint accepts a Workspace ID from the URL, query or body.

#### Decision — lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-005-id-strategy.md

#### Consequences — UUID in DTOs

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

## Existing code

| What                                                                                                                                                                                                                                  | Where                                                                                                                                                 | Use                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ListContributions` — current-week default via `WeekCalendar.currentWeek` (`weekStart`/`weekEnd`), `projectId`/`goalId` → `goalIds` via `GoalReferences.idsOfProject` (plain AND, D-04-06), early empty return when `goalIds` is `[]` | `apps/api/src/modules/contributions/application/list-contributions.ts`                                                                                | reuse the same filter resolution (extract only if both use it, apps/api/AGENTS.md "two concrete use cases"); do not duplicate the week arithmetic                                |
| `ListContributionsQueryDto` — `from`/`to` `@IsCalendarDate` + `@IsDateRangeOrdered` (`date_range_order`, D-04-02), `projectId`/`goalId` `@IsUUID`; `limit`, `cursor`                                                                  | `apps/api/src/modules/contributions/presentation/list-contributions.query.dto.ts`, `date-range.validator.ts`, `src/common/calendar-date.validator.ts` | same filter validators for the total's query; a total takes no `limit`/`cursor` (whitelist → `400`)                                                                              |
| `dateRangeVectors` (written by US-04-05-api)                                                                                                                                                                                          | `packages/shared/src/validation-vectors/date-range.ts`                                                                                                | iterate in the new query DTO test (ADR-004); no new vector set unless a new mirrored rule appears                                                                                |
| `ContributionRepository.list` / `ContributionListFilter` — `$queryRaw` terms `workspace_id`, `date >= from`, `date <= to`, `goal_id = ANY(goalIds)`                                                                                   | `apps/api/src/modules/contributions/application/contribution-repository.ts`, `infrastructure/prisma-contribution-repository.ts`                       | add a sum/count method on the same terms (plus the left-out ID); index `contributions_workspace_id_date_id_idx` `(workspace_id, date desc, id desc)` already serves a date range |
| `ContributionsController` with `SessionGuard`, `@CurrentPrincipal()`, the shared `toApiError` mapping (D-04-20)                                                                                                                       | `apps/api/src/modules/contributions/presentation/contributions.controller.ts`                                                                         | add the read here; route order matters if it is a sub-path of `/contributions` (e.g. a literal path before any future `/:id`)                                                    |
| `WeekCalendar.currentWeek`, `WeekStatus.finalizedOf`                                                                                                                                                                                  | `apps/api/src/modules/weeks/contracts/index.ts`                                                                                                       | `currentWeek` for the default range; the total needs no finalized read                                                                                                           |
| `GET /goals/counts` → `{ items }` with no cursor                                                                                                                                                                                      | `apps/api/src/modules/goals/` (pattern 10, US-03-09-api)                                                                                              | precedent for an aggregate read model that is not a list endpoint under ADR-013                                                                                                  |
| e2e and fixtures                                                                                                                                                                                                                      | `apps/api/test/contributions-list.e2e-spec.ts`, `test/support/project-fixtures.ts` (`createUserWithWorkspace()`, UTC timezone from `2000-01-03`)      | the model for the total's e2e (`401`, `400`, foreign Workspace, current week with a `FakeClock`)                                                                                 |

## Answered by the repository

| #   | Question                                                                                      | Answer                                                                                                                                                      | Source                                 |
| --- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| R1  | Do rows of a finalized week or of an archived Goal/Project count?                             | Yes: every Contribution that matches the filters counts; the list shows such rows too                                                                       | AC-1, FR-023, `ListContributions`      |
| R2  | A foreign or unknown `goalId`/`projectId`, or a `goalId` of another Project than `projectId`? | `200` with 0 minutes and 0 entries; never `403`/`404`                                                                                                       | D-04-06, ADR-011 lists, AC-4           |
| R3  | Malformed `from`/`to`/`projectId`/`goalId`, or `from` > `to`?                                 | `400 validation_failed` with `fieldErrors` (`date_range_order` for the pair)                                                                                | D-04-02, D-04-25, ADR-008              |
| R4  | No date given?                                                                                | The current week of the Workspace from `weeks` (`currentWeek`); the response says which range was applied                                                   | epic §5, D-04-14, ADR-014 Web, ADR-017 |
| R5  | Only `to` (or only `from`)?                                                                   | Valid; the other bound is open; the applied range keeps the missing bound as absent                                                                         | D-04-04                                |
| R6  | Stored aggregate or computed on read?                                                         | Computed on read in one query; nothing to update on Create/Edit/Delete, which is what makes AC-3 hold                                                       | story Notes, epic §11, §13 item 5      |
| R7  | Locks or a transaction?                                                                       | A read; it runs in `unitOfWork.run` like the list (contract reads take `tx`), takes no lock and writes nothing                                              | pattern 01, `ListContributions`        |
| R8  | Sum type                                                                                      | PostgreSQL `SUM(int)` is `bigint` (Prisma `BigInt`); the adapter converts to `number` (a Workspace cannot reach 2^53 minutes); 0 rows → `SUM` is `NULL` → 0 | code                                   |
| R9  | No valid session?                                                                             | `401` (`session_invalid` / `session_expired`) by `SessionGuard`                                                                                             | AC-4, pattern 08                       |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** AC-3 says the next total reflects a Contribution that was created, edited or
  deleted, but Edit (US-04-07-api) and Delete (US-04-08-api) are not delivered (module map:
  "Edit, Delete: later EPIC-04 stories"). How is AC-3 proven here?
- **Why it matters:** decides the test rows for AC-3 and whether this story waits for two
  later stories.
- **Recommended:** create through `POST /contributions`, then change and delete the row directly
  in an integration/e2e test (`duration_minutes` updated, row deleted) and read the total again;
  this proves computed-on-read (R6). US-04-07-api and US-04-08-api each assert the total after
  their own mutation (CON-AC-30).

### Q2 [validation] — blocking

- **Question:** The "one Contribution to leave out" of AC-2 (D-04-13): name, format and what an
  unknown, foreign or out-of-range ID does; does it require `from = to`?
- **Why it matters:** defines the query DTO, its `400` cases and the authorization rows of the
  tests (ADR-011 has two answers: lists never `403`, a resource by ID is `404`/`403`).
- **Recommended:** an optional `excludeId` (UUID, `@IsUUID`, malformed → `400 validation_failed`
  with `fieldErrors.excludeId`, as D-04-25). It is a plain AND filter ("and not this ID"), so an
  unknown or foreign ID, or one outside the range, excludes nothing and is never `403`/`404`
  (ADR-011 lists and searches). No `from = to` requirement: no source limits it, and the web
  sends one date for the daily warning.

### Q3 [response] — non-blocking

- **Question:** Its own endpoint or part of the list response, and the response shape?
- **Why it matters:** ADR-013 lets a list envelope add only `totalCount`, and only when the epic
  shows a count; a minutes total inside `Page<T>` would go beyond it, and it would be recomputed
  on every Load More page. The story leaves the choice to SPECIFICATION.
- **Recommended:** its own read, `GET /contributions/total` (operationId e.g.
  `getContributionTotal`), same filters plus `excludeId`, no `limit`/`cursor`; `200`
  `{ from: string | null, to: string | null, totalMinutes: integer, count: integer }` where
  `from`/`to` are the applied range (the current week's Monday and Sunday when no date was
  given). Not a list endpoint under ADR-013, like `GET /goals/counts` (pattern 10). The count is
  shown by Goal Details (design README → From Goal Details).

### Q4 [scope] — non-blocking

- **Question:** Goal Details shows the total of every Contribution of the Goal, but with no date
  the total is the current week. Which range does Goal Details send?
- **Why it matters:** if the section needs "all dates", the api needs a mode with no range; that
  is a new rule no source has.
- **Recommended:** `goalId` with `to=<today>` (the api's today, D-04-16) and no `from`, the same
  range as its link (D-04-04), so the section and the list it links to agree; no "all dates"
  mode in the api.

## Needs an ADR

None. The read follows ADR-011, ADR-013 (not a list endpoint), ADR-014 and ADR-008.

## Drift

- `BRD D15 vs epic §5, BR-013 (v1.7)` — D15 says the current week is "Mon–Sun, profile timezone";
  the epic says "in that week's fixed timezone, BR-018". Settled by D-04-14 and BR-013 v1.7: the
  current week in the timezone of the current week (the `weeks` contract). D15 is not quoted.
- `PRD` — adds nothing beyond BR-012 (CT-08); not quoted.
