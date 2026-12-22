---
artifact_type: specification_review
story: US-06-06-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T19:31:30Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-06-web — Spec review

## Verdict

PASS: v4 fixes F13. Only the release click is ignored, the ignore has a stated end, and a test
plus two deferred rows cover a drag that ends with no click. No blocking finding remains.

## Previous findings

| #   | Status                | Note                                                                                                                                                                                                                       |
| --- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F6  | open (owner's choice) | Unchanged (R4). It goes to the owner at HUMAN_SPEC_APPROVAL.                                                                                                                                                                 |
| F9  | open (packet)         | Unchanged. It is not a spec issue (C1 supersedes the packet's one-line summary).                                                                                                                                             |
| F10 | open (non-blocking)   | Unchanged. The choice (a)/(b)/(c) from v2 stays with the owner or PLANNING.                                                                                                                                                 |
| F13 | resolved              | AC-1 limits the ignore to the release click. Components → `use-plan-reorder.ts` ends it after the drag end's event turn or on the next `pointerdown` / `keydown`. Tests → AC-2 adds "drag end, no click, a later click picks up". The deferred mouse and touch rows add release off the handle and a tap after a touch drag. |

## Findings

| #   | Severity     | Area        | Spec location                                   | Finding | Fix |
| --- | ------------ | ----------- | ----------------------------------------------- | ------- | --- |
| F14 | non-blocking | Testability | Components → `use-plan-reorder.ts` (the ignore's end) | "Cleared after the drag end's event turn" means after the current task. Browsers dispatch `pointerup`, `mouseup` and `click` in one task, but they run a microtask checkpoint after each listener. A `queueMicrotask` / `Promise` clear would therefore run before the release click arrives, and that click would pick the row up. | PLANNING: clear with a task (`setTimeout(0)`) or on the next `pointerdown` / `keydown`, not a microtask. The jsdom case "click in the same event turn" should dispatch the click synchronously after the drag-end handler, with no `await` between them. |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1 to C5, every Spec-checklist item and the README amendment are covered.
- **Testability:** OK. F14 is guidance for PLANNING, and F10 is carried. Every AC keeps an automated part. The F13 fix has a jsdom case and real-browser deferred rows.
- **Context:** OK. Only `spec.md` changed since the v3 review, and v4 changes no quote. The earlier checks of FR-028 D41 (BRD l.533), D41 (l.1217), NFR-005 Tables (l.702) and README Reordering (l.597) still hold.
- **Faithfulness:** F6 carried. The F13 fix adds behaviour only to meet AC-2 "Activating it picks the row up". Nothing new is invented.
- **Boundaries:** OK. Pattern 08 roles are unchanged, with no BFF or business-rule change.
- **Security:** OK. There is no new request, cookie or route.
- **Contract:** OK. `goals` order (US-06-02-web AC-3) and the Expected key as ordered IDs are unchanged.
- **Design (web):** OK. Mockup `reorder`, C1, the header, the `grip` variant, the `neutral` tone and `en` / `uk` for all six keys are covered.
- **Conventions:** OK. The `grip` variant follows §9a, and its promotion is listed.
- **Size and quality:** OK. The story is still small.
- **Risk:** OK. `normal` matches the story.
