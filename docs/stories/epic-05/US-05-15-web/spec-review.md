---
artifact_type: specification_review
story: US-05-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-14T17:56:32Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/spec.md, version: 3 }
verdict: PASS
---

# US-05-15-web — Spec review

## Verdict

PASS. Spec v3 fixes F8–F10 and the fixes break nothing next to them. F4 and F5 remain owner
choices for HUMAN_SPEC_APPROVAL, and F11 is a wording note.

## Earlier findings

- F8 resolved. AC-4 now keeps both rows and Empty. `usePagedList.view()` returns
  `'rows'` / `'none'` from its data on a marked failure. The Contributions section keeps
  `count 0` as `'empty'`. `use-goal-list-empty-when.ts` is under Components with its reason,
  and the code bears that reason out: `GoalList` returns `null` on `'none'` (`goal-list/index.tsx`
  l.19) and the gate reads `!isError`. The spec excludes `use-project-list-create-visibility.ts`
  with a correct reason: with data present it decides from `data` / `isPlaceholderData` only.
  The UI-states rows and the tests are added.
- F9 resolved. The Good data rule marks only `status === 'success'` queries, or a kept failure
  whose settled mark still matches. A query that shows the error block is not marked, so after a
  failure caused by the user's own mutation a later background failure keeps the error block.
  Contributions keeps the outcome it last showed, so a shown `failed` stays `'error'`. AC-5
  states this, and both readers have the sequence test.
- F10 resolved. The setter is now `setRereadHold` everywhere (Components, leave-guard row).
- F4, F5 are still open. They are non-blocking owner choices and are listed under Open points.

## Findings

| #   | Severity     | Area             | Spec location                         | Finding | Fix |
| --- | ------------ | ---------------- | ------------------------------------- | ------- | --- |
| F4  | non-blocking | Faithfulness     | Open points / Focus after remount     | Carried over. D-05-23 says "field". Restoring focus to buttons, radios and the Deadline trigger goes beyond that word. | Owner picks (a) or (b) at HUMAN_SPEC_APPROVAL. |
| F5  | non-blocking | Faithfulness     | Open points / AC-1 merge              | Carried over. Under A3, triggers that arrive during a long hold do not invalidate again. D-05-19 says "queries are not held". | Owner picks (a) or (b) at HUMAN_SPEC_APPROVAL. |
| F11 | non-blocking | Size and quality | Components, `use-goal-list-empty-when.ts` row | Read literally, `(!isError \|\| useBackgroundFailure(...))` calls a hook conditionally (rules of hooks). | The implementor calls `useBackgroundFailure` unconditionally and then combines the result. Lint catches it otherwise. No spec change needed. |

## Checked

- Coverage: OK. Story AC-1…AC-4, D-05-22, D-05-23, A1–A4 and every Spec-checklist item are in
  AC-1…AC-6 or Out of scope.
- Testability: OK. AC-4 / AC-5 now have one rule per reader. The mark lifecycle (pending → settled
  → dropped, a mutation start drops pending marks) is deterministic. Each focus row has its own test.
- Context: OK. D-05-18, D-05-19, D-05-22 and D-05-23 were checked against
  `docs/stories/epic-05/decisions.md` l.306–400. The packet quotes match. D-05-22 and D-05-23 are
  now DECIDED and agree with the clarification. Nothing next to them binds the story beyond the
  packet.
- Faithfulness: OK. AC-5's "only data shown as good is kept" follows D-05-22 ("rows are known to be
  out of date"). F4, F5.
- Boundaries: OK. The module store is justified because the `UnsavedChangesDialog` sits above
  `QueryProvider`. `src/hooks` imports no feature, and the file roles follow pattern 08. Business
  rules are untouched.
- Security: OK. No route, cookie, token or session change, and D-03-41 is unchanged.
- Contract: OK. No api call and no vector set.
- Design (web): OK. No mockup state, no string, the shell is untouched; `en`/`uk` does not apply.
- Conventions: OK. `router.refresh()` comes from `next/navigation` with its doc cited. The Promote
  is left to HUMAN_ACCEPTANCE.
- Size and quality: OK. The story is large but within its stated size exception. F11.
- Risk: OK. `high` in both the story and the spec.
