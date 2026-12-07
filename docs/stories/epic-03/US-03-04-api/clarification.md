---
artifact_type: clarification
story: US-03-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T15:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
---

# US-03-04-api — Clarification

## Questions

### Q1 [validation] — Invalid filter value

- **Status:** answered
- **Question:** What does the API answer for an invalid filter value (unknown archive view / `status`, `priority` outside the allowed set, a non-UUID `projectId`)?
- **Why it matters:** epic §3.1 and GOAL-AC-18 leave it as an implementation detail UI, API and tests must share; it fixes the DTO, the e2e tests and binds US-03-05-web and US-03-10-web.
- **Recommended:** `400 validation_failed` with `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 for Projects; the web normalizes the URL, always sends a known value and shows the default for an unknown one.
- **Answer:** "400 validation_failed (Recommended)"
- **Decision:** An invalid filter value is `400 validation_failed` with `fieldErrors.<param>`; recorded as D-03-20.

### Q2 [data] — Project name and archive state per item

- **Status:** answered
- **Answer:** "New batch contract method (Recommended)"
- **Decision:** `projects` gets a new batch contract method (e.g. `ProjectReferences.summariesOf({ projectIds, caller }, tx)`), called once per page; the story spans `goals` and `projects`, so SPECIFICATION raises it to `risk: high` (story Notes).
- **Question:** How does each item get its Project's name and archive state?
- **Why it matters:** module scope and risk of the story, the `projects` contract, and query count against NFR-010 (p95 < 300 ms).
- **Recommended:** a new batch `projects` contract method (e.g. `ProjectReferences.summariesOf({ projectIds, caller }, tx)`), called once per page; the story then touches `projects` and SPECIFICATION raises it to `risk: high`. Not per-item `summaryOf` (up to 100 queries); not a SQL join (D-02-02).

### Q3 [rules] — Active Goal under an archived Project in the default view

- **Status:** answered
- **Answer:** "Yes, Goal's own flag only (Recommended)"
- **Decision:** The archive view filters only the Goal's own flag; recorded as D-03-21.
- **Question:** Does the default (`active`) archive view show a non-archived Goal whose Project is archived?
- **Why it matters:** the SQL predicate of every view, the AC-1 tests and Project Details (US-03-10-web).
- **Recommended:** yes — the archive view filters only the Goal's own flag (epic §3.1, §2.4, BR-009); the item carries `project.archived` so the UI can mark it.

### Q4 [response] — Item shape

- **Status:** answered
- **Answer:** "D-03-17 details shape (Recommended)"
- **Decision:** The item is the D-03-17 details DTO, same as `GET /goals/:id`; recorded as D-03-22.
- **Question:** What is the shape of a list item?
- **Why it matters:** the OpenAPI item schema and the web types; also Overdue (US-03-12) needs `deadline`.
- **Recommended:** the D-03-17 details shape (D-03-15 Goal plus `project: { id, name, archived }`), same DTO as `GET /goals/:id`.

## Decisions

- D-03-20 (Q1): an invalid filter value (unknown archive view or `status`, `priority` outside the set, non-UUID `projectId`) is `400 validation_failed` with `fieldErrors.<param>` (`is_in`, `is_uuid`); the web sends only known values.
- C1 (Q2): Project name and archive state come from one new batch `projects` contract call per page (Workspace-checked, D-02-02); no per-item `summaryOf`, no SQL join. The story touches `projects/contracts` and `projects/application` → `risk: high` at SPECIFICATION.
- D-03-21 (Q3): the archive view filters only the Goal's own archive flag; an active Goal of an archived Project is listed in `active` with `project.archived: true`.
- D-03-22 (Q4): a list item is the D-03-17 Goal details shape, the same DTO as `GET /goals/:id`.

## Assumptions

- A1 (Q2): the batch contract method returns summaries only for Projects of the caller's Workspace; a Goal's Project is always in the same Workspace (BR: Project required, cannot change), so a missing summary is an internal error, as `summaryOf` treats a missing Project today.

## Out of scope

- Per-Project Goal counts for the Projects List (US-03-09-api, D-03-04).
- Overdue reporting (US-03-12-api); the list only returns `deadline` as part of the shape.
- URL normalization and the default view on the page (US-03-04-web, US-03-05-web).
- Any index on `app.goals` (ADR-018 Index: none for the MVP).

## Needs an ADR

- None.

## Spec checklist

- `GET /api/v1/goals`: `SessionGuard`, `401`; Workspace from `CallerWorkspace.of` inside one `UnitOfWork.run` (ADR-011).
- Query DTO: archive-view parameter (name chosen by the spec; not `status`, which is the Goal status filter), `status` (`active`/`completed`), `projectId` (`IsUUID`), `priority` (wire form chosen by the spec, `1`–`3` or `P1`–`P3`), `limit` 1–100 default 100 (`digitsToNumber`), `cursor` (`@IsGoalCursor()`); unknown key, repeated key, invalid value → `400 validation_failed` with `fieldErrors` (D-03-20, pattern §7).
- Archive-view predicate on the Goal's own `archived_at` only (D-03-21); absent view = active (D14).
- Order `priority` asc, `name COLLATE "uk-x-icu"`, `id`; expanded-`OR` keyset on `limit + 1`; `$queryRaw` in `goals/infrastructure/`; goals-owned cursor codec (ADR-013, ADR-018, pattern §10).
- Foreign Goals / foreign `projectId` → empty list, never `403`/`404`, no contract call for an unknown Project (ADR-011, R2).
- New `projects` contract method: name, signature, Workspace check, one query, export from `projects/contracts/index.ts`; module-map update; raise `risk: high` (C1).
- Item = D-03-17 details DTO; envelope `Page<GoalDetailsResponseDto>` via `pageOf`; OpenAPI `ApiError` responses (`400`, `401`) and regenerated client (D-03-22, ADR-008).
- Tests: unit (query DTO, cursor codec, use case), integration (every filter alone and combined, the `uk-x-icu` order row of ADR-018, keyset across pages, the batch contract method), e2e (`401`, `400` per invalid value, foreign Workspace → empty list) (ADR-011 Tests, ADR-018 Consequences).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given no archive view, then only Goals whose own archive flag is off are listed; `archived` lists only archived Goals; `all` lists both. A Goal's Project's archive state never filters it (D-03-21). _(GOAL-AC-14, D14, D-03-21)_
- AC-4 changed to: Given a listed Goal, then the item is the Goal details shape of `GET /goals/:id` (D-03-17): the Goal plus `project: { id, name, archived }`, read through one batch `projects` contract call per page. _(GOAL-AC-12, D-03-22, D-02-02)_
- AC-5 changed to: Given another Workspace's Goals or a `projectId` of another Workspace, then they are never listed (an empty result, never `403`); no valid session is `401`; an invalid filter value is `400 validation_failed` with `fieldErrors.<param>` (D-03-20). _(GOAL-AC-39, GOAL-AC-18, ADR-011)_
- Notes: replace the conditional sentences on the `projects` contract and the invalid-value policy with: "Project name and archive state come through a new batch `projects` contract method (C1); the story spans two modules and SPECIFICATION raises it to `risk: high`. Invalid filter values: D-03-20." Keep the remaining Notes.
