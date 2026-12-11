---
artifact_type: clarification
story: US-04-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T20:55:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
---

# US-04-03-api — Clarification

## Questions

### Q1 [dependencies] — A `weeks` operation for the boundaries of a local date

- **Status:** answered
- **Question:** AC-2 needs the start and end instants of a local date in its week's timezone. The
  `weeks` contract has no such operation (only `today`, `weekOf`, `startHistory`), and ADR-017
  forbids timezone arithmetic outside `weeks`. May this story add one operation to `weeks` — "the
  boundaries of a local date as instants" (`{ start, end }`, `Date`s, start of day per the ADR-017
  DST rule, timezone from `weekOf` incl. the D-04-17 fallback)?
- **Why it matters:** the story then changes two modules (`weeks` contract + domain, `goals`);
  without it the historical check cannot be built inside the rules.
- **Recommended:** Yes, in this story; record it at acceptance in the module map's `weeks` line
  (refinement of ADR-014's "boundaries" row, no ADR amendment).
- **Answer:** "Yes, note in module map (Recommended)"
- **Decision:** This story adds one `weeks` contract operation, the boundaries of a local date as
  instants `{ start, end }`; noted in the module map's `weeks` line at acceptance, no ADR change.

### Q2 [rules] — Which test decides "before Goal creation"

- **Status:** answered
- **Question:** "Before Goal creation" compares a local date with the instant `goals.created_at`.
  Which test decides it?
- **Why it matters:** the creation day in another timezone than the date's week would need a second
  lookup; DB vs `Clock` time can differ by milliseconds.
- **Recommended:** compare instants only: the date is pre-creation when its day end ≤
  `created_at` (waiver); otherwise the history is replayed from `created_at`, so the creation day
  itself is checked historically. `created_at` stays an audit default; tests set it explicitly.
- **Answer:** "Compare instants (Recommended)"
- **Decision:** Pre-creation (waiver) iff the date's day end ≤ `goals.created_at`; otherwise the history is replayed from `created_at` (Active, not archived) over `[max(day start, created_at), day end)`.

### Q3 [errors] — Precedence and codes of the reasons

- **Status:** answered
- **Question:** Precedence and codes of the reasons.
- **Why it matters:** CON-AC-27 fixes only Project before Goal; Create and Edit map them to
  statuses.
- **Recommended:** Project archived → Goal archived → Goal Completed (create only) → not active on
  this date. Reuse `409 project_archived`, `409 goal_archived`; new `409 goal_completed` and
  `422 goal_not_active_on_date`. The contract throws domain errors with a `code`; callers map them.
- **Answer:** "Recommended order/codes"
- **Decision:** Order Project archived → Goal archived → Goal Completed (create only) → not active on date; codes `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `422 goal_not_active_on_date` (D-04-20).

### Q4 [concurrency] — How AC-5 is proven

- **Status:** answered
- **Question:** Is AC-5 proven by an integration race test per pair (Archive Project, Archive Goal,
  Complete Goal vs the check holding its locks)?
- **Why it matters:** sets the test matrix; AC-5 says "waits or is seen".
- **Recommended:** Yes: one `*.int-spec.ts` with a held transaction for each of the three,
  following `goal-status-race.ts`.
- **Answer:** "3 race int tests (Recommended)"
- **Decision:** One `*.int-spec.ts` after `goal-status-race.ts`: a held transaction for Archive Project, Archive Goal and Complete Goal each against the check; the competing change waits or is seen.

### Q5 [response] — What the contract returns on acceptance

- **Status:** answered
- **Question:** What does the contract return on acceptance?
- **Why it matters:** Create's response shows the Goal and its Project; a second read would repeat
  the lock and checks.
- **Recommended:** a small read model `{ goalId, projectId }` (names only if US-04-04-api needs
  them); method shape (one with a mode or two) is SPECIFICATION's.
- **Answer:** "{ goalId, projectId } (Recommended)"
- **Decision:** On acceptance the contract returns `{ goalId, projectId }`; method shape is SPECIFICATION's; names only if US-04-04-api needs them (then added there).

## Decisions

- C1 (Q1): `weeks` gains "the boundaries of a local date as instants" (`{ start, end }`, `Date`s,
  half-open, start of day per ADR-017, timezone of the date's week via `weekOf` incl. D-04-17);
  `goals` calls it. Module map `weeks` line updated at acceptance; ADR-014 unchanged.
- C2 (Q2): "before creation" compares instants: day end ≤ `created_at` → waiver; else replay
  from `created_at` over `[max(day start, created_at), day end)`. `created_at` stays a DB audit
  default (ADR-006); tests set it explicitly.
- D-04-20 (Q3): reason precedence and codes — recorded in the epic's decisions.md.
- C3 (Q4): AC-5 is proven by three race integration tests (Archive Project, Archive Goal,
  Complete Goal) in one `*.int-spec.ts` following `goal-status-race.ts`.
- C4 (Q5): acceptance returns `{ goalId, projectId }`.

## Assumptions

- A1 (Q2): a Goal is Active and not archived from `created_at` until its first transition; the
  `goal_transitions` rows are complete for every Goal (R1).

## Out of scope

- Week finalization, future-date, duration and note checks, and locking the weeks (callers,
  D-04-12 item 3).
- Any HTTP endpoint; mapping domain errors to statuses (each caller's `presentation/`).
- Goal and Project names in the result (US-04-04-api decides if needed).
- Project archive history (BR-014 D23).

## Needs an ADR

- None.

## Spec checklist

- `weeks` contract: the boundaries of a local date as instants (`YYYY-MM-DD` in, `{ start, end }`
  `Date`s out, half-open, ADR-017 start of day, timezone of the date's week incl. D-04-17), domain
  function + unit tests incl. a DST day.
- `goals` contract (first in `goals/contracts/`, exported from `GoalsModule`): input (caller,
  `goalId`, date, create vs change), steps in lock order R7 (Goal unlocked → `lockOfChild` Project
  `FOR SHARE` → Goal `FOR SHARE` → history read), `404`/`403` via `assertWorkspaceResource`.
- Current-state rules per mode and their precedence (D-04-20); historical replay over
  `goal_transitions` with the pre-creation test of C2 and the half-open day (R10).
- Domain errors with codes (D-04-20); result `{ goalId, projectId }`.
- Tests: unit for the replay/precedence; integration for each AC incl. other-Workspace `403`,
  unknown `404`, transitions at day boundaries, pre-creation; the three race tests (C3). Fixture
  that sets `created_at` and inserts transitions.

## Story changes

- AC-2: "Given a date whose day ends after the Goal's `created_at`, then the date is accepted only
  if the Goal was Active and not archived during at least part of `[max(day start, created_at),
  day end)` (half-open, the date's week timezone), from its lifecycle history; else
  `goal_not_active_on_date`; only the Goal's own history is read, never a Project archive period."
- AC-3: "Given a date whose day ends at or before the Goal's `created_at`, then the historical
  check is waived and only the current checks of AC-1 apply."
- AC-1: append "Precedence and codes: D-04-20."
- Notes: add "Adds one `weeks` contract operation, the boundaries of a local date as instants
  (C1; module map `weeks` line at acceptance). Returns `{ goalId, projectId }`." and replace
  "Reason codes and the date → instants mapping are SPECIFICATION's" with "Reason codes: D-04-20."
