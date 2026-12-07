---
artifact_type: specification_review
story: US-03-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-05T21:05:42Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/spec.md, version: 1 }
verdict: PASS
---

# US-03-14-web — Spec review

## Verdict

PASS — every story AC, D-03-36, D-03-38 (a), C1, C2 and the Spec checklist are covered by
testable ACs that match the delivered code paths. The findings are only inaccuracies in the
"Tests changed on purpose" list and the Open points, which planning can correct.

## Findings

| #   | Severity     | Area        | Spec location                                                   | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Fix                                                                                                                                                            |
| --- | ------------ | ----------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Quality     | Tests changed on purpose, row `create-goal-gate`; Open points 2 | `create-goal-gate.spec.tsx` replaces `CreateGoalForm` with a stub (it asserts `form().dataset.initial`/`return`/`projects`), so the gate test never renders the select, and the gate is unchanged (Design → Components). The row "locked text; header unchanged" and "plan should assert both [back link and locked text]" in the gate spec cannot hold.                                                                                                                                                                                            | Planning keeps the gate spec as is. The BR-032 "text, not markup" check for the locked name goes in `create-goal-form.spec.tsx` (or `goal-fields.spec.tsx`).   |
| F2  | non-blocking | Quality     | Tests changed on purpose                                        | The list misses tests that depend on the preselection: `use-create-goal-form.spec.tsx` → "does not arm for the preselection alone, arms for a changed Project …" (the Project cannot be changed while locked) and "sends the preselected Project when only the other fields are entered" (it must now prove the id is sent with no registered Project control, Design → Form). There is no existing "tab order with a preselected Project" test: the tab test at `create-goal-form.spec.tsx` uses the manual select. That row describes a new test. | The plan's AC → test matrix lists every test that depends on the preselection as changed or new, and keeps the manual-select keyboard and tab tests unchanged. |
| F3  | non-blocking | Testability | AC-1 / Design → Accessibility                                   | The locked state has no Project error slot. A `field_errors` outcome naming `projectId` (or a local `createGoalSchema` failure) while locked would focus nothing and show nothing. With a gate-matched UUID this cannot happen in practice.                                                                                                                                                                                                                                                                                                         | No AC is needed. The plan may note that the locked state never carries a Project field error, and that only `project_archived` unlocks it.                     |

## Checked

- Coverage: OK. Story AC-1…AC-4 map to spec AC-1…AC-4. NFR-006/BR-032 are in AC-5. D-03-38 (a), C1 and C2 are in AC-4 and Out of scope. Every Spec-checklist line is covered (lock condition, `GoalProjectText` + hint, Progress 0% via `showProgress`, id still submitted, Enter Name → Priority, `hasChanges`, refusal flow with focus, none-left, resubmit, back link/Cancel, leaving asks, 320 px, test rewrites).
- Testability: OK. Each AC is observable by role/name. Edge cases (none left, resubmit with no Project, unusable ids, no project) have their own clauses. See F3.
- Context: OK. FR-016, FR-049–051, NFR-002/005/006, BR-008/009/032, GOAL-AC-08…11/40/42/44, GF-02, §3.2, D-01-09, D-03-14/36/38/39, ADR-008/011/019 and the README sections are met or named Out of scope. Opened at source: D-03-36 and D-03-38 (`docs/stories/epic-03/decisions.md`), GOAL-AC-08/09/10/44 (`docs/epics/EPIC-03_Goals_Management.md`) and FR-050/FR-051 (BRD). The packet quotes match the sources, and nothing next to them binds the story beyond the packet. FR-050's browser-confirmation bullet is unchanged, delivered behaviour.
- Faithfulness: OK. Nothing beyond D-03-36/38, C1, C2. The README/mockup drift is handled by the D-03-36 Promote, and no `docs/design/` write is planned.
- Boundaries: OK. No BFF, api or schema change. The lock is UI only, and NestJS stays authoritative (NFR-002, GOAL-AC-40). File roles stay inside `features/goals` components/hooks (pattern 08). The Server gate read stays (ADR-019).
- Security: OK. No new request, cookie, token or log. The `409` is mapped by code only (ADR-008).
- Contract: OK. `POST /api/goals` and `project_archived` exist (`to-create-goal-outcome.ts`). No new mirrored field, so no new vector set.
- Design (web): OK. Mockup 13 Default is the locked reference. Mockup 06 states are listed. All UI states are named. No new string: the reused keys exist in `en`/`uk`.
- Conventions: OK. No new project-wide convention. RHF keeping an unregistered default value in the submitted values is correct for `shouldUnregister: false`, and a hook test proves it.
- Size and quality: OK. Small, single-layer story. F1 and F2 are list accuracy only.
- Risk: OK. `normal` in story and spec.
