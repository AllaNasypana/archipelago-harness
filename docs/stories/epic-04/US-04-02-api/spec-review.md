---
artifact_type: specification_review
story: US-04-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:17:34Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-02-api — Specification review

## Verdict

PASS. The spec covers every story AC and every clarification decision (C1–C4, A1). It follows
ADR-014, ADR-017, ADR-011 and patterns 01, 07 and 08, and it adds nothing that the rules do not
support. The findings below are for the plan and the tests. None of them blocks.

## Findings

All four findings are non-blocking.

- **F1 · Coverage · AC-5, Endpoints.**
  - Finding: Story AC-4 says "the answers … are sent with `Cache-Control: no-store`". The spec
    narrows this to every `200`. `@Header` does not apply to the bodies that `ApiExceptionFilter`
    writes. Error bodies carry no Workspace data, so the intent (C4, "never in a shared cache")
    still holds.
  - Fix: The plan says that `no-store` is asserted on `200` only and gives the reason in one
    line. It does not add header logic to the filter.
- **F2 · Testability · AC-3.**
  - Finding: For an unknown query parameter the spec gives only `400 validation_failed`.
    Pattern 07 says that unknown keys answer `whitelist_validation`.
  - Fix: The e2e row for an unknown parameter asserts
    `fieldErrors.<param> = [whitelist_validation]`.
- **F3 · Testability · AC-5.**
  - Finding: AC-5 combines three separate checks: `401` on both reads, isolation between two
    Workspaces, and `no-store`.
  - Fix: In the plan's AC → test matrix, each of the three checks gets its own row.
- **F4 · Risk · Request DTO, Open points.**
  - Finding: Moving `IsCalendarDate` to `src/common/` touches `goals`: the import in
    `create-goal.request.dto.ts` and the spec file `goal-field.validators.spec.ts`, which moves.
    No rule or behavior of `goals` changes, so the move does not make the story "span more than
    one backend module", and `risk: normal` stands. The new `max` option is compared lexically.
    That is safe only because the strict `YYYY-MM-DD` pattern is checked first.
  - Fix: The plan limits the `goals` change to the import and the moved spec. The `max` check
    runs only after the format check passes. The existing Deadline tests (`deadlineVectors`)
    stay green.

## Checked

- **Coverage:** OK.
  - Story AC-1 → spec AC-1; AC-2 → AC-2 and AC-3; AC-3 → AC-4; AC-4 → AC-5.
  - C1–C4, A1 and every Spec-checklist item are in the spec.
  - See F1.
- **Testability:** OK.
  - Error and edge cases have their own ACs (AC-3, AC-6).
  - See F2 and F3.
- **Context:** OK.
  - Every quote under Sources is either met by the spec or named Out of scope: CON-AC-07
    (Create), ADR-020 Instants (no `timeZone`), ADR-004 (no vector set), and the D-04-14 hand-off
    (EPIC-09).
  - I opened BR-013, BR-018 (incl. D22), D-04-08, D-04-17, ADR-014 → Today and → Web, and
    CON-AC-06/07/19.
  - The packet quotes them faithfully, and I found no adjacent binding rule that the packet
    lacks.
- **Faithfulness:** OK.
  - `today` comes from `WeekCalendar.today` (D-03-33, D-04-14).
  - The week is calendar Monday…Sunday (BR-018, ADR-017 DST).
  - The `500` for a Workspace with no entry follows D-04-17.
  - Accepting future dates follows C3.
  - Nothing in the spec is invented.
- **Boundaries:** OK.
  - The controller is in `weeks/presentation/`, and `identity` and `workspaces` are used only
    through their contracts (C1, pattern 08).
  - `weekEndOf` is in `weeks/domain/` (ADR-017 Boundary).
  - No `Temporal` type and no Prisma type appears in a DTO.
  - There is no write, no lock and no side effect.
  - The move to `common/` meets the AGENTS rule of two concrete users.
  - There is no module cycle (context R1).
- **Security:** OK.
  - Both routes use `SessionGuard` and `@CurrentPrincipal()`, and the Workspace comes from
    `CallerWorkspace.of` in `UnitOfWork.run` (ADR-011).
  - No Workspace ID is accepted from the request, and nothing is logged.
- **Contract:** OK.
  - The web does not mirror the `date` rule, so no Shared vectors set is needed (C3, ADR-004).
  - The OpenAPI file is regenerated and the drift test is run (pattern 07).
  - `operationId` values follow the camelCase precedent.
- **Conventions:** OK.
  - The spec follows ADR-006 (`YYYY-MM-DD`), ADR-008 (`ApiErrorBody`, `calendar_date`) and
    ADR-017.
  - It invents no new convention.
- **Size and quality:** OK.
  - Two read-only endpoints and one domain function.
  - The spec contains no speculative fields, and the decisions to leave out the finalized state
    and `timeZone` (A1, C2) are justified.
- **Risk:** OK.
  - `normal` matches the story and the backlog: no authentication change, no migration, no
    authorization change.
  - See F4.
