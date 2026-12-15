---
artifact_type: specification_review
story: US-06-07-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-15T20:35:06Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-07-api — Spec review

## Verdict

PASS. Spec v3 applies all three points of the owner's HUMAN_SPEC_APPROVAL comment and keeps
F7 (a). The changes leave the ACs, the design and the test rows consistent, and they raise no
blocking finding.

## Findings

Earlier findings:

- **F1** (blocking, Testability, AC-5; Tests): resolved in v2; still holds in v3.
- **F2** (blocking, Testability, AC-5; race): resolved in v2. In v3 both race plans are
  confirmed by `ConfirmFirstPlan`, so the week rows that `finalize` updates exist.
- **F3** (blocking, Coverage, AC-1; Tests): resolved in v2; still holds in v3.
- **F7** (non-blocking, Tests, Open points): closed; the owner chose (a).

New finding:

- **F8** (non-blocking, Tests; spec location: Tests → Helpers, the int and e2e "retained" rows).
  - The new setup confirms the Goals as Active and then changes them. Two setup details are not
    stated in the spec:
    1. `seedGoals` has no `progress` option. The Goal that will be completed needs
       `insertGoal({ progress: 100 })`, because `CompleteGoal` refuses a Goal below 100.
    2. `seedGoals` puts every Goal in one Project. The Goal whose Project is archived needs its
       own Project, so that the other retained Goals keep an Active Project.
  - Options: (a) leave both details to PLANNING; (b) name them in the spec's Helpers line.

## Owner comment (round 2) — check

- **Point 1: met.**
  - The int order-only row makes two reorders at version 1. Then it makes a substantive save at
    version 1 that sends the order from before the reorders.
  - Expected result: v2, with the positions in that older order.
  - This matches D-06-16 (verified at source) and `positionsAfter` (C3).
- **Point 2: met.**
  - Helpers drop `insertWeek`. A plan is confirmed through `ConfirmFirstPlan` or `POST`, and then
    `finalizeWeek` runs.
  - `finalizeWeek` exists in `test/support/week-fixtures.ts`; it runs `UPDATE … SET finalized_at`
    on an existing week row.
  - The int tests change retained Goals through `archiveGoal`, `completeGoal` and
    `archiveProject` of `compileGoalsTestModule`; all three exist.
  - The e2e tests change them through `POST /goals/{id}/archive`, `/goals/{id}/complete` and
    `/projects/{id}/archive`; all three routes exist.
  - AC-6 and Out of scope follow the new setup.
  - The finalized past-week case moves to int. `FakeClock.set` lets that test confirm a plan on
    `2026-03-09` and then move the clock to `2026-03-18`.
- **Point 3: met.**
  - AC-4: a `version` not equal to the Current one, below it or above it, is `409 stale_write`.
  - Tests: unit (lower and higher), int ("2 on a v1 plan"), e2e (`version: 2` on a v1 plan).
  - This agrees with ADR-012 Write (`version = $2`) and with AC-7.

## Checked

- Coverage: OK.
  - The spec covers story AC-1..AC-5, D-06-16/17/18, C1–C3, A1, A2 and every Spec-checklist
    item.
  - C4 and the module-map and pattern updates are Out of scope; they are done at acceptance.
  - Story AC-5 says "seeded" (D-06-02). D-06-02 at source only says the test sets
    `finalized_at`, and `finalizeWeek` does that.
- Testability: OK. F8 is about setup only. Race cases 1–4, checked in v2, are not affected by the
  new setup.
- Context: OK, no `context_gap`.
  - Re-verified at source in `decisions.md`: D-06-02, D-06-16 and D-06-17 match the packet and
    how AC-2, AC-4, AC-6 and the tests use them.
  - BR-020, BR-022, ADR-012 and D-06-14 were verified in v1.
- Faithfulness: OK. "Above Current" in AC-4 adds no rule: ADR-012 Write treats any mismatch as
  stale.
- Boundaries: OK, unchanged. Only `focus` changes, and the lock order and the no-deadlock
  argument still hold.
- Security: OK, unchanged: `SessionGuard`, `CallerWorkspace.of`, `refOf`, and a plan read by the
  caller's `(workspace_id, week_start)`.
- Contract: OK. `weeklyPlanVectors` is reused, and the OpenAPI drift test is listed.
- Conventions: OK (ADR-006, ADR-008, ADR-011, ADR-012, ADR-014, ADR-016 §1).
- Size and quality: OK. Some AC lines in v3 are longer than the others; this is cosmetic only.
- Risk: `high` matches the story and D-06-01.
