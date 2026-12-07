---
artifact_type: specification_review
story: US-03-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T19:04:28Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-06-web — Specification review

## Verdict

PASS — every story AC, clarification decision (D-03-26, C1, C2) and Spec-checklist item is covered by a testable AC or a named design element. The api contract matches US-03-06-api. The three findings are wording and accessibility details that the plan can absorb.

## Findings

| #   | Severity     | Area          | Spec location                      | Finding                                                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                                                                                                           |
| --- | ------------ | ------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Coverage      | AC-5                               | AC-5 cites D-02-25 but does not state what it requires. If a save succeeds, is refused as archived, or the stale re-read makes the form clean while the Unsaved Changes dialog holds an exit, the dialog must close and the held exit must be dropped. Without that sentence, no test in the plan's matrix is bound to it. | Add one sentence for the D-02-25 outcome to AC-5, so the plan gives it a test row. `use-edit-project-form.spec.tsx` is the precedent.                                                                                                         |
| F2  | non-blocking | Design        | Strings ("reused")                 | The spec lists `calendar_date` and `goal_name_taken` as `goals.form.*` keys. In `messages/en.json` they are `errors.calendar_date` and `errors.goal_name_taken`; `goals.form` has no error keys.                                                                                                                           | Name the `errors.*` keys, so no duplicate keys are added under `goals.form`.                                                                                                                                                                  |
| F3  | non-blocking | Accessibility | Accessibility, `goal-project-text` | "Project text is a `<p>` labelled by 'Project' (`aria-labelledby`)" copies mockup 13. ARIA 1.2 prohibits naming the `paragraph` role, so the label is ignored or flagged by axe (pattern 09a, WCAG 2.2 AA). The hint "A goal's project can't be changed." is also not linked to the value.                                 | Give the read-only Project a structure that can carry its label, such as a `role="group"` wrapper with `aria-labelledby` and the hint by `aria-describedby`, or a visible label with no ARIA. Keep the mockup's look. The plan chooses which. |

## Checked

- **Coverage:** story AC-1…AC-5 map to spec AC-1…AC-6. D-03-26 is in AC-2, AC-5 and in `editGoalReturnTarget`. C1 is in AC-4 and the strings, and C2 in AC-5, "Out of scope" and `hasChanges`. The Spec checklist is covered, including the reuse decision for `projects` pieces (`useStaleEdit` moved, pattern 08). F1 is the only gap.
- **Testability:** each AC is observable, and errors and edge cases have their own AC. These include stale, stale with the same version, archived refusals vs the archived gate, name taken, other failures, an unchanged Save and a tampered origin.
- **Context:** every Sources quote is met or named out of scope. ADR-004 and ADR-011 are met through AC-2 and AC-6, and D-03-12, D-03-17 and D-03-22 are explicit. I checked these quotes against their sources and they match, with nothing binding next to them:
  - FR-018 (BRD l.466);
  - GOAL-AC-20, GOAL-AC-21 and GOAL-AC-29 (epic l.231–243);
  - D-03-26 (decisions l.413);
  - README EPIC-03 "List", "A Goal of an archived Project", "Create and Edit" and "Edit".
- **Faithfulness:** nothing was added beyond the rules and decisions. Save returning to the list origin follows D-03-26, which overrides epic §3.2 and GF-04 step 5, as recorded. Row Edit at every width follows README "List" (View hidden below `sm`, Edit not) and `goals.js` `isEditable`.
- **Boundaries:**
  - The BFF route uses `withSameOrigin` and the `server.ts` export.
  - `lib/api/update-goal.ts` is `server-only` and maps errors once (pattern 07).
  - The new pieces are in `features/goals`, and `useStaleEdit` moves to `src/hooks` because two features use it (pattern 08).
  - No business rule is re-implemented: `isGoalEditable` only reads the flags from the api.
  - Widening `Goal` with `version` touches `get-goal.ts` and `list-goals.ts` (`toGoal`) only, and `GoalTable` has a single consumer.
- **Security:** no token reaches the client, and the handler forwards five known keys. The session end is silent through `useSessionEndedRedirect` (D-02-24), the CSRF check is `withSameOrigin`, there is no automatic retry (ADR-012, ADR-016 §6), and nothing is logged.
- **Contract:** `updateGoal`, `UpdateGoalData` and `UpdateGoalRequestDto` are in `packages/api-client`. Every status and code in `update-goal.ts` and `to-update-goal-outcome.ts` is in the api spec "Errors". `version` 1–2147483647 matches api AC-2. The vector sets `storedNameVectors`, `descriptionVectors` and `deadlineVectors` are named per field, and `projectId` is never sent (api AC-2).
- **Design (web):**
  - Mockups 13, 09, 01 and 04-edit-project are named, with all eight states of 13.
  - §6.1 corrections 3 and 4 are met: no Progress, and the edit has its own route.
  - The README back-link, form-template and actions rules are met. The `warning` toast tone exists in `error-toast.tsx`.
  - Every new key has `en` and `uk` text. See F2 and F3.
- **Conventions:** no new convention. The route follows the page shape of `projects/[id]/edit/page.tsx` (pattern 06), and the Next.js docs are cited.
- **Size and quality:** a small story, scoped to one layer, with no speculative options. The `GoalFields` mechanism and `goalResolver` generalization are left to the plan, with constraints stated.
- **Risk:** `normal` matches the story and the invocation.
