---
id: US-06-26-api
epic: EPIC-06
layer: api
title: Accept a plan of up to 100 Goals
risk: normal
depends_on: US-06-25-api
brd_refs: [BR-019, FR-028, FR-030, FR-031]
epic_refs: [WF-AC-04, WF-AC-07, WF-AC-33, D-06-10, D-06-15, D-06-34, D-06-37]
version: 2
---

# US-06-26-api — Accept a plan of up to 100 Goals

**As** a user planning my week **I want** a plan to take as many distinct Goals as its total
allows **so that** the limit of five no longer stops me (BR-019, D46).

- **AC-1** Given the Goals of a plan, when the `focus/domain` check of the plan limits runs, then
  0 Goals or 101 Goals are refused and 1, 6 and 100 distinct Goals with a total up to 100 are
  accepted; a total of 101 is still refused. _(BR-019; WF-AC-04, 07; D-06-34, D-06-37)_
- **AC-2** Given a current or future week, when I confirm a first plan or save a new version with
  100 distinct eligible Goals (each Planned Attention 1), then it is stored, and the number of
  queries does not grow with the number of Goals; with 0 or 101 Goals the answer is
  `400 validation_failed` and nothing is stored or changed. _(BR-019; FR-028, FR-030; WF-AC-04;
  C1, C2)_
- **AC-3** Given a request for Expected Attention, when it names 100 distinct Goal IDs, then each
  Goal gets its recommendation, read without a query per Goal; with 0 or 101 IDs the answer is
  `400 validation_failed`. _(FR-031; WF-AC-33; D-06-15; C1, C2)_
- **AC-4** Given the OpenAPI document and the generated client, then the plan confirm and save
  bodies and the Expected Attention query state at least 1 and at most 100 Goals, and the client
  is regenerated from it. _(BR-019; AGENTS.md §3 rule 11)_
- **AC-5** Given the shared vectors `weeklyPlanVectors.goals`, then they accept 1, 6 and 100
  distinct Goals and refuse 0, 101 and a repeated Goal, and the request DTO tests run them; the
  `total` set keeps its bound (100 accepted, 101 refused). _(BR-019; ADR-004; D-06-37)_

Notes: module `focus`; the batched reads and locks also change the application contracts and
repositories of `goals` and `projects` (C1). One constant moves: `MAX_FOCUS_GOALS` in `focus/domain/weekly-plan.ts` (5 →
100), read by `planLimitsRefusalOf` (US-06-25-api), the plan-write DTO (`WeeklyPlanGoalsRequestDto`,
confirm and save) and `ExpectedAttentionQueryDto`; their `maxItems` reach OpenAPI in three places.
The database has no cap on the number of rows of a plan (checked: only `position >= 1` and
`planned_attention BETWEEN 1 AND 100`), so no migration. Distinct Goals, each Planned Attention
1–100 and the total ≤ 100 stay as they are; the DTO stays the first line and the error codes and
texts do not change (D-06-10, D-06-34). `DONE` stories whose tests change, not edited: US-06-02-api
(`focus-plans.e2e-spec.ts` "six Goals"), US-06-02/07/17-api (both request DTO specs, which run the
vectors), US-06-05-api (the Expected Attention DTO spec), US-06-25-api (`weekly-plan.spec.ts`,
`confirm-first-plan.spec.ts`, `save-plan-changes.spec.ts`), also `focus-expected-attention.e2e-spec.ts`
and `openapi.e2e-spec.ts`;
their old "five, upper bound" and "six, one over" cases become wrong and are replaced, not
deleted. Decided at CLARIFICATION (C1): a plan write or an Expected Attention request of 100 Goals costs no
query per Goal: one read for the Goals, one `FOR SHARE` statement for the distinct Projects and
one for the Goals, ascending ID, lock and refusal order unchanged (AGENTS.md §5.2 → Performance);
the Expected Attention query of 100 IDs is a long query string (about 4 KB). Over HTTP 100 Goals
are proven once per endpoint; 6 and 101 in unit tests (C2). Vectors: the web plan-form test (`plan-form/index.spec.tsx`) fills each `total` entry through the
form, so a `total` entry of more than five Goals would turn it red until US-06-26-web; the count
bound lives in `goals`, which the web does not run today. Risk `normal`: no migration, no
authorization change; the lock order of the plan transaction stays. US-06-26-web depends on it.
