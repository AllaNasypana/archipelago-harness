---
artifact_type: specification_review
story: US-03-13-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-04T15:13:11Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-13-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
verdict: PASS
---

# US-03-13-ops — Spec review

## Verdict

PASS — every story AC, clarification decision (C1–C5) and Spec-checklist item is in the spec with a named check; the findings below are sequencing and data gaps the planner can close in the runbook without a human answer.

## Findings

| #   | Severity     | Area         | Spec location                      | Finding                                                                                                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                                                                       |
| --- | ------------ | ------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability  | Rows GF-6, GF-8, GF-9, GF-10; Data | Create submits (GF-6, GF-8 twice, GF-9, for plain Create and from a Project, in three browsers) add about 24 Goals, and the plain Create's Project is not named. A Goal created under Delta breaks GP-2 (empty block); Edit submits do not name the Goal and could rename a P-row Goal (G-Active, G-Full). "State-changing rows end in the starting state" covers GD only. | Plan/runbook names the Project for submitting Create runs (Alpha), a throw-away Goal name, and the Goal Edit runs use (G-Active, unchanged name), so P-3..P-7 and GP-1..GP-3 stay valid in every browser. |
| F2  | non-blocking | Testability  | GD-3, GD-8, GD-9                   | GD-3 needs "a Completed Goal (after GD-8)", but GD-8 returns the state (Complete then Reopen), and GD-9 Reopen also needs it Completed. The row order does not say when G-Full is Completed. GD-8 "Confirm Archive, then Mark as Completed" leaves which Goal each runs on implicit.                                                                                       | Runbook orders the steps: G-Active Archive confirm → GD-8 landing → Restore (GD-9); G-Full Complete confirm → GD-8 landing → GD-3 → Reopen (GD-9).                                                        |
| F3  | non-blocking | Coverage     | Data P-3; GD-1                     | context R14 asks for an Active Goal with a past Deadline so the Overdue badge shows; P-3 sets no Deadline and GD-1 says "(when shown)". The dependency's badge (US-03-12-web) may then never be seen, so "not a Tab stop" is unchecked.                                                                                                                                    | P-3 gives G-Active a past Deadline if the form accepts one; otherwise GD-1 records the badge as `not run` with the reason.                                                                                |
| F4  | non-blocking | Testability  | GD-8                               | "record in words what the title shows; never `not met`" can read as if the focus landing itself is never judged. D-4 precedent: only the title's look is unjudged; a landing other than the `h1` is `not met`, layer `web` (README Dialogs).                                                                                                                               | Word GD-8 as D-4: landing elsewhere is `not met`; the look of the focused title is recorded, not judged.                                                                                                  |
| F5  | non-blocking | Coverage     | Out of scope; Data                 | US-03-04-web handed "320 px layout and Tab pass" here (tests.md, review F4). Every Goal row runs at 1280, so "an overflow seen along the way" (R17) can never be seen at 320 px. Accepted by the clarification Out of scope, but `EPIC_REVIEW` should see it is not checked.                                                                                               | State in Out of scope that no Goal row runs at 320 px, so the US-03-04-web 320 px hand-off is not checked by this pass.                                                                                   |
| F6  | non-blocking | Size/quality | Design → Scope                     | "`C` cites a spec under `features/goals/components/`" conflicts with GF-15, which cites `components/ui/unsaved-changes-dialog.spec.tsx`; runbook §1 says paths under `apps/web/src`.                                                                                                                                                                                       | Say "under `apps/web/src`" as runbook §1 does.                                                                                                                                                            |

## Checked

- Coverage: OK — story AC-1..AC-4 → spec AC-1..AC-4; C1 (Re-run), C2 (GF-8), C3 (GL-5 + Not run line), C4 (§4, AC-5), C5 (GF-11..GF-14); Spec checklist items each present. F3, F5.
- Testability: OK; each AC has a named check under Verification; edge rows (GF-7, GL-6, GD-11) have their own expected text. F1, F2, F4.
- Context: OK — NFR-005 keyboard operation, FR-051 and D-03-09 quotes checked against `docs/product/archipelago-business-requirements.md` (lines 692–697, 664–667) and `docs/stories/epic-03/decisions.md` → D-03-09; they match. Neighbouring D-03-07 (archive under archived Project, 409) and D-03-19 (partly typed Deadline, manual check affects US-03-01/06-web only) do not bind this story beyond GD-10's "no actions". FR-020 Weekly Focus warning and D-03-28 / D-03-30 are Out of scope with reasons.
- Faithfulness: OK — AC-5 is backed by C4 and R14/R15; nothing beyond NFR-005, FR-050, FR-051, D-03-09..13, D-03-26.
- Boundaries: n/a (ops; no app code, infra/AGENTS.md → Scope stated).
- Security: OK — no secret, hostname or UUID in evidence (R19); the only DB write (P-4) is the owner's, local dev DB, never an agent.
- Contract: n/a (no api call or mirrored field).
- Design (web): n/a.
- Ops: OK — runbook rows state action, expected and "if it differs" (§1); failure and rollback (revert runbook commit) stated; nothing §7 / §9 reserves is done. Partial re-run (C1) differs from infra/AGENTS.md "runs the full checklist"; human-decided, promotion listed in Open points.
- Conventions: OK — no new project-wide convention; the §4 convention is promoted at acceptance.
- Size and quality: OK — one runbook plus the results template. F6.
- Risk: OK — `normal` matches story.
- Cited `C` specs exist (`test -f`): all of `create-goal-form`, `edit-goal-form`, `goal-fields`, `goal-table`, `archive-goal-dialog`, `complete-goal-dialog`, `goal-state-actions` under `features/goals/components/`, and `components/ui/unsaved-changes-dialog.spec.tsx`.
