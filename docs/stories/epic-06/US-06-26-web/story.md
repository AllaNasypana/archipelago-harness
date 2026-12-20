---
id: US-06-26-web
epic: EPIC-06
layer: web
title: Let the plan form take more than five Goals
risk: normal
depends_on: US-06-26-api
brd_refs: [BR-019, FR-007, FR-028, FR-030, FR-031, BR-032, NFR-005]
epic_refs: [WF-AC-04, WF-AC-33, D-06-15, D-06-37, D-06-38]
version: 2
---

# US-06-26-web — Let the plan form take more than five Goals

**As** a user planning my week **I want** to add a sixth Goal and more to the plan form **so that**
the form follows BR-019 as it now stands (D46).

- **AC-1** Given the plan form (Create, Carry Forward Draft, Edit and onboarding step 3) with five
  Goals and an eligible Goal left, then the Goal Select is still offered and a sixth Goal can be
  added; the Select gives way to the hint only at 100 Goals or when no eligible Goal is left.
  _(BR-019; WF-AC-04; README → Plan form)_
- **AC-2** Given a draft of six or more Goals with valid numbers, when I confirm or save it, then
  it is sent and the plan is shown, with each Goal's Expected Attention while planning. _(FR-028,
  FR-030, FR-031; WF-AC-04, 33)_
- **AC-3** Given the BFF route of Expected Attention, when it is asked for 1 to 100 Goal IDs, then
  it forwards them; for 0 or 101 it answers `validation_failed` without calling the api.
  _(D-06-15; BR-019)_
- **AC-4** Given the `en` and `uk` texts of the plan, then none says 1–5, "of 5" or "at most 5";
  the empty-week text and the "no Goals" status say one or more Goals, and no line under the Goal
  Select (the counter, the hint at the limit) names an upper limit. _(BR-019; BR-032; D-06-38)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — Create Draft (several goals),
Allocation 100%, Needs Review; `ui-17-set-weekly-focus.html` — Default. Corrections: README →
EPIC-06 → Plan form ("At 100 Goals (BR-019, D46) … the Select gives way to a hint") wins over the
mockup script's "of 5 goals selected". Strings: `en` + `uk`.

Notes: feature `focus`. Today the limit is `MAX_PLAN_GOALS = 5` in `features/focus/constants.ts`,
read by `use-plan-form.ts` (the Select and its hint) and `parse-expected-attention-query.ts` (the
BFF, D-06-15); the keys are `focus.plan.empty.text`, `focus.plan.form.addGoalHint`,
`focus.plan.form.maxGoals` and `focus.plan.form.status.noGoals`. Onboarding step 3 reuses `PlanForm` (US-06-15-web), so it changes with it;
no wizard file changes. The wording is C1 of clarification.md; the counter keeps no maximum
(D-06-38). Where the form checks the count, it mirrors `weeklyPlanVectors.goals` of US-06-26-api
(ADR-004); how many rows a component test fills is settled at PLANNING. Deferred manual check for US-06-16-ops: a plan of more than five Goals at 320 px in
`en` and `uk` (no horizontal page scroll) and the Select still offered by keyboard after the fifth
Goal. Tests of `DONE` web stories that change, not edited: `weekly-plan-empty.spec.tsx`,
`weekly-plan-create.spec.tsx`, `plan-form/index.spec.tsx`, `parse-expected-attention-query.spec.ts`,
`hooks/use-plan-form.spec.tsx`, `app/api/focus/expected-attention/route.spec.ts`.
