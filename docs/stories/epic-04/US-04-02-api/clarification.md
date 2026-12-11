---
artifact_type: clarification
story: US-04-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T11:13:42Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
---

# US-04-02-api — Clarification

## Questions

### Q1 [dependencies] — May `weeks` get a controller that imports `identity` and `workspaces`?

- **Status:** answered
- **Question:** The two reads need `SessionGuard` (`identity`) and `CallerWorkspace`
  (`workspaces`). ADR-014 says `weeks` "depends on no other domain module". May `weeks` get a
  `presentation/` controller that imports `IdentityModule` and `WorkspacesModule`?
- **Why it matters:** where the endpoint, its DTOs and its e2e test live; the module map's `weeks`
  row and dependency list; whether an ADR-014 amendment is needed before SPECIFICATION.
- **Recommended:** Yes, controller in `weeks/presentation/`. Every protected module depends on
  these two foundational modules (pattern 08, ADR-011); ADR-014 guards against `weeks` importing
  its dependents; no cycle (context R1). Module map updated at acceptance.
- **Answer:** "Yes, in weeks (Recommended)"
- **Decision:** The controller lives in `weeks/presentation/`; `WeeksModule` imports
  `IdentityModule` and `WorkspacesModule`; no ADR amendment; the module map's `weeks` row is
  updated at acceptance.

### Q2 [response] — Routes and fields; is `timeZone` in the answer?

- **Status:** answered
- **Question:** What are the routes and the fields? Should the answer carry the week's `timeZone`?
- **Why it matters:** the OpenAPI contract consumed by US-04-20-web, US-04-13-web, US-04-19-web.
- **Recommended:** `GET /api/v1/weeks/today` → `{ today, weekStart, weekEnd }`;
  `GET /api/v1/weeks/of?date=YYYY-MM-DD` → `{ weekStart, weekEnd }`; all `YYYY-MM-DD`; no
  `timeZone` (no consumer reads it; root AGENTS §5).
- **Answer:** "No timeZone (Recommended)"
- **Decision:** `GET /api/v1/weeks/today` → `{ today, weekStart, weekEnd }`;
  `GET /api/v1/weeks/of?date=YYYY-MM-DD` → `{ weekStart, weekEnd }`; all three `YYYY-MM-DD`;
  no `timeZone` field.

### Q3 [validation] — Accepted `date` values and the year-9999 bound

- **Status:** answered
- **Question:** Which `date` values does the week read accept? The week of 9999-12-27…31 ends in
  year 10000, outside the `YYYY-MM-DD` wire format.
- **Why it matters:** the DTO rule, its `fieldErrors` code and the unit vectors (AC-2).
- **Recommended:** Deadline's `calendar_date` rule (0001–9999), plus: a date whose week ends after
  9999-12-31 is refused. Future dates accepted. No shared vector set (web does not mirror it).
- **Answer:** "Refuse, code calendar_date (Recommended)"
- **Decision:** `date` must be a real Gregorian date in 0001-01-01…9999-12-26; anything else
  (malformed, impossible, or 9999-12-27…31) is `400 validation_failed` with
  `fieldErrors.date = [calendar_date]`. Future dates are accepted. No shared vector set; unit
  tests reuse `deadlineVectors` and add the 9999-12-26 / 9999-12-27 edge.

### Q4 [nfr] — `Cache-Control: no-store` on both reads?

- **Status:** answered
- **Question:** Should both reads answer with `Cache-Control: no-store`?
- **Why it matters:** "today" depends on the clock and the caller; US-04-20-web AC-4 requires it
  never be in a shared cache.
- **Recommended:** Yes, declared in OpenAPI like the `account` and `auth` controllers.
- **Answer:** "Yes, no-store on both (Recommended)"
- **Decision:** Both reads send `Cache-Control: no-store`, declared as a response header in
  OpenAPI.

## Decisions

- C1 (Q1): Controller in `weeks/presentation/`; `WeeksModule` imports `IdentityModule` and
  `WorkspacesModule`; ADR-014's "depends on no other domain module" is read as "never imports its
  dependents"; module map updated at acceptance.
- C2 (Q2): `GET /api/v1/weeks/today` → `{ today, weekStart, weekEnd }`;
  `GET /api/v1/weeks/of?date=YYYY-MM-DD` → `{ weekStart, weekEnd }`; no `timeZone`.
- C3 (Q3): `date` accepted in 0001-01-01…9999-12-26, future included; otherwise
  `400 validation_failed`, `fieldErrors.date = [calendar_date]`.
- C4 (Q4): `Cache-Control: no-store` on both reads, in OpenAPI.

## Assumptions

- A1 (R12): Whether the week's finalized state is in the answer is left to SPECIFICATION (story
  Notes); no consumer named in the story needs it from these reads.

## Out of scope

- A `timeZone` field (a later story adds it when it formats an instant in the week's zone).
- Creating a week row or taking the week lock (read-only, context R5).
- A shared validation-vector set (the web does not mirror the `date` rule).
- Timezone-change boundary behaviour (EPIC-09, D-04-14 hand-off).

## Needs an ADR

- None.

## Spec checklist

- Two `GET` endpoints under `/api/v1/weeks`, protected by `SessionGuard`, `@CurrentPrincipal()`;
  Workspace via `CallerWorkspace.of` inside a short `UnitOfWork.run` (ADR-011).
- Response DTOs (`YYYY-MM-DD` strings) and the query DTO for `date` with the C3 rule; where
  `IsCalendarDate` lives (moved to `src/common/` as its second user, or a `weeks` equivalent).
- Domain: "last day" of a week (Monday + 6) in `weeks/domain/` (ADR-017 Boundary); today via
  `WeekCalendar.today`, week via `WeekCalendar.weekOf`.
- Errors: `401` (SessionGuard), `400 validation_failed`, `500` for a Workspace with no timezone
  entry; one `ApiError` schema in OpenAPI.
- `Cache-Control: no-store` header on both, in OpenAPI; regenerated `packages/api-client`.
- `WeeksModule` imports; module map `weeks` row update at acceptance.
- Tests: unit (fake Clock, zones west/east of UTC around Monday 00:00, a DST week, the 9999 edge,
  `deadlineVectors`); e2e with `createE2eApp({ clock })`, two Workspaces with different histories
  (AC-4), a second history entry written by the test.

## Story changes

- AC-2 changed to: Given a local date, when the web asks for its week, then the answer is that
  week's first and last day; a date that is not a valid calendar date in 0001-01-01…9999-12-26 is
  `400 validation_failed` (`calendar_date`); a future date is accepted. _(BR-018, CON-AC-19,
  epic §6 cross-week state)_
- AC-4 changed to: Given no valid session, then the answer is `401`; the answers carry only the
  caller's Workspace data and are sent with `Cache-Control: no-store`. _(NFR-002, ADR-011)_
- Notes: add "Routes: `GET /api/v1/weeks/today` → `{ today, weekStart, weekEnd }`,
  `GET /api/v1/weeks/of?date=` → `{ weekStart, weekEnd }`; no `timeZone`. The controller lives in
  `weeks/presentation/` and imports `identity` and `workspaces` (CLARIFICATION Q1)."
