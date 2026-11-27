---
artifact_type: specification_review
story: US-02-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T20:19:03Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-05-web — Specification review

## Verdict

PASS. The spec covers story AC-1–AC-5, C1–C5 and every Spec-checklist item. It stays inside the BFF boundary and uses only the api spec's two operations. The findings are non-blocking points for `PLANNING`.

## Findings

| #   | Severity     | Area             | Spec location                | Finding                                                                                                                                                                                                                                                                               | Fix                                                                                                                                                                  |
| --- | ------------ | ---------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability      | Components, Behavior → Focus | The dialog exists only in the Active branch. The Archived re-read unmounts it in the commit where `isRefreshing` ends, before the edge effect sets the success ref. Title focus (AC-3, C3) then depends on when Radix runs `onCloseAutoFocus`, and `archiveButton` is already `null`. | Make one path deterministic: keep the dialog mounted regardless of `status`, or focus the title in the edge effect. Test focus after success and after C2 "reached". |
| F2  | non-blocking | Behavior         | Behavior → Restore failure   | The Restore failure toast uses `useErrorToast`, which dismisses it on unmount. A `403`/`404` re-read (Not Found) unmounts the caller, so the toast disappears. The Archive "reached" toast uses `showErrorToast` directly, so their lifetimes differ.                                 | State that Not Found replaces the toast, or use `showErrorToast` directly (pattern 07, a refresh that may unmount).                                                  |
| F3  | non-blocking | Size and quality | BFF and data, `requests/`    | Two different functions are both named `postProjectTransition` (the `lib/api` helper and the browser request).                                                                                                                                                                        | Rename the `lib/api` helper (e.g. `callProjectTransition`).                                                                                                          |
| F4  | non-blocking | Design           | Archive "reached", Strings   | The C2 "reached" toast shows `errors.unexpected` right after the alert showed `archiveDialog.error`: two messages for one attempt.                                                                                                                                                    | Consider `archiveDialog.error` as the toast title; settle it in the plan.                                                                                            |
| F5  | non-blocking | Testability      | `project-details.tsx`        | `ProjectStateActions` keeps its state across the status change only if its position in `actions` is stable (Edit as a conditional sibling). The spec states the intent, not the constraint.                                                                                           | Name the constraint in the plan, and prove with a test that the hook state survives a status change.                                                                 |

## Checked

- **Coverage:** OK. Story AC-1–AC-5 → spec AC-1–AC-5. AC-6/AC-7 carry the BFF, i18n, a11y and 360 px rules. C1–C5 and every Spec-checklist line are present.
- **Testability:** OK. Cancel, pending, error and C2 branches are separate; F1, F5.
- **Context:** OK. Each Sources quote is met or Out of scope. Verified at source: FR-015 (BRD), PRJ-BR-016/023, PRJ-AC-022–024/029–031/040, UF-04/06 (epic), ADR-016 §6. The quotes match. The neighbours PRJ-AC-025–028/032–034 are api/later-epic effects. No gap.
- **Faithfulness:** OK. The copy and the fourth bullet come from mockup 03 (C5). No Archive toast (R6, UF-04 step 5).
- **Boundaries:** OK. File roles per §8. The `lib/api` adapters are server-only and use the generated types. `withSameOrigin` + `sessionFailureResponse`; no token reaches the client and the `bff` schema is unchanged.
- **Security:** OK. CSRF is covered (epic §9, pattern 11). Session codes go through `useSessionEndedRedirect`. No body is forwarded and nothing is logged. PRJ-AC-037.
- **Contract:** OK. Both operations, the empty body, `200` and the absence of `409` match the api spec. `ArchiveProjectData`/`RestoreProjectData` are generated. No mirrored field, so no vectors.
- **Design:** OK. Mockup 03 states and the corrections are in: success on Details, error in the dialog, `success` tone, 09a over the pending labels. `en` + `uk` for every key. Only existing tokens are used.
- **Conventions:** OK. No new convention. The cited Next.js docs exist.
- **Size and quality:** OK. The story is small; F3 is a naming point.
- **Risk:** OK. `normal`: the existing session plumbing is reused, with no session, cookie or authorization change.
