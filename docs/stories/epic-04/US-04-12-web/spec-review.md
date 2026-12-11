---
artifact_type: specification_review
story: US-04-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T16:15:13Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-12-web — Specification review

## Verdict

PASS — every story AC, clarification decision (C1–C3) and Spec-checklist item is covered by a
testable AC, the design stays inside the D-04-29 slot and the existing `FormDialog` / Create
contract, and the findings below are for the plan, not for a spec rework.

## Findings

| #   | Severity     | Area         | Spec location                                    | Finding                                                                                                                                                                                                                                                                                                   | Fix                                                                                                                                                                      |
| --- | ------------ | ------------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Boundaries   | Components → `goal-contribution-locked.tsx`      | The lock line repeats the class set of `progressLocked` in `goal-progress.tsx` (`flex items-start gap-2 text-sm text-muted-foreground`, icon `mt-0.5 size-4 shrink-0`). Pattern 09 says a set used a second time moves to its home; the spec leaves "whether" to the plan.                                | The plan moves the set to `components.css` (or one shared markup class) and uses it in both places; it is not optional.                                                  |
| F2  | non-blocking | Testability  | Components → `goal-contribution-dialog.tsx`      | `form: null` is said to be never opened, but a `router.refresh()` after a refusal (C1) can re-render the open dialog with `null` (today unreadable on the re-read). The hook keeps `today` in `useState`; nothing says the open form keeps its `fixedGoal`, so it could fall back to the List's `Select`. | The plan states that an open form keeps its opening `fixedGoal` (as it keeps `today`) and never swaps to the Goal `Select`; one hook test covers a rerender with `null`. |
| F3  | non-blocking | Design       | Form → Fixed Goal; Accessibility                 | The fixed-Goal box takes programmatic focus on a Goal refusal (AC-6) but no focus style is named; pattern 09a requires a visible focus on every focusable element.                                                                                                                                        | The plan names the box's focus style (e.g. `focus-ring`, as for other focus targets), checked in the keyboard pass.                                                      |
| F4  | non-blocking | Size/quality | Components → `contribution-form.tsx`, `types.ts` | How `ContributionForm` / `useContributionForm` receive `GoalContributionFormData` versus `ContributionFormData` (one prop union, or `fixedGoal` beside `form`) is not stated; `useContributionForm(data)` today reads `goals` from `data`.                                                                | The plan gives the props and hook signature in one place; the List call sites stay unchanged apart from `onSaved`.                                                       |
| F5  | non-blocking | Design       | Open points (1)                                  | `contributions.form.goalUnavailable` ends "Choose another goal" / "Оберіть іншу ціль", which a fixed-Goal dialog cannot do. C1 chose the key, so the spec is faithful.                                                                                                                                    | Keep as decided; the review lists it for the human at `HUMAN_ACCEPTANCE`.                                                                                                |

## Checked

- Coverage: OK — story AC-1 → spec AC-1; AC-2 → AC-3; AC-3 → AC-4; AC-4 → AC-5 + AC-6; R6 baseline
  → AC-2; C1 → AC-6; C2 → AC-3 + Out of scope; C3 → AC-1 + UI states; every Spec-checklist line
  has a home (route, visibility, owner, fixed field, save, refusal, copy, inherited states,
  strings, tests).
- Testability: OK — refusal, today-unreadable, Completed and archived each have their own AC and
  test row; manual 320 px / keyboard rows for `HUMAN_ACCEPTANCE` (R16). F2.
- Context: OK — BR-010, BR-011, BR-012, BR-013, BR-014 (+ D24 out of scope), FR-022, FR-049,
  FR-050, FR-051, D35, D37, NFR-003, NFR-005, NFR-006, CF-02, CON-AC-01/06/07/09/10/11/15/16,
  epic §5/§6/§11, D-04-05/08/09/12/20/23/24/27/28/29, ADR-014, ADR-016 §3/§6, ADR-019 and the
  design README sections are met or named Out of scope. Opened and confirmed: epic CF-02 and
  CON-AC-11/15/16, BRD BR-010 and BR-011, design README EPIC-04 → From Goal Details,
  `decisions.md` D-04-09; no adjacent binding rule is missing.
- Faithfulness: OK — mockup 07 confirms `outline` + `w-full xs:w-auto`, the lock line copy and its
  condition (Completed, neither archived); nothing added beyond story, decisions and mockups.
- Boundaries: OK — contributions → goals only through `index.ts` (`requireGoal` export, as
  `requireToday`); goals never imports contributions (D-04-29); one `FormDialog` owner above
  trigger and content (pattern 03); `useSavedContribution` stays on the List with its throwing
  Provider (pattern 05); BFF and `lib/api` unchanged; `goalAddState` maps read-model fields for
  visibility only, the api still refuses (epic §3). F1, F4.
- Security: OK — no new route handler, cookie or token path; only display data (`FixedGoal`)
  reaches the client.
- Contract: OK — `POST /api/contributions` body and `201`/`200` → `created` match US-04-16-api
  AC-1 and D-04-24; refusal codes match `GOAL_REFUSAL_CODES` / D-04-20; no mirrored field, no
  vector set needed.
- Design (web): OK — mockup 07 states, mockup 06 inherited states, design README corrections,
  all UI states, `en` + `uk` for the one new key; reused keys exist in both files. F3, F5.
- Conventions: OK — none invented; Next.js choices cite `use-router.md`, `not-found.md`,
  `forbidden.md` (present under `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/`).
- Size and quality: OK — one button, one line, one fixed-Goal mode; the size exception is the
  story's own.
- Risk: OK — `normal` in story and spec.
