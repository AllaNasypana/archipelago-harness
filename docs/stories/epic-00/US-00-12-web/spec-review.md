---
artifact_type: specification_review
story: US-00-12-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-28T14:36:22Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/spec.md, version: 2 }
verdict: PASS
---

# US-00-12-web — Spec review

## Verdict

PASS. Both blocking findings of v1 are resolved: the lifetime hook no longer imports from
`error-toast.tsx`, and AC-2 now states what happens when the focused toast is closed. What is
left is non-blocking.

## Previous findings (v1)

| #   | Status                        | Note                                                                                                                            |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved                      | `useToastLifetime(onExpire)` imports only `useToastPaused`. `TimedErrorToast` passes `() => toast.dismiss(id)`. No cycle.       |
| F2  | resolved                      | AC-2 covers closing the focused toast while others stay; the Test notes have a matching case.                                   |
| F3  | resolved                      | The Test notes list the fake-timer specs that change where they cross 10 s.                                                     |
| F4  | resolved                      | The lint open point is gone.                                                                                                    |
| F5  | resolved                      | AC-5 now reads "unchanged apart from the 10 s lifetime (AC-1)".                                                                 |
| F6  | still open (non-blocking, F6) | A1's mechanism changed: the hidden-tab pause is now built here. It stays under Open points for the human.                       |
| F7  | resolved                      | `TimedErrorToast` stays in `error-toast.tsx`, because moving it out would create a cycle. It is recorded for promotion (07/08). |

## Findings

| #   | Severity     | Area        | Spec location                                              | Finding                                                                                                                                                                                                                                                         | Fix                                                                                                                                                                            |
| --- | ------------ | ----------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F6  | non-blocking | Context     | Open points "A1 changed mechanism"                         | Carried over from v1. A1 said nothing would be built for the hidden-tab pause. The product now owns the timer (`duration: Infinity`), so it builds the pause itself (`isHidden`, `lib/utils/document-hidden.ts`). The behaviour stays as the human accepted it. | No spec change. The human sees it at acceptance.                                                                                                                               |
| F8  | non-blocking | Quality     | Components: `toast-pause-context.ts`, `use-toast-pause.ts` | `useToastPause` (owns the state and handlers) and `useToastPaused` (reads the context) differ by one letter. A reader will mix them up.                                                                                                                         | Planning gives the reader a distinct name, e.g. `useIsToastPaused`, or names the owner something like `useToastRegionPause`.                                                   |
| F9  | non-blocking | Testability | Test notes, AC-2 "closing the focused toast"               | jsdom does not reliably fire `blur` when a focused element is removed. sonner also keeps a dismissed toast in the DOM for about 200 ms. A test that only fires `blur` can pass while the real browser keeps the pause on.                                       | The plan's test removes the toast (Close, then advance past the exit) and asserts that the other toast is dismissed after its remaining time. It does not fake a `blur` event. |

## Checked

Sources opened: BRD FR-049 (lines 639–646, all four bullets), FR-015, EPIC-02 PRJ-BR-024,
PRJ-AC-019, PRJ-AC-031 and PRJ-AC-042, and decisions.md D-02-22 together with the D-02-14 supersede note. Each one
matches the packet, and no rule next to them binds this story.

- Coverage: OK. Story AC-1 to AC-5, C1 to C3, A1 and every Spec-checklist item are in the spec. The
  D-02-20 return target is in AC-3.
- Testability: F9. The boundaries are exact (10 000 against 9 999 ms; hover at 4 s, gone 6 s after leaving). Each edge
  case (pointer leaves while focus stays, a stacked toast closed, a replaced toast, the inline alert) has its own
  test note.
- Context: F6. Every Sources quote is either met or named Out of scope. The Drift items are not edited.
- Faithfulness: OK. The caller claims match the code: `leaveFor` in `use-edit-project-form.ts`,
  `use-project-state.ts` line 98, and `use-check-inbox.ts` `outcome.ok`. The `info` tone keeps its single caller (C1). No
  progress indicator is invented.
- Boundaries: OK. `src/hooks` imports `components/ui` and no feature. The helper lives in `lib/utils` (08). The
  context reader throws when its provider is missing (05). `toast.custom` builds the JSX at call time and sonner renders it
  inside `<Toaster>`, so the context reaches it. There is no BFF, business-rule or schema change.
- Security: OK. Route handlers, cookies, the session and logging are not touched.
- Contract: N/A (`depends_on: null`, no api call).
- Design (web): OK. The overridden mockup panels are named, D-02-14's position is kept by the style-less wrapper, the app
  shell is not touched, all UI states are listed, and the three removed keys appear with both their `en` and `uk` text.
- Ops: N/A.
- Conventions: OK. No new convention. The `Date.now()` inside the timer effect is justified against 12.
- Size and quality: F8. The spec adds four small files, which is justified because sonner 2.0.8 has no focus pause. It copies no rule text.
- Risk: OK (`normal`).
