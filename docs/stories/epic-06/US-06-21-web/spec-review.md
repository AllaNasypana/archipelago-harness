---
artifact_type: specification_review
story: US-06-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T12:33:02Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-21-web — Spec review

## Verdict

PASS — spec v2 fixes both blocking findings of v1 (F1, F2) and the non-blocking F4 and F5; only
F3 remains, a judgement for the owner at HUMAN_SPEC_APPROVAL.

## Previous findings

| # | Status | Checked in v2 |
| --- | --- | --- |
| F1 | resolved | Tests → AC-5 row: Cancel, Escape, outside click × loading, failed; closes, no POST, focus on the opening button. |
| F2 | resolved | AC-6 now states the delivered outcomes, and they match `use-goal-state.ts` l.108–124 (`unexpected` while offered → stays open; `project_archived`, `goal_changed`, `unexpected` no longer offered → closes with toast). UI states splits the two action-failure rows. The four existing tests the AC-6 refusal row names exist in `use-goal-state.spec.tsx` (l.332, l.276, l.714, the `Complete 409` `it.each` l.754–771) and assert what the row says. |
| F3 | open (non-blocking) | Unchanged by design; for the owner. |
| F4 | resolved | Rows "AC-4 session, hook" and "AC-4 failed confirm" added. |
| F5 | resolved | `networkMode: 'always'` cites FR-019 / FR-020, D-06-26 by analogy. |

The fixes broke nothing next to them: AC-3/AC-4 unchanged, the states table stays consistent with
AC-6 (the read-failure and action-failure Banners still never show together).

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Conventions | Strings; Open points | The new plural objects have no `{count}`, so the spec narrows the `messages.spec.ts` check and changes the pattern 10 sentence "each with `{count}`". ADR-020 only requires that `formatPlural` fills `{count}`, so no ADR is broken. Still, this loosens an existing promoted check. | Owner confirms at HUMAN_SPEC_APPROVAL. The other option is two non-plural keys chosen by the code, but that would lose the `uk` `few`/`many` forms. The narrowing is the better fit. |
| F6 | non-blocking | Tests | Tests → AC-6 | The new component row asserts the still-offered Banner for `500` / network only; the existing `use-goal-state.spec.tsx` failure `it.each` (l.246, l.684) also covers 400/403/404 → the same `unexpected` Banner, so nothing is lost. | None needed; PLANNING may reuse those tests. |

## Checked


- Coverage: OK. Story AC-1..AC-4 → spec AC-1..AC-6. C1–C5 and every Spec-checklist item are in the spec (states table, keys, `formatList`, focus, R8 Cancel, R4 path).
- Testability: OK (F1, F2 resolved).
- Tests: OK (F1, F4 resolved; F6 non-blocking). Existing specs the change breaks are named for PLANNING (Open points). The stated `formatList` and range outputs were re-run on local Node: `en` "A, B, and C"; `uk` "A, B, C, D і E", "23–29 лист. 2026 р.", "30 лист. – 6 груд. 2026 р.", "28 груд. 2026 – 3 січ. 2027 рр."; `uk` plurals 1/2/5 → one/few/many.
- Context: OK. I compared these sources with the packet's quotes and found no extra binding text next to them: BRD BR-010 (cont., D45) l.202, FR-019 / FR-020 D45 criteria l.485–493, D45 l.1262, EPIC-03 GOAL-AC-23/24/28, README → EPIC-03 Dialogs l.392 and EPIC-02 Archive dialog l.302. The quotes outside the spec's scope are named Out of scope.
- Faithfulness: OK (F2, F5 resolved). The removed bullets (C2), the year ranges (C3), and the loading and failure texts (C4) match the clarification. The serial comma is `Intl.ListFormat` output, flagged.
- Boundaries: OK. The GET handlers follow `app/api/goals/[id]/progress-events/route.ts` (no `withSameOrigin`, `no-store`, `bffErrorResponse`, no session ended, D-03-41). The adapters are server-only, as `get-expected-attention.ts`, with `satisfies …Data['url']`; the generated types exist in `packages/api-client`. `AffectedWeek` is type-only into `features/goals/types.ts` (as `Goal`). The parts sit flat in `goal-details-gate/` (pattern 08). No `Intl` outside `features/i18n` (ADR-020). The web derives no week (ADR-014).
- Security: OK. A read of the caller's own Goal, authorized by NestJS; no token reaches the client; `useSessionClearRedirect` on a session 401; no logging.
- Contract: OK. Paths, `operationId`s, `weeks` / `staysInCurrentWeek` and the 401/403/404 codes all exist in the US-06-21-api spec. Its `400 validation_failed` becomes `unexpected` → `failed`, which is acceptable because `goalId` comes from the page. No mirrored field.
- Design (web): OK. Mockup states 10/14 with the README correction (C1). Every UI state has its row. The two Banners never show together. Every new key has `en` + `uk` with its plural categories. No new token.
- Conventions: F3. `formatList` is a new ADR-020 style with `en`/`uk` expectations in the spec.
- Size and quality: OK. Small, single-layer, no speculative options.
- Risk: OK (`normal`).
