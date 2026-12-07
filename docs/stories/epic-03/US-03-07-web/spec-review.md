---
artifact_type: specification_review
story: US-03-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T20:35:21Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-07-web — Specification review

## Verdict

PASS — the blocking finding of round 1 is resolved, the non-blocking ones are addressed, and no new blocking issue was found.

## Previous round

| # | Status | Where it is fixed |
| --- | --- | --- |
| F1 (blocking) | resolved | AC-6 and the rules row "archive / `project_archived`": the toast is shown on the re-read-ended edge, after a hook-driven close (`closeToTitle`) and title focus. This matches `useProjectState`, where the archive-error toast follows `setDialogOpen(false)` and `focusProjectTitle()`. |
| F2 | resolved | Rules row "restore / `project_archived`" now falls back to the title when the re-read shows the Goal not archived (D-03-28). |
| F3 | resolved | `useGoalState` names `useMutation` with no invalidation. |
| F4 | resolved | The local-copy option is gone; the single importer is `hooks/use-project-state.ts` (confirmed in code), and only the `.ts` is deleted. |
| F5 | resolved | The wrapper uses `empty:hidden`. |
| F6 | resolved | `features/i18n/utils/messages.spec.ts` exists and is named as the parity check. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F7 | non-blocking | Size and quality | Components, `use-goal-state.ts` | `mutationFn: postGoalTransition` does not match the signature `(id, action, redirectIfEnded)` the spec gives the request. The precedent wraps it in a closure (`(action) => post…(id, action, redirectIfEnded)`). | The plan states the closure; no spec change is needed. |
| F8 | non-blocking | Context | context.md → Sources | D-03-28 is not quoted in `context.md`, because the packet was built before the clarification recorded it. The spec cites it, and I checked it against `decisions.md` § D-03-28: the spec matches it (warning toast, no "try again", the dialog closes to the title, an immediate action keeps focus on its disabled control). | None for this story. |

## Checked

- **Coverage:** OK. Every story AC (1–5), C1, D-03-28 and every Spec-checklist item maps to a spec AC (1–6), Components, the BFF or Strings.
- **Testability:** OK. The error cases have their own AC (AC-2 failure, AC-3 failure, AC-6) and a rule row for each outcome.
- **Context:** OK (F8). Against their sources I checked:
  - BR-011 (BRD);
  - GOAL-AC-33, GOAL-AC-34 and GOAL-AC-43 (epic);
  - D-03-28 (`decisions.md`).

  The quotes match, and nothing next to them binds the story beyond the packet.
- **Faithfulness:** OK. Nothing is added beyond the ACs, the R-items and D-03-28.
- **Boundaries:** OK.
  - Pattern 07: `apiFailure` expects `[409, project_archived]`, and failures go out through `sessionFailureResponse`.
  - Pattern 08: file roles hold, and `focusPageTitle` moves to `lib/utils`.
  - Pattern 06: `useMutation` is used.
  - No business rule lives in the web: visibility is read from `archived` / `project.archived`.
- **Security:** OK. `withSameOrigin`, the body is never read, the token stays server-side, nothing is logged, and nothing retries (ADR-016 §6).
- **Contract:** OK. `archiveGoal` / `restoreGoal`, their errors and the D-03-17 body match the US-03-07-api spec. No vector set is needed.
- **Design (web):**
  - OK. The mockup 09 states, §6.1 corrections 6, 7 and 9, and README "Details actions", "Dialogs" and "Archived parent" are all covered.
  - `en` + `uk` exist for all 13 new keys.
  - The `warning` tone exists in `ErrorToastContent`.
  - `ConfirmDialog` exposes `isBusy` and `onCloseAutoFocus`.
- **Conventions:** OK. No new project-wide convention is introduced.
- **Size and quality:** OK (F7). The story is still small.
- **Risk:** OK. `normal` in the story and the spec.
