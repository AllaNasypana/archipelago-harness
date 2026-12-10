---
artifact_type: specification_review
story: US-04-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T20:28:49Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-08-web — Specification review

## Verdict

PASS — every story AC, clarification decision (C1–C3, A1) and Spec-checklist item is in testable
ACs that match the delivered api contract and the web patterns; three non-blocking findings.

## Findings

| #   | Severity     | Area         | Spec location             | Finding                                                                                                                                                                                                                                                                                                                     | Fix                                                                                                                                                                                                   |
| --- | ------------ | ------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Faithfulness | AC-6, Open points 1       | `409 stale_write` whose re-read lacks the row because an Edit moved it outside the URL filter takes the silent "deleted" exit although the entry still exists. This follows C2 ("re-read without the row → deleted") and A1 and is recorded, so it is not a spec defect; it is a UX gap the human should see at acceptance. | Keep as written; the plan gives the `gone` branch its own test, and the review lists it under "For the human". A change (e.g. a single-entry read) needs a new human decision, not a spec edit.       |
| F2  | non-blocking | Faithfulness | AC-6 "unchanged" branch   | `unchanged` (no cached data, or the same `version`) → the `failed` banner is not in C2; it is filled from pattern 07 (same `version` again → unexpected) and `toReloadedRow`'s "missing data is never gone". Consistent with the rules, and the spec cites the source.                                                      | None needed; the plan keeps a test for it.                                                                                                                                                            |
| F3  | non-blocking | Size/quality | Components → `requests/…` | `requests/delete-contribution.ts` exports `deleteContribution`, the same name as the server adapter `lib/api/delete-contribution.ts`; sibling browser requests carry the HTTP verb (`patch-update-…`, `post-create-…`).                                                                                                     | The plan may name it in the sibling form (e.g. a `delete-…` request whose function name differs from the adapter's) so a search does not mix the client request and the server adapter. Not required. |

## Checked

- Coverage: OK — story AC-1 → spec AC-1; AC-2 → AC-2; AC-3 → AC-3/AC-4; AC-4 → AC-4–AC-7; AC-5 →
  AC-2 (320 px) + manual check; C1 → AC-5, C2 → AC-6, C3 → AC-1, A1 → stale handling; every
  Spec-checklist line (placement, owner outliving the row, focus on open / cancel / delete /
  locked, strings, `destructive` variant + `theme.spec.ts` pairs, seven UI states, BFF + adapter +
  outcome, invalidation without retry, `wrap-anywhere`, ADR-001 tests) is in Design.
- Testability: OK — each outcome has its own AC and its own test line; pending, double activation,
  focus targets and "no toast" are observable by role and name.
- Context: OK — every Sources quote is met or named Out of scope (BR-009/011/015, CON-AC-28/31,
  §10 EPIC-05, NFR-003, D-04-10 → api; FR-049 AC 1–2 → D-04-27; NFR-005 Tables, NFR-007). Opened
  and confirmed against source: FR-025 (BRD l. 507–510), EPIC-04 §6 Delete dialog and CON-AC-29 /
  CON-AC-32 (epic l. 149–152, 240–243), D-04-31 (decisions.md), ADR-016 §5, design README EPIC-04 →
  Edit / Delete / Restricted rows (l. 472–486). No adjacent binding rule is missing; Restricted
  rows' Restore button belongs to another story and the spec leaves the badge unchanged.
- Faithfulness: F1, F2 (non-blocking); nothing contradicts BRD → epic → PRD; the R4 row label over
  mockup 13's "Delete: <Goal name>" is recorded as drift.
- Boundaries: OK — no business rule re-implemented (`isEditableContribution` only gates display;
  the api decides); feature files per pattern 08 (context file in `components/` as Edit's);
  adapter in `lib/api` with `getLiveAccessToken`, timeout, `apiFailure` (pattern 07); handler
  `withSameOrigin` + `sessionFailureResponse` (pattern 11); outcome mapped by `code`, `401` via
  `redirectIfEnded` as `patch-update-contribution.ts`; local `ConfirmDialog` (pattern 03); no
  `useMemo`/`useCallback` (pattern 01); no `bff` schema change.
- Security: OK — no token reaches the client; CSRF via `withSameOrigin`; session codes end the
  BFF session; nothing logged; authorization stays in NestJS (`403` → generic failure).
- Contract: OK — `DELETE /api/v1/contributions/{id}`, no body, `204`, and every code
  (`400`, `401` ×2, `403`, `404`, four `409`) match US-04-08-api → Errors and the generated
  `DeleteContribution*` types; no mirrored field, so no vector set (api → Shared vectors: none).
  Next.js: `DELETE` export cited from `01-app/03-api-reference/03-file-conventions/route.md`
  (verified, l. 24).
- Design (web): OK — mockup 13 states and mockup 01 rows named; corrections README EPIC-04 →
  Delete, Foundations → Actions / Templates / Dialogs / Messages / Mobile applied; Locked and
  Changed-elsewhere states added per C1/C2; `en` + `uk` for all 13 keys; `Banner` warning and
  destructive tones both `role="alert"` (verified in `banner.tsx`).
- Conventions: OK — `destructive` variant is D-04-05 + design README, not invented; the existing
  `danger` (text) variant is left as is; no new token.
- Size and quality: OK — one owner, one dialog, one action, one route method; F3 is naming only.
- Risk: OK — `normal` matches the story; no session, schema or security-boundary change.
