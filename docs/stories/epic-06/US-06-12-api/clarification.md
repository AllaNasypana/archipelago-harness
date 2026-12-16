---
artifact_type: clarification
story: US-06-12-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T11:19:40Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
---

# US-06-12-api — Clarification

## Questions

### Q1 [acceptance] — Operations checked against a finalized week

- **Status:** answered
- **Question:** In AC-4, does "none of these operations" mean only the Contribution operations, or
  every operation of AC-1…AC-3 against a plan whose week is finalized?
- **Why it matters:** Sets how many finalized cases the tests have and how the week is made.
- **Recommended:** Every operation, one case each, run at W + 1 after W (with v1 and v2) is
  finalized; a Contribution write in W itself is refused `409 week_finalized`. PRJ-AC-034,
  PRJ-AC-041, GOAL-AC-36, WF-AC-28 and BR-029 all name finalized history.
- **Answer:** "Усі операції (Recommended)"
- **Decision:** Every operation of AC-1…AC-4 has one case against a finalized week W that holds v1
  and v2. The operations run at W + 1 and succeed; a Contribution add, edit or delete in W is
  refused `409 week_finalized`. After each one W's plan is unchanged.

### Q2 [scope] — Test level and overlap

- **Status:** answered
- **Question:** One new e2e file that drives every operation over HTTP, or int tests on the use
  cases? Should it re-prove what other tests already show?
- **Why it matters:** The test level, the file and the overlap with US-06-11-api AC-6 and
  US-06-05-api AC-3.
- **Recommended:** One new `test/focus-plan-independence.e2e-spec.ts`, modelled on US-05-05-api's;
  it re-proves the open-week Contribution and priority cases over HTTP and leaves existing tests.
- **Answer:** "Один e2e-файл (Recommended)"
- **Decision:** One new `test/focus-plan-independence.e2e-spec.ts`. Projects and Goals are seeded
  with fixtures; the plan, its v2 and every operation go through HTTP, including the open-week
  Contribution and priority cases. Existing tests stay as they are.

### Q3 [data] — What "unchanged" compares

- **Status:** answered
- **Question:** What does "every stored version is unchanged" compare?
- **Why it matters:** `planRowsOf` leaves out `id` and `created_at`, so a delete and re-insert with
  equal values would pass.
- **Recommended:** A new fixture `planFullRowsOf` with whole rows of the four plan tables, the
  stored parts of the plan read and History bodies, and one bystander Workspace per AC.
- **Answer:** "Повні рядки + відповіді (Recommended)"
- **Decision:** A new fixture `planFullRowsOf(workspaceId)` in `weekly-plan-fixtures.ts` returns
  whole rows of the four plan tables, deep-equal before and after each operation. The plan read
  and History bodies keep `version`, numbers, `confirmedAt`, Goal IDs, Planned Attention and order;
  only live flags change. One bystander Workspace's plan rows are compared per AC.

### Q4 [acceptance] — Proof of WF-AC-19

- **Status:** answered
- **Question:** Should the story also prove that no endpoint edits or deletes a version?
- **Why it matters:** Adds an OpenAPI assertion and `PATCH`/`DELETE` probes; no AC states it today.
- **Recommended:** Yes, both checks, as decided at US-05-05-api Q1.
- **Answer:** "OpenAPI + запити (Recommended)"
- **Decision:** In the OpenAPI document paths under `/focus/plans` offer only `get`, `post` and
  `put`, and `…/versions` only `get`. `PATCH` and `DELETE` on `/focus/plans/{week}/versions/…`
  answer `404 route_not_found` and leave the plan rows equal. Stated as a new AC-5.

### Q5 [rules] — Expected after a priority change

- **Status:** answered
- **Question:** For AC-1 (new priority) and AC-2 (Goal edit), should the test also assert that
  Expected does change, not only that versions do not?
- **Why it matters:** PRJ-AC-021, FR-014 and FR-031 say recommendations update; US-06-05-api AC-3
  proved this only with SQL updates.
- **Recommended:** Yes: read Expected before and after the `PATCH`.
- **Answer:** "Так, перевіряти (Recommended)"
- **Decision:** A `PATCH` of a Project's or a Goal's priority changes the values of
  `GET /focus/expected-attention`, while the plan rows stay equal.

## Decisions

- C1 (Q1): every operation of AC-1…AC-4 is also checked against a finalized week.
- C2 (Q2): one new e2e file over HTTP; existing tests are not changed.
- C3 (Q3): "unchanged" means whole rows, stored parts of the response bodies and a bystander
  Workspace.
- C4 (Q4): no endpoint edits or deletes a version, proven by OpenAPI and by probes (AC-5).
- C5 (Q5): a priority change moves Expected and nothing stored.

## Assumptions

- None.

## Out of scope

- New endpoints, DTOs, errors, migrations or shared validation vectors.
- Changes to the tests of US-06-05-api and US-06-11-api.
- Finalization itself and Reflection data (EPIC-08).

## Needs an ADR

- None.

## Spec checklist

- The operations per AC, each in an open week and against a finalized week W from W + 1.
- How W is made: confirm v1 and save v2 while W is current, move the clock to W + 1, sign in
  again, then `finalizeWeek(W)`.
- Contribution add, edit and delete in finalized W: `409 week_finalized`, plan rows equal.
- `planFullRowsOf`: the four tables, whole rows; the stored and live fields of the plan read and
  History; the bystander Workspace.
- Expected before and after: it moves on a priority change and stays on a progress update. The
  plan needs at least two Focus Goals, so that a priority change can move a share.
- Restore order when both are archived: Project, then Goal (BR-011).
- AC-5: the OpenAPI methods and the `404 route_not_found` probes; read pattern 07 of
  `apps/api/docs/patterns/`.

## Story changes

- AC-1 and AC-2: added that a new priority moves Expected only.
- AC-4: "none of these operations" became "no operation of AC-1…AC-4", and a Contribution write in
  the finalized week is refused.
- AC-5 added: no endpoint edits or deletes a stored version (WF-AC-19).
- `brd_refs`: BR-015 added. Notes: one e2e file over HTTP.
