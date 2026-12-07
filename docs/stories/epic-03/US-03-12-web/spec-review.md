---
artifact_type: specification_review
story: US-03-12-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-04T14:00:34Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-12-web — Spec review

## Verdict

PASS. Spec v3 resolves both non-blocking notes of review v2 (F4, F5), which the human raised at
HUMAN_SPEC_APPROVAL. Nothing else changed. Every story AC, D-03-35 and every Spec-checklist item
still has a testable AC and a named test. There are no new findings.

## Previous findings

| #   | Status   | Where resolved                                                                                                                                                                                                                                                                  |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | resolved | Open points name `apps/web/docs/patterns/09-styles.md` as the only promotion target for `--warning-text` and `.inline-row`. The module map is dropped.                                                                                                                          |
| F5  | resolved | Styles → `.inline-row` is fixed to exactly `flex flex-wrap items-center gap-2`. This is the set at `goal-details.tsx` l.58 and l.75 (verified), so those rows keep their look. The mockup's `gap-x-2 gap-y-1` is named as deliberately not adopted, so the plan has one choice. |

## Findings

None.

## Checked

- **Coverage:** OK. Story AC-1 maps to spec AC-1 + AC-5, AC-2 to AC-2, and AC-3 to AC-3. AC-4 covers the checklist's "own type and body check". Every checklist item is present: the badge component, one home for the row, the token's name, value and pair, the P2 visible change, `goals.details.overdue` en/uk, the tests, the fixtures, and the manual check at 320–1440 px.
- **Testability:** OK. Each AC has its own test row. The invalid bodies (missing, `null`, `"true"`, `true` with a null Deadline) are a separate AC from the `false` cases.
- **Context:** OK. Every Sources quote is met or named as enforced by the api (D13, epic §2.5/§7 "today"). I re-checked FR-021 (BRD l.481), D13 (l.986), D-03-35 (`decisions.md` l.535), and README "Goal statuses" (l.91) and EPIC-03 "Overdue" (l.355) against their sources. They match, and no rule next to them binds the story.
- **Faithfulness:** OK. The null-Deadline consistency check rests on api AC-2. It validates the body and does not compute Overdue (ADR-014, ADR-020). `--warning` is unchanged. The spec adds no list badge and no title badge. The departure from the mockup's gap is explicit and was asked for by the human.
- **Boundaries:** OK. The read stays in server-only `lib/api` (pattern 07). `Goal` and `isGoalBody` are unchanged for the list and mutation reads (D-03-34). `GoalRead` stays assignable to `Goal` for Edit Goal. There is no BFF route (ADR-019). The badge is a directive-free UI component that gets its label as a prop (pattern 08).
- **Security:** OK. The only new browser-visible output is the rendered badge. There is no cookie, CSRF or logging change.
- **Contract:** OK. `GoalReadResponseDto.overdue` is required (api AC-2). There are no new error codes and no mirrored fields, so no vector set is needed.
- **Design (web):** OK. The spec covers mockup 09 "Active · overdue", the README badge and Details-only rules, all UI states, and en "Overdue" / uk "Прострочено".
- **Conventions:** OK. The new token has its pair in `theme.spec.ts` (pattern 09a): `#b45309` on `#fef6e7` gives 4.67:1. The current `.badge-warning` is `text-warning` (`components.css` l.116), and `--warning` is `#d97706` (`theme.css` l.41), as the spec assumes. `.inline-row` follows pattern 09's rule that a class set used twice moves to one home. No ADR is needed.
- **Size and quality:** OK. The story is still small, with no speculative layers.
- **Risk:** OK. Both say `normal`.
