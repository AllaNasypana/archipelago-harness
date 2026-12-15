---
artifact_type: specification_review
story: US-05-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T14:14:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-03-api — Spec review

## Verdict

PASS. Spec v2 fixes all three blocking findings of v1, and nothing new blocks. The F4 race window
remains an owner decision.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Testability | AC-1–AC-3, AC-6 | AC-6 now defines "nothing is written" as a snapshot. AC-1, AC-2 and AC-3 refer to it, and a seeded week row stays as seeded. | — |
| F2 | blocking, **resolved** | Coverage | AC-7, Tests | PRG-AC-28 (a)–(d) are each observable and each has a named lifecycle int test; (d) also has an e2e test. Restore Project leaving the Goal `version` matches the code: `setArchivedAt` updates `app.projects` only. | — |
| F3 | blocking, **resolved** | Testability | Tests → changed / e2e | The claim is corrected, and it matches the code. The 422 e2e test (l. 252) asserts `weekRowsOf = []`; the stale cases (l. 274–316) do not. A new e2e test covers `409 stale_write` with no week row. | — |
| F4 | non-blocking, open (owner) | Faithfulness (C1 under a race) | Open points | Steps 4–6 judge the unlocked load. A Complete or Archive Goal that commits between the load and step 7 makes a request with an older `version` answer `stale_write`, and one with the stored value answer `goal_progress_unchanged`, instead of the state's code. Nothing is half-applied. `update-goal.ts` has the same window, since it pre-checks the version before its write. | Owner: **A**, keep it as stated (the spec's choice), or **B**, read the Goal `FOR UPDATE` after `lockOfChild` (new port method). |
| F5 | non-blocking, **resolved** | Tests | Changed unit tests | The stale and unchanged cases (`it.each` l. 385, l. 402) now assert the four steps in order before the throw. The other three steps are a new not-run list. | — |
| F6 | non-blocking | Testability | AC-1, AC-2, AC-7 (c) | Three stated halves have no named test: "with the old `version` → `stale_write`" after Reopen (AC-1) and after Restore Goal (AC-7 c), and "Archiving a Project changes neither the Goal's `status`, `archived` nor `version`" (AC-2). The tests implied by AC-7 (b) cover AC-2 only if the Project is archived through `archiveProject`, not seeded. | PLANNING names each in the AC → test matrix. The AC-7 (b) test archives through the use case and asserts the Goal row is unchanged. |
| F7 | non-blocking | Tests | `goals-test-module.ts` | `GoalsTestApp` has no `WeekLock` today, so adding `updateGoalProgress` also wires `WeekLock` (and the `Clock`). | Plan detail. |

## Checked

- **Coverage:** OK.
  - Story AC-1–4 map to spec AC-1–5 and AC-7.
  - C1 and C2 are covered.
  - Every Spec-checklist item is covered: step and lock table, error table, multi-state pairs, guard and re-read, `WeekFinalizedError`, AC-6 rollback, races in both orders, changed US-05-02 tests, Swagger and client.
- **Testability:** OK; F6 is for the plan. Every refusal has its own AC and a test level.
- **Context:** OK.
  - Re-verified BR-009 (BRD l. 195), BR-010 (l. 199), PRG-AC-28 (EPIC-05 l. 200), the ADR-012 "State transitions" bullet and D-02-17. Each quote matches its source.
  - Round 1 already verified BR-011, D-03-25, ADR-014, §2.3 rule 4 and C14.
  - No binding neighbour is missing.
- **Faithfulness:** OK, except F4. Nothing is added beyond the story, C1, C2 and R1–R12.
- **Boundaries:** OK.
  - Everything stays in `goals`.
  - `weeks` and `projects` are used only through `contracts/`; `WeekFinalizedError` is exported from `weeks/contracts/index.ts`.
  - No `workflows/` change and no Prisma type in a DTO.
- **Security:** OK. `SessionGuard` and ADR-011 403/404 come first and are unchanged. No new log call.
- **Contract:** OK. The Swagger `409` lists the codes in C1 order, and the client is regenerated. There is no new input rule, so no vectors.
- **Conventions:** OK. Uses ADR-008, ADR-012, ADR-014, ADR-016 §4 and pattern 01 (conditional write plus re-read; a blocking state wins). No convention is invented.
- **Size and quality:** OK. Still small, no code, no copied rule text.
- **Risk:** OK. `normal`, as in the story and D-05-01 item 3.
- **Code claims checked:**
  - `GoalCompletedError`, `GoalArchivedError`, `GoalProjectArchivedError` and `GoalProgressUnchangedError` exist (`errors.ts`).
  - The `transition()` guards: Complete needs `progress = 100`, so C2 holds.
  - `assertOpen` inserts the week row in the caller's `tx` (rollback holds).
  - `reopenGoal`, `restoreGoal`, `archiveGoal` and `completeGoal` are in `GoalsTestApp`; `restoreProject` and `archiveProject` are in `ProjectsTestApp`.
  - `insertWeek`, `finalizeWeek`, `weekRowsOf`, `progressEventsOf`, `seedStatusGoal` and `waitsForLock` exist.
  - `cleanIdentity` → `deleteProgressEventsOf`; no `TRUNCATE`.
- **Races (AC-5):** OK.
  - Lock order is week share → Project `FOR SHARE` → Goal row, so there is no cycle with Archive or Complete Goal (Project share → Goal row) or with Archive Project (Project row).
  - Under `READ COMMITTED` the loser re-evaluates on the committed row, which gives the C2 outcomes in both orders.
