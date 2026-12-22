---
artifact_type: specification
story: US-06-17-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T09:58:43Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-16T09:58:28Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-17-api — Refuse nested arrays among the Goals of a plan write

## Summary

An item of `goals` that is itself an array is refused at the request DTO with
`400 validation_failed`, `fieldErrors` exactly `goals.<i>: ['nested_validation']`, for the confirm
(`POST`) and the save (`PUT`) of `/focus/plans/{week}` alike. Today it passes and its `goalId` is
`undefined` (context R1, R3). One rule in the shared `WeeklyPlanGoalsRequestDto`; no other answer,
no OpenAPI and no client change.

## Acceptance criteria

- **AC-1** Given `POST /focus/plans/{week}` with `version` 0 and a `goals` item that is an array
  (`[[g]]`, `[[]]`, `[g, [g]]`, `[[g, g]]`, `[[1]]`, `[[null]]`, `[[{}]]`, `[[g], [g]]`; `g` a valid
  Goal object), then `400 validation_failed` and `fieldErrors` has exactly one key per array item,
  `goals.<i>`, each `['nested_validation']`; nothing on `goals` and no deeper path. No plan rows are
  stored. _(BR-019, WF-AC-04, WF-AC-06; D-06-10, D-06-22; C1, C2, C3)_
- **AC-2** Given `PUT /focus/plans/{week}` of a confirmed plan with a valid `version` and such an
  item, then the same `400` and `fieldErrors`, and the stored plan rows are unchanged.
  _(BR-019; D-06-10, D-06-18, D-06-22; C1, C2, C3)_
- **AC-3** Given a `goals` list whose items are not arrays, then the answer is as before: every
  existing case of both DTO specs; of the integration specs in
  `apps/api/src/modules/focus/application/`: `confirm-first-plan.int-spec.ts`,
  `confirm-first-plan.race.int-spec.ts`, `save-plan-changes.int-spec.ts` and
  `save-plan-changes.race.int-spec.ts`; of `focus-plans.e2e-spec.ts`, of
  `focus-plan-save.e2e-spec.ts` and of `openapi.e2e-spec.ts` passes with its expectation unchanged
  (the exact-key `null` item among them); the OpenAPI document and `packages/api-client` do not
  change. _(D-06-22; R2, R4, R7)_

## Out of scope

- Other non-object items (`null`, number, string, `true`): already `goals.<i>: ['nested_validation']`
  (context R2).
- `weeklyPlanVectors` (ADR-004; context R5): the cases are tested beside the DTO. No Shared vectors.
- The `404 goal_not_found` / `500` a client got for the old input (R6): not observed, not changed;
  no web story, no controller change, no error-format change (ADR-008 as is).

## Design — api

| Section        | Content                                                                                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints      | none added or changed: `POST` and `PUT /api/v1/focus/plans/{week}`, session auth and statuses as in US-06-02-api / US-06-07-api                                                     |
| Request DTO    | `WeeklyPlanGoalsRequestDto.goals` in `confirm-weekly-plan.request.dto.ts` gains one `@Transform` (below); `SaveWeeklyPlanRequestDto` inherits it, no own change; all other decorators and bounds stay |
| Response DTO   | none                                                                                                                                                                             |
| Errors         | `400 validation_failed`, `fieldErrors` `goals.<i>` → `['nested_validation']` per array item (ADR-008 format; same code the DTO already gives a `null`, number or string item)     |
| Authorization  | unchanged: the pipe refuses before the controller, a Unit of Work and any Goal lookup (NFR-002; R6, R8)                                                                          |
| Domain rules   | BR-019 shape rule in `presentation/` request validation (D-06-10); module `focus`; no domain, application or controller change                                                    |
| Persistence    | none: no migration, nothing stored on refusal                                                                                                                                    |
| Side effects   | none                                                                                                                                                                             |
| Shared vectors | none (Out of scope)                                                                                                                                                              |

### The rule

