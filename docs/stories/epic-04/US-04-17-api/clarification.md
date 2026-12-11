---
artifact_type: clarification
story: US-04-17-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T07:45:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
---

# US-04-17-api — Clarification

## Questions

### Q1 [scope] — Edit Project and Edit Goal in AC-3 / AC-2 (blocking)

- **Status:** answered
- **Question:** D-02-04 hands EPIC-04 the cross-epic tests of Project Archive, Restore and Edit
  (incl. PRJ-AC-041). Story AC-3 names only Archive and Restore; AC-2 does not name Edit Goal. Do
  Edit Project (`PATCH /projects/:id`) and Edit Goal (`PATCH /goals/:id`) join AC-3 and AC-2?
- **Why it matters:** otherwise PRJ-AC-041 for Contributions is handed to EPIC-04 and delivered by
  no story; EPIC_REVIEW checks hand-offs. Two extra test cases, no code.
- **Recommended:** Yes — AC-2 "Archive, Restore, Complete, Reopen or Edit", AC-3 "Archive,
  Restore or Edit".
- **Answer:** "Add both (Recommended)"
- **Decision:** AC-2 adds Edit Goal; AC-3 adds Edit Project (PRJ-AC-041); this story closes the
  Contributions part of D-02-04.

### Q2 [acceptance] — "Unchanged" means which columns

- **Status:** answered
- **Question:** Is the assertion the whole row (every column, `updated_at` included) and the whole
  `goal_transitions` list, or only the named fields?
- **Why it matters:** decides the snapshot helpers (`contributionRowsOf` lacks `created_at` /
  `updated_at`) and how strong the proof is.
- **Recommended:** Whole rows: Goal row deep-equal plus its `goal_transitions`; every Contribution
  row deep-equal including `version` and `updated_at`.
- **Answer:** "Whole rows (Recommended)"
- **Decision:** Goal row and its `goal_transitions` list, and every Contribution row (all columns, incl. `created_at`, `updated_at`, `version`), are deep-equal before and after.

### Q3 [acceptance] — Open and finalized weeks

- **Status:** answered
- **Question:** GOAL-AC-36 / PRJ-AC-034 speak of finalized Contributions; PRJ-AC-028 and AC-2/AC-3
  of all Contributions. Which weeks must the AC-2/AC-3 tests cover?
- **Why it matters:** with only an open-week entry the finalized wording is untested.
- **Recommended:** Both: one Contribution in an open week and one in a seeded finalized week
  (D-04-10), each asserted unchanged after every transition; after Project Restore the finalized
  one still refuses Edit/Delete with `409 week_finalized` (CON-AC-28) if not already covered.
- **Answer:** "Open + finalized (Recommended)"
- **Decision:** AC-2/AC-3 tests hold one Contribution in an open week and one in a seeded finalized week; after Project Restore the finalized one still gets `409 week_finalized` on Edit/Delete unless already covered.

### Q4 [scope] — Test level and file

- **Status:** answered
- **Question:** Goal/Project transitions are not in `goals` / `projects` `contracts/`, so a
  `contributions` int-spec importing their use cases crosses module boundaries. Which level?
- **Why it matters:** pattern 03 puts HTTP flows in `test/*.e2e-spec.ts`; apps/api/AGENTS.md bars
  importing another module's internals.
- **Recommended:** One e2e file, `apps/api/test/contributions-lifecycle.e2e-spec.ts`, every
  operation over HTTP with existing helpers; no int-spec, no production change.
- **Answer:** "One e2e file (Recommended)"
- **Decision:** One e2e file `apps/api/test/contributions-lifecycle.e2e-spec.ts` over HTTP; no int-spec, no production change; story Notes updated.

### Q5 [authz] — Bystander Workspace

- **Status:** answered
- **Question:** Should the tests also assert that a second Workspace's Goal and Contributions stay
  unchanged by these operations (NFR-002)?
- **Why it matters:** cheap guard that a transition never writes outside its own rows; no AC needs it.
- **Recommended:** Yes, one bystander Workspace with a Goal and a Contribution, compared once per
  AC; no new 403 test (R8).
- **Answer:** "Yes, one bystander (Recommended)"
- **Decision:** One bystander Workspace (Goal + Contribution) snapshot-compared once per AC; no new 403 test.

## Decisions

- C1 (Q1): AC-2 adds Edit Goal, AC-3 adds Edit Project; closes the Contributions part of D-02-04 (PRJ-AC-041).
- C2 (Q2): "Unchanged" = whole-row deep equality (Goal row, its `goal_transitions`, every Contribution row incl. timestamps and `version`).
- C3 (Q3): AC-2/AC-3 cover a Contribution in an open week and one in a seeded finalized week (D-04-10); CON-AC-28 after Project Restore if not already covered.
- C4 (Q4): One HTTP e2e file `apps/api/test/contributions-lifecycle.e2e-spec.ts`; no int-spec; no production code.
- C5 (Q5): One bystander Workspace compared once per AC; no new 403 test.

## Assumptions

- A1 (Q4): The behaviour already holds (R1, R2), so the tests may pass on first run; a test that exposes a defect is fixed in the module owning the written table (R7).

## Out of scope

- Progress Events (EPIC-05 finishes CON-AC-31, D-04-10).
- Finalize action racing a Contribution mutation (EPIC-08).
- New endpoints, DTOs, migrations, error codes, 403 tests.

## Needs an ADR

- None.

## Spec checklist

- AC → scenario table: each operation (Contribution Create/Edit/Delete; Goal Archive/Restore/Complete/Reopen/Edit; Project Archive/Restore/Edit) with its seed and its before/after snapshot.
- Snapshot definition: Goal row (all columns) + `goal_transitions`; Contribution rows (all columns); bystander Workspace rows.
- Seeds: Goal with `progress: 100` for Complete; open week and seeded finalized week; Project archived where Restore needs it.
- Finalized Contribution after Project Restore still `409 week_finalized` (CON-AC-28), or a pointer to the existing test covering it.
- Test file, helpers reused/extended (`contributionRowsOf` with timestamps); no production change; expected first-run pass recorded.

## Story changes

- AC-2 → "Given Archive, Restore, Complete, Reopen or Edit of a Goal, then its Contributions — in open and finalized weeks — are unchanged. _(EPIC-03 GOAL-AC-36, D-03-05)_"
- AC-3 → "Given Archive, Restore or Edit of a Project, then the Contributions of its Goals — in open and finalized weeks — are unchanged, and after Restore a finalized one still cannot be edited or deleted. _(EPIC-02 PRJ-AC-028, PRJ-AC-034, PRJ-AC-041, CON-AC-28, D-02-04)_"
- epic_refs add PRJ-AC-041, CON-AC-28.
- Notes: "Integration tests in this module call…" → "One e2e file, `apps/api/test/contributions-lifecycle.e2e-spec.ts`, drives every operation over HTTP; \"unchanged\" is whole-row equality, and a bystander Workspace is checked too."
