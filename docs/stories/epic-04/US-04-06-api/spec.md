---
artifact_type: specification
story: US-04-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T20:20:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/clarification.md, version: 1 }
---

# US-04-06-api — Total the Contributions that match the filters

## Summary

A new protected read, `GET /contributions/total`, returns the applied range, the sum of
`durationMinutes` and the number of entries of every Contribution of the caller's Workspace that
matches the list filters, computed on read. An optional `excludeId` leaves one Contribution out so
Add and Edit can total a day (BR-012, CON-AC-09, D-04-13). Nothing is stored; the list is unchanged.

## Acceptance criteria

- **AC-1** Given the list's filters (`from`, `to`, `projectId`, `goalId`) and more matching rows than
  one list page, when I read the total, then `totalMinutes` is the sum and `count` the number of
  every matching row, and `from`/`to` echo the applied range: the current week's Monday and Sunday
  when neither date is given, `to` alone → `{ from: null, to }`, `from` alone → `{ from, to: null }`,
  both → as given. Rows of finalized weeks and of archived Goals/Projects count (R1). _(FR-023,
  CON-AC-35, D-04-04, D-04-14, C3)_
- **AC-2** Given `from` = `to` (one day), then the answer is that day's total across all Goals. Given
  also `excludeId`, that Contribution is not counted (not in `totalMinutes`, not in `count`); an
  unknown ID, another Workspace's ID or an ID outside the range leaves nothing out and answers `200`,
  never `403`/`404`; `excludeId` is accepted with any range. A malformed `excludeId` is
  `400 validation_failed` with `fieldErrors.excludeId`. _(BR-012, CON-AC-09, D-04-13, C2, D-04-25)_
- **AC-3** Given a Contribution created through `POST /contributions`, then its row changed
  (`duration_minutes` updated) and then deleted directly in the test, then each next read reflects
  the change; no stored aggregate exists. _(CON-AC-30, C1, R6)_
- **AC-4** Given filters that match nothing, then `200 { totalMinutes: 0, count: 0 }` with the applied
  range. This includes a foreign or unknown `goalId`/`projectId` and a `goalId` of another Project
  than `projectId` (plain AND); another Workspace's rows never count. _(D-04-06, ADR-011, NFR-002)_
- **AC-5** Given a malformed `from`/`to` (not a calendar date), a `projectId`/`goalId` that is not a
  UUID, `from` later than `to` (`date_range_order` on `from` and `to`), or an unknown key such as
  `limit` or `cursor`, then `400 validation_failed` with `fieldErrors` for that field and nothing is
  read. _(D-04-02, D-04-25, ADR-008, C3)_
- **AC-6** Given no valid session, then `401` (`session_invalid` / `session_expired`) from
  `SessionGuard`. _(NFR-002, R9)_

## Out of scope

- An "all dates" mode (Q4, D-04-26): with no date the total is the current week.
- The total after the real Edit and Delete (US-04-07-api, US-04-08-api assert it, C1).
- A stored aggregate or index change: the `(workspace_id, date desc, id desc)` index serves the range
  (R6). `totalCount` in the list (ADR-013): the list is unchanged.
- The Goal Details section, range line and 24 h warning: web stories (US-04-10-web, US-04-18-web).
- Client regeneration beyond what the build already generates from OpenAPI.

## Design — api

