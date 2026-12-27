---
artifact_type: specification_review
story: US-08-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T07:23:11Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-01-web — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved, and the fixes broke nothing next to
them. One non-blocking choice (F4) is left for the human.

## Previous blocking findings

| # | State | Evidence in spec.md version 2 |
| --- | --- | --- |
| F1 | resolved | (a) "AC-1, AC-7: real data" uses 52 weeks, so 25 + 25 + 2 rows: the first Enter on Load more leaves a further page, and the focus is asserted while pending and after; the second reaches the last page and the link of row 51. 52 is the most the move-back command accepts. (b) "AC-7: focus on failure" asserts the focus on Try again while pending and after a second failure, then on the page title. (c) "AC-7: 320 px" names retrying |
| F2 | resolved | New component row "Load error: later re-read": mounted again with the same query cache, the read fails, the error block replaces the rows. `usePagedList` does this: a failure without a mark of the return re-read gives `error`, and `QUERY_DEFAULTS` sets no `staleTime`. The spec's reason for not citing the existing hook test is right: that test starts from a mutation |
| F3 | resolved | "AC-5: loading" asserts four skeleton rows in the table frame. The cited `goal-progress-history.spec.tsx` counts `.data-table-skeleton-row`, so an empty page fails the case |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Design | Design → Departures from the mockup | Try again of the load error is `outline` with `RefreshCw`; the mockup draws the primary button with another icon. C2 settles wording only, so this look is the spec's own choice. | For the human at approval: (a) keep it, as on the delivered lists (recommended); (b) follow the mockup. |

## Checked

The whole checklist was gone through again on version 2. Points marked "v1" were established in the
first review on text that has not changed, and were not repeated.

- **Coverage:** OK. AC-1…AC-5 of the story, C1, C2 and every Spec-checklist item are in the spec;
  AC-6 and AC-7 come from web-patterns §7 and NFR-005 / NFR-006.
- **Testability:** OK. Each AC is observable alone; failures and the ended session have their own.
- **Tests:** OK. Every AC, UI state, failure row and Accessibility step has a row that can observe it.
  The five existing tests the spec names exist under those titles.
- **Context:** OK. Opened again at the source and equal to the packet: BRD BR-028, FR-040, NFR-005,
  NFR-006, D59, D62; epic WR-01, WR-AC-01, 02, 04, 36, 46, 48, 49; design README → EPIC-08 Overview;
  ADR-021 Decision. The other quotes: v1. WR-AC-47 (invalid `week`) is not quoted, but its rule is
  (FR-040) and it is out of scope here (US-08-02-web).
- **Faithfulness:** OK. No filter, count or figures; the empty state has no action; no toast on a
  failed read (Foundations → Messages gives it a state block).
- **Boundaries:** OK. File roles (§8), one list in one place (ADR-019), no week or date computed in
  the web (ADR-014), dates through `features/i18n` (ADR-020), NestJS called only from `lib/api`.
- **Security:** OK. A `GET` with `no-store`, no `withSameOrigin`, no cookie write and no session end
  (§7, §11); the bearer stays on the server; authorization is the api's; nothing is logged.
- **Contract:** OK. Path, `limit`, `cursor`, the page and item fields and the `400` / `401` codes
  match US-08-01-api; the generated types: v1. No vector set applies.
- **Design:** F4. All seven mockup states, the corrections and `en` + `uk` for every key are there
  (texts against `reflection.js`: v1). `usePagedList`, `LoadMore`, `Button keepFocus` and
  `useDashboardRetry` say what the spec claims. The 66 px measurement at 768 px was not repeated in
  either review; the browser row "Table at 320, 640 and 768 px" checks its outcome.
- **Ops:** not applicable.
- **Conventions:** OK. None invented; the Open points are left to PLANNING rightly.
- **Size and quality:** OK. One page, one read; no speculative option or layer.
- **Risk:** OK. `normal`, as in the story: a read-only web page.
