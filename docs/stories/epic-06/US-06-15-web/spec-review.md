---
artifact_type: specification_review
story: US-06-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T19:54:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-15-web — Specification review

## Verdict

PASS: v2 fixes F1 (step 3's Back target and the no-`POST` after Discard now have a Tests row and a component line) and changes nothing else; F2 and F3 stay non-blocking for the human.

## Earlier findings

| #   | Status   | Check                                                                                                                                                                                                                                                                                                                                                                                |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | resolved | Components → `weekly-focus-step.tsx` names Back → `goalStepHref(l,p,g)` and Skip Setup's `GuardedLink`; Tests → "AC-4 Back and Skip Setup on step 3" asserts the href with both ids, untouched/changed, Stay/Discard, and no `POST /api/focus/plans/[week]`. The dirty rule moved to its own hook row, which still covers "emptying again is untouched". Nothing next to it changed. |

## Findings

| #   | Severity     | Area        | Spec location                                             | Finding                                                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                      |
| --- | ------------ | ----------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F2  | non-blocking | Design      | Components → `noGoalsLeftHint`; UI states → Default       | The wizard hint "This is your only goal so far…" replaces `noGoalsLeft` whenever no eligible Goal is left. A user who reaches step 3 with other Active Goals, for example from a hand-edited URL (D-01-23: Welcome can be visited directly), and adds them all would read a false sentence. The mockup assumes a new Workspace with one Goal. | For the human: (a) keep it as is, since a fresh registration always has one Goal; (b) pass the wizard hint only while `eligibleGoals` is exactly `[g]`, and show the form's own `noGoalsLeft` otherwise. |
| F3  | non-blocking | Testability | UI states → "Goal refused, row removed"; Open points (C5) | Once a refused Goal is removed it is offered again and is refused again on the next Confirm. The spec states this but has no row for it. It is unchanged `PlanForm` behaviour and follows from C5 (no re-read), so the row "AC-3 … no `router.refresh`" already guards what the story itself adds.                                            | None needed. PLANNING may add one assertion if it wants the loop on record.                                                                                                                              |

## Checked

- Coverage: OK. Story AC-1 to AC-4 map to spec AC-1 to AC-7. C1 to C6 are each in an AC or a table. Every item of the Spec checklist is present: route and gate, week line, opening row and focus, Back, Skip and Unsaved Changes, Confirm outcomes, reopened step 2, `goal` carried through, titles, `en` and `uk`, UI-17 and UI-16 Edit states, keyboard, 320 px.
- Testability: OK. Errors and edge cases have their own ACs (AC-3, AC-6) and outcome tables.
- Tests: OK (F1 resolved). Every row can observe its case; `goalStepHref`, `projectStepHref`, `welcomeHref` and `weeklyFocusHref` exist in `onboarding/utils/wizard-hrefs.ts`. The deferred manual rows (browser Back after Confirm, tab close, 320 px) each have an automated part (the plan-exists gate, the dirty rule), so none is a `specification_gap`. The existing tests the spec names exist (`week-tab-gate/plan-form.spec.tsx`, `edit-goal-gate/edit-goal-form.spec.tsx`).
- Context: OK. Sources checked: FR-007 (BRD l.363, incl. D42), D42 (l.1238), D-06-36 and D-06-05 (`decisions.md`), README → EPIC-06 → Onboarding wizard (l.650). The quotes match their sources. FR-007's "skipped entirely → Dashboard empty state" next to them belongs to EPIC-07, which the spec's Out of scope covers.
- Faithfulness: OK. Nothing goes beyond C1 to C6, R1 to R14 or the mockup copy. `planExistsText` wording follows C1 ("a wizard wording"), and its proposal is named in Open points.
- Boundaries: OK. No new BFF handler or adapter, and there is a server gate per step. Moving `PlanForm` and `EditGoalForm` into their own folders follows §8 (a component imported from two folders gets its own). `focus/client.ts` is a new file, and `goals/client.ts` already exists. `EligibleGoal.projectId` comes from the generated `EligibleGoalProjectResponseDto.id`.
- Security: OK. No session, cookie or token effect. Authorisation stays with NestJS reads (`forbidden` → Dashboard).
- Contract: OK. `POST /focus/plans/{week}` with `version: 0`, `201` and `409 stale_write` match US-06-02-api AC-1 and AC-4. The refusal codes are already mapped in `use-plan-form.ts`. `plannedAttentionSchema` names `weeklyPlanVectors`.
- Design (web): OK except F2. UI-17 has nine states, and the UI-16 Edit states are present. There is no sidebar. The week-line classes are the mockup's. Each new key has `en` and `uk` copy that matches `ui-17` and `ui-16`. The reused keys exist in `en.json`.
- Conventions: OK. Week from `GET /weeks/today` (ADR-014), dates per ADR-020, no new convention.
- Size and quality: OK. One step plus the reopened step 2 and carrying `goal` through (D-06-04, C2) is large but cohesive. `WizardLoadError` takes its texts as a prop, because `WeekLoadError` depends on the week query and cannot be reused here.
- Risk: OK (`normal` in the story and the spec).
