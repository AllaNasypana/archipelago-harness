---
artifact_type: specification_review
story: US-06-07-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-16T22:06:03Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-07-web — Spec review

## Verdict

PASS — v5 fixes F11 (the Cancel focus target when the closed card has no Edit Plan). The fix is
consistent across AC-1, AC-5, the hook and the tests, and leaves no blocking finding.

## Rerun scope

This is a rerun after spec v5. v5 changed only AC-1 Cancel, the hook's `cancel` and one test in
Open points. I checked those and the text next to them. Text that v5 did not change keeps its
v4 verdict (owner items 1, 2, 4, 5, 6 and F1, F2 OK; see Checked).

## Earlier findings

| # | Status |
| --- | --- |
| F11 | resolved. AC-1 Cancel: "focus on Edit Plan, or on the page title when the eligible Goals read is `null` (AC-7 card, no Edit Plan)". AC-5 Cancel refers to AC-1. Hook `cancel`: `focusPageTitle()` when the live `eligibleGoals` is `null`, which is the same input that selects the AC-7 closed card in `weekly-plan-edit.tsx`. `WTG/index.spec.tsx` gains open → goals refused → `null` re-read → Cancel → page title, one `WeekLoadError`, no Edit Plan. The target matches Reload's target and, by analogy, NFR-005 D38's dialog rule for a control that no longer exists. I checked that rule at its source, BRD l.701. |
| F1–F3, F6, F8–F10 | resolved (unchanged in v5) |
| F4, F5, F7, F12 | non-blocking, unchanged; for the owner |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Design | UI states → Conflict | `Banner` renders `title` as an `h2`, so the conflict adds a second h2 to the card. | (a) Keep `Banner`. (b) Use a `role="alert"` line with Reload. The owner chooses. |
| F5 | non-blocking | Accessibility | UI states; Accessibility | The change hint is not linked to Save Changes. | Option: `aria-describedby` from Save to the hint. |
| F7 | non-blocking | Conventions | `use-plan-form.ts` | The form is not keyed by `version`. The stale draft stays until Reload, which differs from the §7 edit-page rule. | Promotion candidate at HUMAN_ACCEPTANCE. |
| F12 | non-blocking | Coverage | AC-1 week change | Dropping a changed draft on a `week` change without a question is right for this story, because FR-050 belongs to US-06-08-web. | Note for US-06-08-web: it must count the week switcher as leaving the page. |
| F13 | non-blocking | Accessibility | AC-1 Cancel; hook `cancel` | The target is chosen from `eligibleGoals` at Cancel time. Suppose Cancel is pressed while a goals-refused or conflict re-read is still pending, and that re-read then lands `null`. Edit Plan unmounts after it took the focus, and the focus falls to `body`. This needs a narrow race, and every gate re-read that removes a focused control has the same gap. | (a) Accept, as v5 does. (b) The implementor checks the target after the closed card commits: Edit Plan if mounted, else the page title. That still misses a later `null`. Owner's choice; no spec change needed for PASS. |

## Checked

- Coverage: story AC-1…AC-5, C1–C4, D-06-25 extended, every Spec-checklist item, owner items
  1–6 (no item 3), F1, F2, F11. OK.
- Testability: every new case has a named test, including the F11 test in `WTG/index.spec.tsx`.
  OK.
- Context: the Sources quotes are met or named Out of scope. Verified at source: FR-050 Cancel
  (BRD l.661), NFR-005 (l.696–703), README No success notification and Conflict (l.617, l.632);
  ADR-012 Refusal and Web and D-06-25 were verified in v4. NFR-005's Dialogs bullet is not in the
  packet. It binds dialogs only, and this story has no dialog, so it is not a context gap. OK.
- Faithfulness: the page-title fallback extends C4 only where Edit Plan does not exist. It invents
  no rule, and it is the same target as Reload, by analogy to NFR-005 D38. OK.
- Boundaries: BFF `PUT`, the `lib/api` adapter, `plan-refusals.ts` `server-only`, §8 roles, Zod as
  a mirror only, and the optional-argument change to `src/hooks/use-stale-edit.ts`. OK.
- Security: same-origin `PUT`, the token stays server-side, session codes per §7 and §11. OK.
- Contract: the path, the body, `200` and every error code match US-06-07-api spec v3;
  `weeklyPlanVectors`. OK.
- Design: mockup states, README corrections, `en` + `uk` for every key; F4, F5.
- Conventions: none invented; the 10a key rule is cited; F7.
- Size and quality: still one story with no speculative options. OK.
- Risk: `normal`, as in the story and the backlog. OK.
