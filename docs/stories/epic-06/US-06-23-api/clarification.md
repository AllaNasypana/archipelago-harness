---
artifact_type: clarification
story: US-06-23-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-19T21:28:40Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
---

# US-06-23-api — Clarification

## Questions

### Q1 [response] — Form of the field

- **Status:** answered
- **Question:** What form does the field take? (a) a boolean `archivedWithProject` beside
  `archived`, `true` only for a Goal archived with its Project; or (b) one nullable value, e.g.
  `archivedBy: "project" | "goal" | null`.
- **Why it matters:** AC-2 "a Goal that is not archived says neither"; D-03-15 keeps `status` and
  `archived` separate. Changes the DTO, OpenAPI schema, tests and the web banner logic.
- **Recommended:** (a). It mirrors the stored column and its CHECK (mark ⇒ archived), adds no enum,
  and with `archived` gives exactly three readings.
- **Answer:** "Boolean archivedWithProject (Recommended)"
- **Decision:** A required boolean `archivedWithProject` beside `archived`; `true` only when the Goal
  was archived with its Project, `false` otherwise (archived on its own, or not archived).

### Q2 [response] — Reads that carry it

- **Status:** answered
- **Question:** Which reads carry it? (a) the Goal details shape (D-03-17): `GET /goals/:id`, the
  `GET /goals` items, and the answers of Edit, Archive, Restore, Complete, Reopen and Progress; or
  (b) `GET /goals/:id` only, as `overdue` (D-03-34). Create's base shape (D-03-15) in neither.
- **Why it matters:** story Notes "Goal Details at least"; D-03-17 makes one details shape. (a)
  changes the `toEqual` bodies of those e2e specs and the list query; (b) touches `GetGoal` and
  `findById` only.
- **Recommended:** (a). One details shape stays one shape (D-03-17); the extra cost is test bodies,
  not logic.
- **Answer:** "Whole Goal details shape (Recommended)"
- **Decision:** The Goal details shape (D-03-17) carries it: `GET /goals/:id`, `GET /goals` items and
  the answers of Edit, Archive, Restore, Complete, Reopen and Progress; Create's base shape
  (D-03-15) does not.

## Decisions

- C1 (Q1): `archivedWithProject: boolean`, required, beside `archived`; three readings: not
  archived (`archived: false`), archived on its own (`true`/`false`), archived with its Project
  (`true`/`true`).
- C2 (Q2): the field is part of the Goal details shape (D-03-17) and so of every response using it;
  Create's base shape (D-03-15) is unchanged.

## Assumptions

- None.

## Out of scope

- Any write, refusal or migration: the mark is stored and maintained by US-06-22-api.
- Contributions rows, `focus` and `analytics` reads (R8).
- Create's response shape (D-03-15).
- The web banner (US-06-23-web).

## Needs an ADR

- None.

## Spec checklist

- `archivedWithProject` in `GoalDetailsResponseDto` (and so `GoalReadResponseDto` and list items),
  its OpenAPI description, and the views and repository projections (`findById`, `list`, the
  details read after each single-Goal mutation) that fill it from `archived_with_project`.
- AC-1…AC-3 with the three readings, including a Goal archived on its own before its Project was
  archived, and the state after Restore Project then Restore Goal.
- Workspace scoping unchanged (ADR-011, NFR-002): 404 / 403 on `GET /goals/:id`, list filtered.
- OpenAPI and `packages/api-client` regenerated; existing e2e `toEqual` bodies of details
  responses gain the field.

## Story changes

- AC-1 changed to: Given a Goal archived together with its Project, when I read it through any
  response with the Goal details shape, then it has `archived: true` and `archivedWithProject: true`.
- AC-2 changed to: Given a Goal archived on its own, before its Project or under an Active Project,
  then it reads `archived: true`, `archivedWithProject: false`; a Goal that is not archived reads
  `archived: false`, `archivedWithProject: false`.
- Notes: "The field and the reads that carry it (Goal Details at least) are settled at
  SPECIFICATION" → "The field is `archivedWithProject: boolean` on the Goal details shape (D-03-17):
  `GET /goals/:id`, `GET /goals` items and the single-Goal mutation answers; Create's base shape is
  unchanged (clarification C1, C2)."
