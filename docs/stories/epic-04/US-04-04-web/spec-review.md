---
artifact_type: specification_review
story: US-04-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-09T22:27:14Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-04-web — Specification review

## Verdict

PASS. v2 resolves both blocking findings of v1. The remaining items are non-blocking and go to
the plan.

## Previous findings

| #   | v1 severity  | Status                     | Evidence                                                                                                                                                                                                                                             |
| --- | ------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved                   | context v2 quotes FR-050 AC 1–2 and FR-051 AC 4, which match the BRD (lines 653–667). Spec AC-6 names each exit as guarded (Back, reload, tab close) or as unreachable behind the modal (pattern 03). AC-7 covers Ctrl/Cmd+Enter                     |
| F2  | blocking     | resolved                   | Components: `AddContribution` is the one page-level owner, so `refresh()` and the `none` → `rows` swap replace only triggers and blocks. `ContributionFormGate` always renders `AddContributionDialog`. AC-4 and UI states add the no-Goal-left case |
| F3  | non-blocking | resolved                   | Open points → Promote (10a) lists the client-only codes                                                                                                                                                                                              |
| F4  | non-blocking | still open (carried as N1) | UI states → Success gives the end state (page title). The mechanism goes to the plan                                                                                                                                                                 |
| F5  | non-blocking | resolved                   | Named as an assumption under Open points                                                                                                                                                                                                             |

## Findings

| #   | Severity     | Area        | Spec location                    | Finding                                                                                  | Fix                                                                                                                  |
| --- | ------------ | ----------- | -------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| N1  | non-blocking | Design      | UI states → Success; Open points | The trigger that holds the focus unmounts after the close                                | The plan names where `focusPageTitle` runs, and a test asserts the page title                                        |
| N2  | non-blocking | Testability | Route; Components                | The F2 fix depends on the dialog gate's `<Suspense>` staying revealed during `refresh()` | The plan adds a test: an open dialog keeps its values and `requestId` through a refresh that leaves no eligible Goal |

**N1.** Pattern 09a says that when the trigger is removed, the focus moves to the page title
through `focusPageTitle()`. Here the dialog has already returned the focus to the empty block's
trigger before the list re-read removes that trigger. The end state is testable (AC-3, AC-7), so
this does not block.

**N2.** `03-api-reference/04-functions/use-router.md` confirms that `refresh()` merges the payload
"without losing unaffected client-side React (e.g. `useState`)". The doc does not say what
happens to a `<Suspense>` fallback during a refresh. The spec runs the refresh in a transition,
which keeps revealed content visible, so the design holds. Only a test proves it for AC-4.

## Checked

- Coverage: story AC-1…5, C1–C5, D-04-27 and every Spec-checklist item are in the spec. Story
  AC-5 maps to spec AC-6 and AC-7. OK.
- Testability: each AC is observable. The duration oracle is explicit. Goal refused with no Goal
  left has its own case in AC-4. N2.
- Context: verified against their sources: FR-050 AC 1–2 and D35, FR-051 AC 1–4, NFR-005
  Dialogs (BRD lines 653–667 and 695), D-04-27 (`decisions.md`). Nothing next to them binds the
  story beyond the packet. OK.
- Faithfulness: the FR-049 toast is replaced by D-04-27 and named under Out of scope. Goal
  choices follow epic §3 and ADR-018. The gate-read assumption is named. OK.
- Boundaries: code lives in `features/contributions` plus shared `components/ui/form-dialog.tsx`.
  There is one extended leave guard, and `requireToday` leaves `lib/` (08). The BFF `POST` uses
  `withSameOrigin`, rebuilds the body and logs nothing (11). The adapter is the one mapping place
  (07). OK.
- Security: no token reaches the client. `session_*` goes through `sessionFailureResponse` and
  `useSessionEndedRedirect`. The Note is never logged. OK.
- Contract: every code, field and `201`/`200` exists in the US-04-04-api and US-04-16-api
  contracts (D-04-20, D-04-23, D-04-24). The Zod specs import `contributionVectors.durationMinutes`
  and `.note` (`stored`). OK.
- Design: mockup 06 states (except Daily total) and the mockup 01 empty states are covered. The
  D-04-05 sizing is met, the close control follows mockup 06 (`ghost iconSm`), and every new key
  has `en` and `uk`. N1.
- Conventions: no new project-wide convention. Promotions are listed for HUMAN_ACCEPTANCE. OK.
- Size and quality: within the story's justified size exception. There are no speculative props
  (R14). OK.
- Risk: `normal` in the story and the spec. OK.
