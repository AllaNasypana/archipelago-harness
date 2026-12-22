---
artifact_type: clarification
story: US-06-26-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T21:00:57Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
---

# US-06-26-api — Clarification

## Questions

### Q1 [nfr] — Per-Goal queries with up to 100 Goals

- **Status:** answered
- **Question:** With up to 100 Goals, the confirm and the save run one `refOf` query per Goal, then `lockForPlan` runs one `FOR SHARE` query per Project and one per Goal — about 200–300 sequential queries in a transaction that already holds the week lock; Expected Attention runs one `refOf` per Goal (about 100). Batch them in this story?
- **Why it matters:** `apps/api/AGENTS.md` → Data access ("none per item of a list") and root §5.2 → Performance. Batching changes the `goals` and `projects` application contracts (`GoalReferences`, `ProjectReferences`, two repositories), so the story is no longer module `focus` only.
- **Recommended:** (a) batch in this story: a `refsOf` for many Goals and `lockForPlan` locking the distinct Projects, then the Goals, each in one `FOR SHARE` statement in ascending ID; the lock order and the refusal order stay as they are.
- **Answer:** "(a) У цій сторі (раджу)"
- **Decision:** This story batches the per-Goal reads and locks: the Goals of a plan write and of an Expected Attention request are read in one query, and `lockForPlan` locks the distinct Projects in one `FOR SHARE` statement, then the Goals in one, both in ascending ID. The 404/403 of the first unknown or foreign Goal in request order (ADR-011), the lock order (Projects before Goals) and the refusal order do not change. The story now also changes the `goals` and `projects` application contracts and repositories.

### Q2 [acceptance] — Which Goal counts are proven over HTTP

- **Status:** answered
- **Question:** AC-2 and AC-3 ask for "6 or 100" Goals over HTTP. Seed 100 Goals in one e2e per endpoint (confirm, save, Expected), or prove 100 once per endpoint and leave 6 to the DTO unit tests?
- **Why it matters:** root §5.2 → Tests: each case once, at the lowest level; 100 Goals need 100 seeded rows per e2e.
- **Recommended:** 100 over HTTP for confirm, save and Expected (it proves the query string of 100 IDs and the query count of Q1 end to end); 6 and 101 only in the DTO and domain unit tests through the vectors and `planLimitsRefusalOf`; 0 stays where it is.
- **Answer:** "100 через HTTP (раджу)"
- **Decision:** One e2e with 100 Goals for each of confirm, save and Expected Attention; 6 and 101 Goals are proven only in the DTO and domain unit tests (the vectors, `planLimitsRefusalOf`); the existing 0-Goal cases stay where they are.

### Q3 [ux] — The hints under the Goal Select and the upper limit

- **Status:** answered
- **Question:** Raised by the owner at the close, not asked: do the information lines under the Goal Select of the plan form name the upper limit?
- **Why it matters:** It binds US-06-26-web (AC-4 "the hint shown at the limit names 100", the counter "of 5") and the mockup texts; nothing in this api story depends on it.
- **Answer:** "так підтверджу і заміни інформаційні бокси під селектом для вибору цілец так щоб там не був вказаний верхній ліміт"
- **Decision:** The hints under the Goal Select do not state the upper limit; recorded as D-06-38 for US-06-26-web. No change to this story.

## Decisions

- C1 (Q1): the reads and locks of a plan's Goals are batched in this story (one read for the Goals, one `FOR SHARE` statement for the distinct Projects, one for the Goals, ascending ID); no query per Goal on confirm, save or Expected Attention. Refusal order, lock order and error codes unchanged.
- C2 (Q2): 100 Goals over HTTP once per endpoint (confirm, save, Expected Attention); 6 and 101 only in unit tests; the old "six Goals" e2e cases are replaced, not deleted.
- D-06-38 (Q3): the hints under the Goal Select do not name the upper limit — recorded in the epic's decisions.md; delivered by US-06-26-web.

## Assumptions

## Out of scope

- The single-Goal locks of Contributions (`lockForNew`, `lockForExisting`): not touched.
- Web: the plan form, the BFF query and the texts, including the hints of D-06-38 (US-06-26-web).
- Error codes and texts, authorization, Workspace scoping, the migration: none changes (context R1, R2, R8).

## Needs an ADR

- None.

## Spec checklist

- `MAX_FOCUS_GOALS` 5 → 100 and its comment; the three DTOs that read it (confirm, save, Expected Attention query); error codes unchanged (D-06-10, D-06-15 with the count of D-06-37).
- OpenAPI `maxItems: 100` in the three places and the regenerated client.
- `weeklyPlanVectors.goals`: accept 1, 6, 100; reject 0 (`[]` kept), 101, a repeated Goal; `plannedAttention` and `total` unchanged, no `total` entry of more than 5 Goals (context R5).
- The batched contracts (C1): the many-Goal read in `goals` with the 404/403 of the first unknown or foreign Goal in request order; `lockForPlan` with one `FOR SHARE` statement for the distinct Projects and one for the Goals, ascending ID, Projects first; which `projects` contract and repositories change; the query count of confirm, save and Expected Attention independent of the number of Goals.
- The existing race and lock int-specs that keep proving the lock order; the tests of `DONE` stories that are replaced (context → Existing code, last rows).
- 100 `goalId` keys in a query string reach the DTO as a 100-item array (context R6), proven by the Expected Attention e2e.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given a current or future week, when I confirm a first plan or save a new version with 100 distinct eligible Goals (each Planned Attention 1), then it is stored, and the number of queries does not grow with the number of Goals; with 0 or 101 Goals the answer is `400 validation_failed` and nothing is stored or changed. _(BR-019; FR-028, FR-030; WF-AC-04; C1, C2)_
- AC-3 changed to: Given a request for Expected Attention, when it names 100 distinct Goal IDs, then each Goal gets its recommendation, read without a query per Goal; with 0 or 101 IDs the answer is `400 validation_failed`. _(FR-031; WF-AC-33; D-06-15; C1, C2)_
- Notes: "module `focus`" becomes "module `focus`; the batched reads and locks also change the application contracts and repositories of `goals` and `projects` (C1)"; the sentence "For SPECIFICATION: a plan read, write or Expected Attention request of 100 Goals must not cost a query per Goal …" becomes the decision C1; the list of tests that change also names `confirm-first-plan.spec.ts`, `save-plan-changes.spec.ts`, `focus-expected-attention.e2e-spec.ts` and `openapi.e2e-spec.ts`.
