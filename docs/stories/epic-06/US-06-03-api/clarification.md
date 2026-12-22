---
artifact_type: clarification
story: US-06-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T17:45:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
---

# US-06-03-api — Clarification

## Questions

### Q1 [response] — No Confirmed Plan answer

- **Status:** answered
- **Question:** What does `GET /focus/plans/{week}` answer for a week with No Confirmed Plan?
- **Why it matters:** the web's empty state, the OpenAPI schema and every test of AC-1.
- **Recommended:** `200` with `{ weekStart, timeZone, plan: … | null }`: the BRD calls No
  Confirmed Plan a state, not an error (Glossary, WF-12); `404` would be an error for a normal
  state.
- **Answer:** "200 with plan: null (Recommended)"
- **Decision:** `200 { weekStart, timeZone, plan: null }` for No Confirmed Plan (D-06-13).

### Q2 [response] — One shape for confirm and read

- **Status:** answered
- **Question:** Does `POST /focus/plans/{week}` answer with the read's extended shape (D-06-12 as
  written), or does the read get its own DTO extending `WeeklyPlanResponseDto` while the confirm
  keeps its current answer?
- **Why it matters:** whether this story changes US-06-02-api code and tests, and what the web gets
  after Confirm.
- **Recommended:** one shape for both: the confirm answers with the read's DTO; the confirm's e2e
  gains the new keys.
- **Answer:** "One shape for both (Recommended)"
- **Decision:** the confirm answers with the read's DTO (plan present); this story changes the
  US-06-02-api response and its e2e (D-06-13).

### Q3 [response] — `timeZone` in the plan read

- **Status:** answered
- **Question:** Does the plan read carry the week's `timeZone`, or does the web take it from
  `GET /focus/planning-state`?
- **Why it matters:** AC-2 "server time with the week's timezone"; ADR-020: an instant without a
  timezone from the server is a contract gap.
- **Recommended:** carry `timeZone` (from `WeekCalendar.weekOf`).
- **Answer:** "Carry timeZone (Recommended)"
- **Decision:** the plan DTO carries `timeZone` (IANA) from `WeekCalendar.weekOf`, also when
  `plan` is `null`.

### Q4 [response] — Goal row fields

- **Status:** answered
- **Question:** What does each plan row carry beyond `goalId` and `plannedAttention`?
- **Why it matters:** AC-3 ("its row says which") and the read view's badges.
- **Recommended:** `name`, `completed`, `archived`, `project { id, name, archived }` read live via
  `GoalReferences.summariesOf`; no priorities, no computed warning flag.
- **Answer:** "Live names and state flags (Recommended)"
- **Decision:** row = `goalId`, `plannedAttention` (stored), `name`, `completed`, `archived`,
  `project { id, name, archived }` (live); no priorities, no warning flag.

### Q5 [scope] — The eligible Goals read (AC-4)

- **Status:** answered
- **Question:** A new `focus` read, or the Goals List with new filters? Its order? Its fields?
- **Why it matters:** `GET /goals` lacks an archived-Project filter and the Project priority and is
  paged at 50 (D-03-39).
- **Recommended:** a new `GET /focus/eligible-goals` through a new `goals` contract method;
  unpaged per ADR-013 (`Page`, default 100); items `{ goalId, name, priority, project { id, name,
  priority } }`; order Goal `priority`, name `uk-x-icu`, `id`.
- **Answer:** "New focus read (Recommended)"
- **Decision:** as recommended; the Goals List (`GET /goals`) is unchanged.

## Decisions

- D-06-13 (Q1, Q2): `200` with `plan: null` for No Confirmed Plan; the confirm and later plan
  writes answer with the read's DTO — recorded in the epic's decisions.md.
- C1 (Q3): the plan DTO carries the week's `timeZone` (IANA, `WeekCalendar.weekOf`).
- C2 (Q4): each plan row carries the stored `plannedAttention` and the live `name`, `completed`,
  `archived`, `project { id, name, archived }`; no priority, no warning flag.
- C3 (Q5): `GET /focus/eligible-goals`, unpaged `Page` envelope (limit 100, `nextCursor`), items
  `{ goalId, name, priority, project { id, name, priority } }`, order Goal `priority`, name
  `uk-x-icu`, `id` (ADR-018); data through a new `goals` contract method (which asks `projects`
  for Active Projects with priority).

## Assumptions

- A1 (Q5): the eligible read does not exclude Goals already in the week's plan (R11: the web hides
  chosen ones) and takes no `week` parameter.

## Out of scope

- Version History, Edit / Save Changes, reorder, Expected Attention (later EPIC-06 stories).
- Changes to `GET /goals` (EPIC-03 Goals List).

## Needs an ADR

- None.

## Spec checklist

- `GET /focus/plans/{week}`: auth, `WeeklyPlanParamsDto` validation (`400`), `Cache-Control:
  no-store`, one `UnitOfWork.run`, no week row / plan / version created (`weekOf`, never
  `assertOpen`).
- Response DTO `{ weekStart, timeZone, plan | null }`; `plan` = `version`, `originalVersion`,
  `confirmedAt` (ISO UTC), `goals[]` in `position` order, `totalPlannedAttention`, `unallocated`,
  `needsReview`; row fields per C2.
- `POST /focus/plans/{week}` switched to the same DTO; its unit/e2e tests updated.
- Live state via `GoalReferences.summariesOf` (Completed, archived, archived Project) with the
  stored allocation unchanged.
- `GET /focus/eligible-goals`: new `goals` contract method, Active + non-archived Goal of an
  Active Project; fields, order, `Page` envelope, keyset cursor per C3.
- Workspace isolation: another Workspace's plan reads as `plan: null`; eligible list empty for
  another Workspace's Goals (ADR-011 tests).
- OpenAPI updated and the api-client regenerated.

## Story changes

- AC-1 changed to: Given a week without a confirmed plan — past, current or future — when I read
  it, then the answer is `200` with the week, its timezone and no plan (No Confirmed Plan), no
  Original Plan exists and the read creates nothing.
- AC-2 appended: the first confirm answers with this same shape (D-06-13).
- AC-4 changed to: Given my Goals, when I read the eligible Goals, then only Active, non-archived
  Goals of Active Projects are listed, each with its Project and both priorities, ordered by Goal
  priority, name, id.
- Notes: "Whether the eligible Goals are a new read or the Goals List with filters is settled at
  SPECIFICATION." replaced with "The eligible Goals are a new `focus` read; the Goals List is
  unchanged (C3)."
- `epic_refs` gains D-06-12, D-06-13.
