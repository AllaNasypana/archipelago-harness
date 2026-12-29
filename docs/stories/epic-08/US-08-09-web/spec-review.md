---
artifact_type: specification_review
story: US-08-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T22:08:59Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
verdict: PASS
---

# US-08-09-web — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved and the fixes broke nothing next to them; one
choice is left for the human (F4) and one small test note for the plan (F6).

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Coverage | AC-7; Your Reflection → fields | Text of a **failed** save stays editable with Retry when the review turns finalized, without the banner. C3 and the story Note say "read-only fields". The spec keeps the delivered behaviour, which the clarification's Out of scope supports and `your-reflection-saving.spec.tsx` ("keeps unsaved text when the review says finalized, until it is saved") asserts. The case is rare: a failed save holds the page re-read. | For the human: accept as delivered (recommended; Retry then gives the read-only state), or ask for the read-only state at once. |
| F6 | non-blocking | Tests | BFF and data; Tests | The spec invalidates the overview and Contributions queries whenever the call settles; the Tests assert it after a success and on "Page left", not after a failed call. Unchanged text that the first review missed; it would not make the story fail. | `PLANNING` can add the assertion to the AC-5 row of `409`, `500` and network error. |

## Findings of version 1

| # | Status | Evidence in version 2 |
| --- | --- | --- |
| F1 (blocking) | resolved | AC-6 and the row "finalized, offline" state what is read (nothing), what the page shows and where the focus goes; the sentence above the table names the same exceptions; Tests: "AC-6: offline after `204`". The claim that `usePageReread` reads both parts on `online` holds in the code: it invalidates the queries and runs the refresh |
| F2 (blocking) | resolved | On a finalized week answers that were not read again are "not read" with Try again until a read succeeds, also after a failed call found finalized. The answers held stay only while the review is pending or not read. Tests: "AC-6: answers not read" |
| F3 (blocking) | resolved | (a) the number of `POST` requests is in the AC-5 rows, online and offline; (b) row "AC-4: the review"; (c) the row "Page left while finalizing" asserts the invalidated queries |
| F4 (non-blocking) | open | above |
| F5 (non-blocking) | resolved | D31 is no longer cited by an AC |

## Checked

- **Coverage:** every story AC, C1–C5 and each item of the Spec checklist is in the spec; F4.
- **Testability:** OK. Each combination of answer and re-read has one result, offline included; the row
  table is ordered.
- **Tests:** F6. Every AC and UI state has a row whose level can observe it. The existing browser case
  for the current week exists and asserts the overview.
- **Context:** all 95 quotes of the packet stand word for word in their sources. Sections opened again:
  BR-029, FR-043, D-05-22 and the WR-AC table. No binding rule is missing.
- **Faithfulness:** OK. "Not read" after the tab's own finalization follows D-05-22; closing without an error
  follows C4; no Finalized status is shown before the server confirms it (§10.1).
- **Boundaries:** OK. No business rule in the web; file roles, `server.ts` export and flat single-owner
  parts follow pattern 08; errors are mapped in `lib/api` (07).
- **Security:** OK. `withSameOrigin`, rebuilt body, `sessionFailureResponse`; no token reaches the client;
  no answer or version in a log or URL.
- **Contract:** OK. Endpoint, both fields and their ranges, `200` body, `409 week_review_changed` and
  `reviewVersion` match US-08-09-api; no shared vectors are needed.
- **Design (web):** OK. Every text equals the mockup text quoted in `context.md` or the decision (C1–C3, C5); the
  classes named exist in pattern 09. The mockup file itself was compared in version 1, and Feedback addressed
  names no change there. Every key has `en` and `uk`; app shell unchanged.
- **Conventions:** OK, none invented.
- **Size and quality:** OK. One flow of one page; no speculative option.
- **Risk:** OK. `normal`: the session boundary is used, not changed.
