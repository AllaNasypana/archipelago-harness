---
artifact_type: specification_review
story: US-05-03-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-12T19:39:03Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-03-web — Spec review

## Verdict

PASS. Spec v4 applies the owner's F8 option (b) correctly and breaks nothing next to it. F9 is
still a Promote point for `HUMAN_ACCEPTANCE`.

## Earlier findings (v3)

| # | Status | Note |
| --- | --- | --- |
| F8 | resolved | Option (b) is applied. `onSettled` now runs the refresh for `unexpected` and `field_errors` as kind `settle`, in the hook's own transition. At its edge it only calls `remarkSentinel()` and blocks nothing: `isBusy` is saving or kind `answer`. A Back during a `settle` restarts it, as for the other kinds. There is a named hook test ("after %s the page re-read marks the sentinel again"), and the deferred row covers "Cancel following a `saveFailed`". |
| F9 | still open (non-blocking) | The owner-4 Note wording, pattern 07 `useStaleEdit` `reread` and pattern 08 `dropSentinel` remain Promote points (spec → Open points). |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F9 | non-blocking | Promote | Open points | As in v3. Owner 4 (the locked Note is read-only) departs from README → EPIC-05 Conflict / EPIC-04 Edit ("the fields disabled"). Owners 1 and 2 depart from patterns 07 and 08. | At `HUMAN_ACCEPTANCE`, update the README sentence and the pattern 07/08 lines, or record why they stay. |

## Checked

- **Coverage:** OK. Story AC-1–AC-5 map to spec AC-1–AC-5, R9 to AC-6, and R5 and R10 to AC-7. C1–C5 are covered, C1 and C4 as amended by the owner. Every Spec-checklist item is present.
- **Testability:** OK.
  - Each AC can be observed on its own.
  - The new `settle` kind has its own hook test.
  - The existing hook row "a 409" (`use-update-progress-form.spec.tsx:296`, `stale_write` through the BFF) is dropped, as Changed existing tests states. Its case is now the stale state (AC-1).
  - The test "flags a network error and lets the next press send the same version again" stays valid: `current.version` changes only on Reload.
- **Context:** OK. Re-opened these sources and the quotes match:
  - EPIC-05 PRG-AC-24 / 36 / 37 (l. 196, 212–213);
  - README → EPIC-05 Conflict (l. 540–545);
  - BRD FR-050 dialog bullet (l. 657, D35).
  No adjacent rule binds the story beyond the packet.
- **Faithfulness:** OK. `settle` is a GET re-read: ADR-016 §6 exempts queries, so "nothing is repeated" (AC-7) still holds. The owner's comments 1–4 and F8 (b) are recorded in `feedback`.
- **Boundaries:** OK.
  - `canUpdate` is computed server-side.
  - The `409` codes map in `lib/api/update-goal-progress.ts` (pattern 07).
  - `remarkSentinel` lives in `src/providers` with its helper in `history-sentinel.ts` (pattern 08).
  - The current `onSettled` (`use-update-progress-form.ts:57–64`) is the one place the change goes.
- **Security:** OK. No new route or cookie, and a `409` never ends the session.
- **Contract:** OK. The four `409` codes and `week_finalized` are in US-05-03-api → Errors. There is no DTO change and no vector set.
- **Design:** OK. Mockup states 08, 16, reloaded and locked are covered, and the R2 copy is given in `en` and `uk`.
- **Conventions:** OK. The spec follows ADR-012, ADR-016 §6 and ADR-020.
- **Size and quality:** OK. One layer; the F8 change adds one kind, no new layer.
- **Risk:** `normal`, as in the story.