`@Transform(fn, { toClassOnly: true })` on `goals`, next to `@Type(() => PlanGoalDto)`: when the
value is an array, `fn` replaces each item that is itself an array with a fresh, distinct
non-object value (a `Symbol`) and leaves every other item as it is. `@ValidateNested({ each: true })`
then reports it as `nestedValidation` at `goals.<i>` (the pipe's snake_case gives
`nested_validation`) instead of recursing into it, exactly as it does for a `null` item. Why the
substitute is distinct and not `null`: `goalIdOf` keys it by itself, so two array items add no
`array_unique` on `goals` (C2); `MaxPlannedAttentionTotal` counts it 0 (R3), so no `max_total`.

Probe, class-validator + class-transformer with the same decorators in a scratch script outside the
tree (2026-12-16): with the transform, `[[g]]`, `[[]]`, `[g, [g]]`, `[[1]]`, `[[null]]`, `[[{}]]`
and `[[g], [g]]` give only `goals.<i>` (`nestedValidation`; `[g, [g]]` gives `goals.1`) and `[null]`
is unchanged; without it, `[[g]]`, `[[]]`, `[g, [g]]` and `[[g], [g]]` pass and `[[1]]`, `[[null]]`,
`[[{}]]` fail at `goals.0.0` / `goals.0.0.<field>`. `@IsObject({ each: true })` is not used
(R4: it adds `goals: ['is_object']`, breaking AC-3). The planner confirms the probe through the
production `createValidationPipe()` in the new unit cases; if the pipe's `whitelist` /
`forbidNonWhitelisted` interplay changes the keys, the AC wording rules and the mechanism changes.

`[g, [g]]`: the valid first item is untouched; only `goals.1` is reported. `[[g, g]]` has one array
item, so one key, `goals.0` (the repeated Goal inside it is no longer inspected).

## Tests (for the matrix)

| AC           | Where                                                                                 | Case                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1         | `confirm-weekly-plan.request.dto.spec.ts`, in `describe('goals: …')` after the null-item test | `it.each` the 8 AC-1 bodies: `Object.keys(fieldErrors)` equals the expected `goals.<i>` list and each value equals `['nested_validation']` (`[[g], [g]]` → `goals.0`, `goals.1`) |
| AC-2         | `save-weekly-plan.request.dto.spec.ts`, same place                                    | the same table, through that spec's helpers (`version` ≥ 1)                                                                                                  |
| AC-1         | `test/focus-plans.e2e-spec.ts`, the `validation (AC-2, AC-6)` table                   | row `an array item` `{ version: 0, goals: [[goalOf(10)]] }` (`plan()` types its items as objects) → key `goals.0`, code `nested_validation`; the existing assertions give `400`, the exact key and `NOTHING` stored |
| AC-2         | `test/focus-plan-save.e2e-spec.ts`, the `validation and session (AC-6)` table         | row `an array item` `{ version: 1, goals: [[entry(u.a, 10)]] }` → `goals.0`, `nested_validation`; the existing assertions compare `planRowsOf` with `before` |
| AC-3         | the two DTO specs (`pnpm test`); the four confirm/save `*.int-spec.ts` of AC-3 (`test:int`); the two e2e specs and `test/openapi.e2e-spec.ts` (`test:e2e`), all run unchanged | no edit to an existing test; a diff of `packages/api-client` is empty                                                                                        |

## Open points

- Exact helper names in the save DTO spec are read by the planner from the file; the case list is
  the same as in the confirm spec.
- `@Transform` placement relative to `@Type`: the probe used `Type` then `Transform` on one
  property; the planner keeps whichever order the production-pipe unit case proves.
- The plan asks for a one-line comment on the `@Transform` saying why the substitute is distinct
  (`goalIdOf`, `array_unique`) (spec-review F2).

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 (blocking) | AC-3 and its Tests row now name the four confirm/save integration specs, run unchanged with `test:int`. |
| F2 (non-blocking) | Text kept (reviewer reproduced it); the code-comment request added under Open points. |
| F3 (non-blocking) | No change: exact values are proven in the DTO unit cases through the production pipe. |
