---
artifact_type: specification_review
story: US-06-30-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-22T19:04:50Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-30-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-30-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
---

# US-06-30-ops — Spec review

## Verdict

PASS — both changes of version 3 (the Empty buttons of W-27, week O for W-25) are consistent through the
spec and match the build; the open findings are non-blocking.

## Changes since version 2

| Change | Checked |
| --- | --- |
| W-27 after Cancel: "stacked, centred, of equal width" instead of "full width" | Same wording in Rows and Results; the old quote (US-06-09-web NFR-006) is named under Out of scope and Deferred checks. Build: `weekly-plan-create.tsx` gives both buttons `w-full` inside the action wrapper of `StateBlock`, which `.state-block` centres and does not stretch, so they need not fill the card. "Start from Empty Plan full width" rightly stays: it is `w-full` below `xs` in the heading row |
| Week O allowed for W-25 | Same condition in Scope, Weeks, Failure, Rows W-25 and the Results header. Build: `get-carry-forward.ts` reads only the week before, so without a plan there the page opens on the Empty state with Create Weekly Plan only; Create and the carried draft render the same `PlanForm`. W-27 still requires week E |
| Steps 4: no new run | The recorded observations (`implementation.md` P25, P27) are enough to judge both corrected texts. The button layout is described from one screenshot (Chrome `en`); the other columns rest on "three browsers alike" (`en`) and the owner-confirmed "same block and buttons" (`uk`), and the W-27 lines should keep that distinction. The places it lists are the ones in the runbook that hold the old texts |

The blocking findings F1 and F2 of version 1 stay resolved: the `uk` control is named per row, W-27 starts
on the History tab, the focus after Cancel is on Create Weekly Plan, and OB-8 step 3 starts on Skip Setup.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Coverage | Out of scope, "The plan form rows at 1280 px (W-8 to W-19, OB-5 to OB-7)" | Still open: OB-9 and OF-1 also use the form at 1280 px and are not named. "Every other row and run" keeps their results, so nothing is lost | Add both to the row |
| F4 | non-blocking | Ops | Failure, "P-19 data missing" | Still open: W-25 also needs G-Search (P-14) Active, with no action when it is missing. The pass had it | Add P-14 to that case |
| F5 | non-blocking | Design | Open points, W-26 focus on the conflict | The pass now recorded Save Changes, as `use-plan-form.ts` does; W-17 of US-06-16-ops recorded Reload Current Plan. The row does not judge it | None needed for approval |
| F6 | non-blocking | Faithfulness | Weeks; Open points, second item | For the owner: week O widens C2 and the story Notes, which give W-25 a week whose previous week has a plan. The spec says so openly. The owner confirmed running W-25 on C+2, and the form under test is the same, so no AC is weakened | Approve the widening, or have the clarification amended |
| F7 | non-blocking | Context | Out of scope, "the two Empty buttons" | For the owner: the ruling that the buttons match the design is cited from `implementation.md` → Notes for review, a section the next revision may rewrite. It replaces a line of the US-06-09-web spec, and neither `decisions.md` nor the design README holds it | `IMPLEMENTATION` keeps the owner's words in that section; or record an epic decision at `HUMAN_ACCEPTANCE` |

## Checked

- **Coverage:** story AC-1 to AC-4, D-06-41, C1, C2 and every Spec-checklist item are present; F3, F6.
- **Testability:** OK. Every row has a start, an action and an observable result.
- **Tests (Verification):** every AC has a named proof; the observations are listed per row, browser and
  locale, and the W-27 question now asks what the row expects.
- **Context:** opened for this version: D-06-41, README → Plan form and Carry Forward, WF-AC-21 to 26, the
  US-06-09-web deferred rows; the quotes match. WF-AC-26 (no confirmed previous plan: the draft is empty)
  is not quoted and agrees with week O: no `context_gap`. From the earlier reviews, same `context.md` v2:
  NFR-005 Forms, NFR-006, FR-030, D-06-38, Foundations → Tables, Reordering. F7.
- **Faithfulness:** the code named above was read for this version; `git diff --stat -- apps packages` is
  empty, so the code checks of the earlier reviews still hold. F6.
- **Boundaries, Contract, Design (web):** n/a; no app code, no api call.
- **Security:** no secret or personal data in the results; no production action.
- **Ops:** failure and rollback stated, with week O in both the Failure table and the §3 edit; F4.
- **Conventions:** none invented; no ADR needed.
- **Size and quality:** small; one runbook file.
- **Risk:** `normal` fits a recorded local pass.
