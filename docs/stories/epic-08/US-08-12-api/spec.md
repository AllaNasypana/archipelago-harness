---
artifact_type: specification
story: US-08-12-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T21:50:29Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-26T21:49:56Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-12-api — Say in the planning state whether Reflection reviews the week

## Summary

`GET /focus/planning-state?week=<Monday>` gets one more required boolean, `reviewable` (C1): whether
Reflection reviews that week. US-08-12-web reads it, so that Weekly Focus never links to a week
Reflection does not have. The endpoint stays read-only.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Tests: new row "Domain rules: one read of each, past week" through `GetWeekPlanningState`; the sentence after the table no longer calls the rule covered and says what the two existing tests observe |

F2 and F3 are non-blocking and change nothing here: F2 is the human's decision, F3 is for the plan.

## Acceptance criteria

- **AC-1** Given a past week from the first week of use on, finalized or not, when its planning state
  is read, then `reviewable` is `true`. This includes the first week of use itself once it is past.
  _(story AC-1, C1, BR-028, A2, D03, WR-AC-02)_
- **AC-2** Given the current week (also when it is the first week of use), a future week, or a past
  week before the first week of use, when its planning state is read, then the answer is `200` with
  `reviewable: false`. _(story AC-2, C1, D01, BR-028, D61, WR-AC-48)_
- **AC-3** Given any week, then the body holds the fields it held before plus `reviewable`, and no
  other; the existing fields, `finalized` among them, keep their values. _(C1, context R5, R7)_

## Out of scope

| Item | Reason |
| --- | --- |
| The link of the past-week banner and its texts (§11 EPIC-06, design README → EPIC-06 → Past weeks, D-08-06) | US-08-12-web |
| Reflection endpoints and their URL rules (FR-040, D60, D-08-10, D-08-12) | unchanged; the planning state takes no status names and no `week_not_reviewable` |
| The Dashboard's `finalization` (D69, EPIC-07 §5) | unchanged |
| Refusing a week before the first week of use | Weekly Focus opens past weeks without a limit and stays `200` (BR-020 D40, FR-032, context R6) |
| Contributions dated before the first week of use (D61) | no Contribution is read or changed |
| The first week of use in the response | context R5 |
| Any file of `apps/web` | `toState` in `apps/web/src/lib/api/get-week-planning-state.ts` builds its result field by field, so the new one is ignored (R8) |

## Design — api

### Endpoints

| Method and path | Auth | Success | Change |
| --- | --- | --- | --- |
| `GET /api/v1/focus/planning-state` | `SessionGuard`, as now | `200`, `Cache-Control: no-store` | one response field; `operationId` `getWeekPlanningState` unchanged |

### Request DTO

Unchanged: `WeekPlanningStateQueryDto` (`week`).

### Response DTO

| Field | Type | Notes |
| --- | --- | --- |
| `reviewable` | boolean, required, not nullable | new in `WeekPlanningStateResponseDto`, beside `finalized` (C1) |

Contract first (AGENTS.md §3.11): `pnpm --filter @archipelago/api openapi:generate`;
`packages/api-client/openapi.json` and `src/generated` are committed together.

### Errors

No new or changed error (context R10): `400 validation_failed`, the `401` session codes and
`500 internal_error` for a Workspace without a timezone entry stay as they are. No `403` or `404`.

### Authorization

Unchanged. The Workspace comes from the caller (`CallerWorkspace.of`, ADR-011), and the history that
decides `reviewable` is that Workspace's (NFR-002).

### Domain rules

| Rule | Owner and place |
| --- | --- |
| `reviewable` = `kind` is `past` and `weekStart` >= the first week of use (`firstWeekOf`, the earliest timezone entry, A2); independent of `finalized` (R2) | `weeks`: `WeekCalendar.positionOf` computes it, and `WeekPosition` gets `reviewable: boolean` |
| `reviewable`, `kind` and `currentWeekStart` come from the same history read and the same `Clock` read (ADR-006, R3), so one answer cannot contradict itself at a week boundary | `positionOf`; no `pastWeek` or `relativeWeek` call beside it |
| It is `true` exactly for the weeks `WeekCalendar.pastWeek` returns, which is what `ReviewableWeek.of` (`reflections`) accepts (BR-028, D-08-12) | `focus` takes it from the `weeks` contract and does not import `reflections` (R4); the web derives nothing (EPIC-08 §4, ADR-014 → Web) |
| "Past" keeps the meaning of `kind`: before the current week of the owning timezone (R9, BR-018 D48, ADR-014 Amendment) | `weeks` |

- `GetWeekPlanningState` returns it through the existing spread of the position; `WeekPlanningState`
  gets the field. The first week of use is not added to `WeekPosition` (R5).
- The other callers of `positionOf` (`WeeklyPlanAssembler`, `GetCarryForward`, `ConfirmFirstPlan`,
  `SavePlanChanges`) read named fields of the position, so their answers do not change.
- In `positionOf` the call of `todayOf` stays ahead of `firstWeekOf`, so an empty history fails with
  the same "no timezone entry" error as now (`todayOf` and `firstWeekOf` in
  `modules/weeks/domain/week.ts`).

### Persistence

None: no model, migration, lock or write.

### Side effects

None: no outbox event, email or log line.

### Shared vectors

None: no input rule.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: the week before the current one; the first week of use, past | unit | `positionOf` answers `reviewable: true` |
| AC-2: current week; future week; the week before the first week of use; the first week of use while current | unit | `positionOf` answers `reviewable: false` |
| AC-2: the clock moves into the next week | unit | the same Monday turns from `false` to `true` together with `kind` `past` |
| AC-1, AC-2: first week of use with more than one timezone entry, the earliest not listed first | unit | the earliest `effectiveFromWeek` is the boundary |
| AC-1, AC-2: agreement with Reflection | unit | for the weeks of the rows above, `reviewable` is `true` exactly when `pastWeek` is not `null` |
| AC-1: finalized past week | unit | `GetWeekPlanningState` answers `finalized: true` and `reviewable: true` |
| Domain rules: one read of each, past week | unit | `GetWeekPlanningState`, asked for a past week from the first week of use, answers `kind: past` and `reviewable: true` after exactly one history read and exactly one `Clock` read in the whole call |
| AC-1, AC-2, AC-3: over HTTP | e2e | `200` with exactly the field list plus `reviewable`: `true` for a past week from the first week of use, `false` for the week before it (history passed to `weekCaller`) and for the current week |
| AC-3: contract | e2e | the OpenAPI schema lists `reviewable` as a required boolean |

No existing test covers the one-read rule for a past week: "runs in one read-only transaction and writes
no history (AC-1)" in `get-week-planning-state.spec.ts` and "reads the history once, of that Workspace, in
the caller transaction (AC-1)" in `week-calendar.spec.ts` count the history read of the current week only,
and neither counts the `Clock` read. The unchanged failure without
a timezone entry is covered by "rejects when the Workspace has no timezone entry (AC-6)" in
`week-calendar.spec.ts` and "answers 500 internal_error, creating no week row, without a timezone
entry (AC-6)" in `test/focus-planning-state.e2e-spec.ts`.

## Open points

- Risk stays `normal`: the change touches `weeks` and `focus`, and D-08-01 names this story as
  `normal`.
- At `HUMAN_ACCEPTANCE` the `weeks` row (`positionOf`) and the `focus` row (planning state) of
  `docs/architecture/module-map.md` should mention `reviewable`.
