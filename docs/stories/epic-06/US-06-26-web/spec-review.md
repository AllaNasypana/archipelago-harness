---
artifact_type: specification_review
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T21:45:48Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-26-web — Specification review

## Verdict

PASS — every story AC, C1/C2 and Spec-checklist item is in the spec, each stated case has a Tests row that can observe it, and the claims about the code hold at the base commit.

## Findings

| #   | Severity     | Area    | Spec location                    | Finding                                                                                                                                                                                                                                                                                                                                                               | Fix                                                                                                                                                  |
| --- | ------------ | ------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Context | Out of scope; Open points        | The module map `focus` row ("rows from the shared `Select`, at most 5") goes stale when this story's code lands. The spec defers it to HUMAN_ACCEPTANCE as a Promote item (as `context.md` → Drift says), while US-06-26-api listed its module-map edit for PLANNING and committed it with the story (e0fa266). It is a description of the feature, not a convention. | Owner's choice: (a) keep it at HUMAN_ACCEPTANCE; (b) PLANNING lists the one-word edit ("at most 100") as a file of this story, as the api story did. |
| F2  | non-blocking | Tests   | Tests → "AC-4: no limit wording" | Plain substring checks for "of 5" / "з 5" would also match a future "of 50" / "з 50%" and fail for the wrong reason. No `focus.plan` string has one today (grep of both files).                                                                                                                                                                                       | PLANNING may anchor the patterns (a digit boundary after 5); no spec change needed.                                                                  |

## Checked

- Coverage: OK. Story AC-1…AC-4, C1 (four texts, en/uk, identical to the clarification), C2, every Spec-checklist line (constant and readers, hint precedence, BFF 1–100 with count vectors only, UI states with six+ Goals, changed DONE tests incl. the two extra files, deferred manual row, module-map item).
- Testability: OK. The 100-row precedence, none-left below 100, Remove at 100 and the 101st add each have their own clause.
- Tests: OK. Every AC, UI state and the BFF 0/101 cases have a row at a level that can observe them. Existing tests named were checked: `use-plan-form.spec.tsx` l. 139, `plan-form/index.spec.tsx` l. 288, 306, 321, 1246 (the AC-6 Enter test uses five rows to hide the Select — correctly flagged in Open points), `route.spec.ts` l. 89–99, `parse-expected-attention-query.spec.ts` l. 17, 23, 41. The deferred row follows the contract (Manual checks).
- Context: OK. Quotes verified against source: BR-019 rule and glossary (BRD l. 116, 243), D46 (l. 1270), WF-AC-04 (EPIC-06 l. 215), D-06-38 (decisions l. 517), README → EPIC-06 → Plan form (l. 601–607). Nothing next to them binds the story beyond the packet (BR-019 cont. D44 is Needs Review, unchanged here).
- Faithfulness: OK. No added rule; D-06-15's "1–5" is read with D46's bound as the packet's Drift states.
- Boundaries: OK. Count stays a UI affordance plus the api's `400`; no business rule moves to the web (R5, D-06-07); file roles unchanged (constant, hook, component, util, messages); §7 error shape `{ code: 'validation_failed' }` kept.
- Security: OK. No new endpoint; the Expected route keeps `no-store`, no cookie write (tested); no session change.
- Contract: OK. US-06-26-api AC-4/AC-5: `goalId` and `goals` 1–100; `weeklyPlanVectors.goals` holds accept 1, 2, 6, 100 and reject [], repeats, 101 exactly as the Form table maps them.
- Design (web): OK. Mockup copy and the `rows.length >= 100` branch match `weekly-focus.js` l. 330–339, 503–504; README correction applied; en + uk for all four keys; no layout or token change. Next.js route doc path exists.
- Conventions: OK. No plural object needed (ADR-020); no new convention.
- Size and quality: OK. Four strings and one constant; code claims (`isAtMax`, `afterClose`, hint precedence in `plan-form/index.tsx` l. 84–88, `MAX_PLAN_GOALS` readers) verified.
- Risk: OK. `normal`, as the story.
