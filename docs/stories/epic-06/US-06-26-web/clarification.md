---
artifact_type: clarification
story: US-06-26-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T21:38:04Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
---

# US-06-26-web — Clarification

## Questions

### Q1 [copy] — The en/uk wording of the four plan texts

- **Status:** answered
- **Question:** Which `en`/`uk` wording do the four keys take: `focus.plan.form.addGoalHint`,
  `focus.plan.form.maxGoals`, `focus.plan.form.status.noGoals`, `focus.plan.empty.text`
  (D-06-38 leaves it to this CLARIFICATION)?
- **Why it matters:** AC-4 and the text expectations of the tests; a "{count} goals selected"
  form would need an ADR-020 plural in `uk`.
- **Recommended:** the mockup copy (`context.md` → Q1): no line names an upper limit, and
  "Goals selected: {count}" needs no plural object.
- **Answer:** "yes, accept the four texts as written"
- **Decision:** The four keys take the mockup copy of `context.md` → Q1, `en` and `uk`, as
  written there; no plural object, no upper limit named.

## Decisions

- C1 (Q1): the texts, `en` / `uk`:
  - `focus.plan.form.addGoalHint`: "Goals selected: {count}. Only active goals of active
    projects are listed." / "Обрано цілей: {count}. У списку лише активні цілі активних проєктів."
  - `focus.plan.form.maxGoals`: "This plan cannot take more goals. Remove one to add another." /
    "До цього плану більше не можна додати цілей. Вилучіть одну, щоб додати іншу."
  - `focus.plan.form.status.noGoals`: "Choose one or more goals and give each a share of your
    attention, from {min} to {max}." / "Оберіть одну чи кілька цілей і призначте кожній частку
    уваги від {min} до {max}."
  - `focus.plan.empty.text`: "Choose one or more goals for this week and decide how much of your
    attention each one gets." / "Оберіть одну чи кілька цілей на цей тиждень і визначте, скільки
    уваги отримає кожна."
- C2 (R1, R11; D-06-38): AC-4 no longer says "the hint shown at the limit names 100": no line
  under the Goal Select names an upper limit.

## Assumptions

- A1: R1–R11 of `context.md` → Answered by the repository stand; the human vetoed none.

## Out of scope

- A count check in the BFF plan-body schema (R5: the api is authoritative).
- Wizard files of onboarding step 3 (R7: it changes through `PlanForm` only).
- The manual check at 320 px and by keyboard (R9: deferred to US-06-16-ops).

## Needs an ADR

- None.

## Spec checklist

- The limit constant (5 → 100) and its readers: `use-plan-form.ts` (Select and hint) and
  `parse-expected-attention-query.ts` (BFF).
- When the Select gives way to the hint: at 100 Goals or when no eligible Goal is left (R2).
- BFF Expected Attention: 1–100 IDs forwarded; 0 or 101 → `validation_failed` without an api
  call; only the count entries of `weeklyPlanVectors.goals` are mirrored (R3, ADR-004).
- The four keys with the C1 texts in `en` and `uk`; `{count}`, `{min}`, `{max}` parameters.
- UI states of the form with six or more Goals, Expected Attention shown per Goal (R6).
- The tests of `DONE` stories that change, the two extra files of `context.md` included.
- The deferred manual check row for US-06-16-ops (R9); the module-map `focus` row ("at most 5")
  as a Promote candidate.

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given the `en` and `uk` texts of the plan, then none says 1–5, "of 5" or
  "at most 5"; the empty-week text and the "no Goals" status say one or more Goals, and no line
  under the Goal Select (the counter, the hint at the limit) names an upper limit. _(BR-019;
  BR-032; D-06-38)_
- `epic_refs`: D-06-38 added.
- Notes: the keys are `focus.plan.empty.text`, `focus.plan.form.addGoalHint`,
  `focus.plan.form.maxGoals`, `focus.plan.form.status.noGoals`; "The new wording, and whether
  the counter keeps a maximum, are settled at CLARIFICATION" becomes "The wording is C1 of
  clarification.md; the counter keeps no maximum (D-06-38)"; the changed tests of `DONE`
  stories also list `hooks/use-plan-form.spec.tsx` and
  `app/api/focus/expected-attention/route.spec.ts`.