| Section        | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints      | `GET /api/v1/contributions/total`, `SessionGuard`, `@ApiBearerAuth`, operationId `getContributionTotal`, `200`; declared in `ContributionsController` (a literal path, kept before any future `/:id`). Responses documented: 200, 400, 401 (`ApiErrorBody`). Not a list endpoint under ADR-013 (like `GET /goals/counts`, pattern 10): no `Page<T>`, no cursor.                                                                                                                                                          |
| Request DTO    | `GetContributionTotalQueryDto`: `from?`, `to?` (`@IsOptional @IsCalendarDate @IsDateRangeOrdered`, as the list), `projectId?`, `goalId?`, `excludeId?` (`@IsOptional @IsUUID`). No `limit`/`cursor`: the global `forbidNonWhitelisted` pipe refuses them (`common/validation-pipe.ts`). Shared base: extract `from`/`to`/`projectId`/`goalId` of `ListContributionsQueryDto` into `ContributionFilterQueryDto`; the list DTO extends it with `limit`, `cursor`, the total DTO with `excludeId` (two users, no new rule). |
| Response DTO   | `ContributionTotalResponseDto`: `from: string \| null` (`format: date`), `to: string \| null` (`format: date`), `totalMinutes: integer`, `count: integer`; static `from(result)`. All four always present (`nullable` documented in Swagger).                                                                                                                                                                                                                                                                            |
| Errors         | `400 validation_failed` with `fieldErrors` per field (AC-2, AC-5), `401` (AC-6), through the existing global filter (ADR-008). No `403`, `404`, `409`, `422`: a list-like read (ADR-011). No new error code, no `toApiError` branch.                                                                                                                                                                                                                                                                                     |
| Authorization  | Any signed-in user; Workspace from `CallerWorkspace.of(userId, tx)`, never from input (ADR-011). Every term filters `workspace_id`; foreign IDs in `goalId`, `projectId` or `excludeId` match nothing and exclude nothing.                                                                                                                                                                                                                                                                                               |
| Domain rules   | Owned by `contributions`. Range: both dates absent → `WeekCalendar.currentWeek(workspaceId, tx)` → `weekStart`/`weekEnd`; otherwise the given bounds, the missing one open (D-04-04, D-04-14, ADR-014, ADR-017: no timezone arithmetic here). `projectId`/`goalId` → Goal IDs by `GoalReferences.idsOfProject`, plain AND (D-04-06); `goalIds` `[]` → `{ totalMinutes: 0, count: 0 }` without querying. `excludeId` is a plain `id <>` term. A pure read: no lock, no write; runs in `unitOfWork.run` (pattern 01).      |
| Application    | New `GetContributionTotal` use case (`application/`), `execute({ userId, from, to, projectId, goalId, excludeId }): Promise<{ from, to, totalMinutes, count }>`. The range and Goal ID resolution that `ListContributions` does inline is extracted into one helper in `application/` (e.g. `resolveContributionFilter(...) → { from, to, goalIds }`) used by both; the list's behavior and tests stay unchanged. Registered in `contributions.module.ts` and the controller constructor.                                |
| Persistence    | No schema or migration change. `ContributionRepository.total(filter, tx): Promise<{ totalMinutes: number; count: number }>` with `ContributionTotalFilter { workspaceId, from, to, goalIds, excludeId }`; Prisma adapter: one `$queryRaw` `SELECT COALESCE(SUM(duration_minutes),0), COUNT(*)` on `app.contributions` with the list's terms plus `id <> ${excludeId}::uuid`; `bigint` results converted to `number` (R8).                                                                                                |
| Side effects   | None (a read; no outbox, no email).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Shared vectors | No new mirrored rule: `from`/`to` order and format are the list's. The query DTO test iterates `dateRangeVectors` (`@archipelago/shared/validation-vectors`, ADR-004) as the list DTO test does. `excludeId`/`goalId` UUID checks are server-only.                                                                                                                                                                                                                                                                       |

## Tests (for the plan's matrix)

- Unit: `GetContributionTotal` (default week from a fake calendar, `to` alone, `from` alone, empty
  `goalIds` short-circuit, passes `excludeId`); the extracted helper; the query DTO (`dateRangeVectors`,
  UUID cases, `limit`/`cursor` rejected).
- Integration: `total` of the Prisma adapter against the DB (sum, count, empty → 0/0, `excludeId`, range
  bounds, `goalIds`, another Workspace's rows).
- E2E `GET /contributions/total`: AC-1 to AC-6, including more rows than one page, one day with and
  without `excludeId`, create → update → delete directly → read, current week with a `FakeClock`,
  foreign Workspace, `401`.

## Open points

- The helper's name and file are the plan's choice; the rule is that range and Goal resolution exist
  once.
- Generated client in `packages/api-client` is refreshed by the repository's generation step if the
  plan finds it checked in.
