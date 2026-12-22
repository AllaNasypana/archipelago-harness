---
artifact_type: specification_review
story: US-06-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T17:28:27Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-03-api — Spec review

## Verdict

PASS. Spec v2 fixes the four blocking findings of v1 (F1–F4). The fixes match the code, and they
broke nothing next to them. One judgement call stays open for the human (F6).

## Earlier findings

| #   | v1 severity  | Status   | Evidence in spec v2 / code                                                                                                                                                                                                                                                                                                                                  |
| --- | ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | The Tests section lists `confirm-first-plan.int-spec.ts` as changed. The `beforeEach` now builds the assembler from the real `WeekCalendar` and `GoalReferences`, as the file's `compileGoalsTestModule` / `app.goalReferences` setup (l. 39–48) allows. The cases at l. 66 and l. 109 are named with their new expectations, and every other case is kept. |
| F2  | blocking     | resolved | The openapi row states the new `required` sets of `WeeklyPlanResponseDto` and of the version, row and Project schemas. It also states `getWeeklyPlan` and `listEligibleGoals` (parameters, `200` schema, `400`/`401` → `ApiError`). These replace the old eight-key assertion at l. 1061–1075.                                                              |
| F3  | blocking     | resolved | The decorator form is named, and the openapi row asserts `nullable: true` together with the reference. I checked `@nestjs/swagger` 12.1.1 `schema-object-factory.js` `createNotBuiltInTypeReference`: with `nullable` it emits `type: 'object'`, `nullable` and `allOf: [{ $ref }]`. The spec's claim holds.                                                |
| F4  | blocking     | resolved | The e2e row asserts `Cache-Control: no-store` on `GET /focus/eligible-goals`. The openapi row asserts the `NO_STORE` header on both reads; `getWeekPlanningState` (controller l. 61, openapi e2e l. 95) is the precedent.                                                                                                                                   |
| F5  | non-blocking | resolved | `findActive` now says Active means `archived_at IS NULL`, the same as the list's `active` filter in `prisma-project-repository.ts` l. 74.                                                                                                                                                                                                                   |
| F6  | non-blocking | open     | Not changed, by design (D-06-13 fixes the shape). It is under Open points for the human; see below.                                                                                                                                                                                                                                                         |
| F7  | non-blocking | resolved | The e2e case uses a `weekCaller` with one `Europe/Kyiv` entry and runs both with and without a plan. `weekCaller(app, entries)` in `test/support/week-e2e.ts` supports this.                                                                                                                                                                                |

## Findings

| #   | Severity     | Area         | Spec location             | Finding                                                                                                                                                                                             | Fix                                                                                                                                                       |
| --- | ------------ | ------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F6  | non-blocking | Faithfulness | Open points, first bullet | Under `plan: null` there is no `version`, so ADR-012 Read is met only when a plan exists, and the web must know to send `0`. This shape is the one D-06-13 decided, so it is acceptable as written. | The owner decides at HUMAN_SPEC_APPROVAL. Option (a): keep the shape as written. Option (b): add a top-level `version` that is `0` when there is no plan. |

## Checked

- **Coverage:** every story AC is in the spec, and so are C1–C3, D-06-13, A1 and every Spec-checklist item. AC-6 adds the transport errors. OK.
- **Testability:** each AC has unit, int and e2e rows. The existing tests that the contract change breaks are now listed: `confirm-first-plan.spec.ts`, `confirm-first-plan.int-spec.ts`, `focus-plans.e2e-spec.ts` and `openapi.e2e-spec.ts`. A grep of `ConfirmedPlan`, `WeeklyPlanResponseDto` and `ConfirmFirstPlan` finds no other test that uses them. `StoredPlan` is unchanged, so the repository int-spec is only extended. OK.
- **Context:** in v1 I checked BR-020 (D40, D41), BR-022, WF-AC-05, 14, 29 and 30, ADR-013, D-06-12 and D-06-13 against their sources. In this round I re-checked D-06-13 (`decisions.md` l. 181), ADR-012 Read and One name, and WF-AC-29 and 30. The quotes match. Every Sources quote is either met or listed under Out of scope. OK.
- **Faithfulness:** nothing is invented. F6 goes to the human.
- **Boundaries:** `focus` → `goals` → `projects` only through contracts (`summariesOf`, `eligibleForPlan`, `activeOf`). There are no Prisma types in the DTOs, only the `app` schema is used, and there is no migration. OK.
- **Security:** `SessionGuard` and `CallerWorkspace.of` guard both reads. No Workspace ID comes from the request. Lists filter by `workspace_id` and never answer `403` (ADR-011). Nothing is logged. OK.
- **Contract:** no business rule is mirrored, so no shared vectors are needed. The OpenAPI assertions cover the nullable `plan`, both new operations and the reshaped schemas. OK.
- **Conventions:** ADR-006, 011, 012, 013, 014, 018 and 020 are applied. No new convention. OK.
- **Size and quality:** still one small read story. OK.
- **Risk:** `normal` in both the spec and the story. OK.
