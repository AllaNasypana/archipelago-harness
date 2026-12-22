---
artifact_type: specification_review
story: US-06-22-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-19T20:45:28Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
---

# US-06-22-api — Spec review

## Verdict

PASS — spec v3 applies the HUMAN_ACCEPTANCE comment: `ProjectLifecycle` now locks the Project
row, then reads the clock once, and the Goal half gets that instant. Every section that changed
agrees with the others and with the code. F3 and F4 stay open for the human.

## Rerun check (spec v2 → v3)

| Changed section | Check                                                                                                                                                                                                                                                                                                                              | Result |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC-3            | "`at` read once, after the Project row is locked; not earlier than a transition committed by a writer that held the lock first". This holds: `archive-goal.ts` and `complete-goal.ts` call `clock.now()` after `lockOfChild`, so a holder's `occurred_at` comes before its commit, and the commit comes before the cascade's lock. | OK     |
| Workflow        | The use case calls `CallerWorkspace.of`, then `ProjectLifecycle`, then `GoalArchiving` with the returned `at`, in one `UnitOfWork.run`. The workflow reads no `Clock`. `Clock` → `SystemClock` is already provided in `ProjectsModule` at base 88a8952.                                                                            | OK     |
| Contract ops    | `ProjectLifecycle.archive` / `restore` run `findForUpdate` → `assertWorkspaceResource` → `clock.now()` → conditional write → re-read on `null`. A `404` or `403` comes before any clock read. The return shape `{ project, changed, at }` matches the unit row.                                                                    | OK     |
| Lock order      | The Project row is locked `FOR UPDATE` first, then the clock is read, then the `UPDATE`, then the Goals. This matches R3 in context.md (Project first, set read after the lock). The deadlock argument holds: every Goal writer takes the Project lock before the Goal.                                                            | OK     |
| Persistence     | `findForUpdate` has `findById`'s shape and the `findForShare` form (`prisma-project-repository.ts`), by ID only. That precedent also locks before the Workspace check, which `ProjectReferences` does as well.                                                                                                                     | OK     |
| Tests           | Every new claim has a row that can observe it: "clock after lock" (int, FakeClock T1 → T2), "lifecycle order" (unit, no clock read on `404` / `403`), "use-case order" (unit, `at` passed on, no `Clock`), and "`findForUpdate`" (int, `FOR SHARE` waits).                                                                         | OK     |

Note for PLANNING, not a finding: in the Restore variant of "clock after lock", no Goal transition can commit under an archived Project, because each one is refused `409`. The holder there only holds `FOR SHARE`, and the row asserts the `restored` instant T2.

## Earlier findings

| #   | Status   | Evidence                                                                                                                                 |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | Resolved at v2. The AC-6 text, the "AC-6: …" rows and the "AC-3: Edit first / own Archive first / Edit after" rows did not change in v3. |
| F2  | resolved | Resolved at v2. The three "AC-5: independence …" rows did not change in v3.                                                              |

## Findings

| #   | Severity     | Area       | Spec location            | Finding                                                                                                                                                                               | Fix                                                                                |
| --- | ------------ | ---------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| F3  | non-blocking | Boundaries | Request / response DTO   | Re-exporting `ProjectIdParamDto` and `ProjectResponseDto` from `projects/contracts` departs from pattern 01, where a workflow owns its DTOs. The spec gives its reason (D-02-10, R2). | Human: accept it, or use copies owned by the workflow under the same schema names. |
| F4  | non-blocking | Tests      | "AC-3: failure part-way" | The test uses the real adapters with one method replaced, as `register-account.int-spec.ts` does, and not the test-only fixtures of pattern 03.                                       | Human: keep the precedent, or follow pattern 03 to the letter.                     |

## Checked

- Coverage: OK. Every story AC, C1–C3 and every Spec-checklist item is still in the spec.
- Testability, Tests: OK. See the rerun check above.
- Context: OK. R3 and R4 in context.md agree with the new order. The checks of v1 at source still hold (BR-009/011/014 D43, D23; PRJ-BR-013; PRJ-AC-025, 032; EPIC-02 §7; D-06-27, D-06-28; ADR-016 §4), and context.md is unchanged at v1.
- Faithfulness: OK. The comment asked for one `at` for the Project and its Goals, read after the lock, and the spec does exactly that. Nothing else was added.
- Boundaries: OK, apart from F3. The `Clock` stays in `projects`, and `goals` → `projects` is still the only edge between the modules.
- Security, Contract, Conventions: OK.
- Size and quality: OK.
- Risk: OK (`high`).
