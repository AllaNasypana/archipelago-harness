---
artifact_type: specification_review
story: US-06-27-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-22T12:49:13Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-27-ops/story.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-27-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-27-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-27-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
---

# US-06-27-ops — Specification review

## Verdict

PASS — both blocking findings of version 1 are resolved in spec v2 and the fixes broke nothing next to
them; F3 and F4 stay non-blocking, and F3 is a choice for the owner.

## Earlier blocking findings

| # | State | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | Verification → Offline convention defines "soft refresh" as a `GET` of the page's own path whose query contains `_rsc=`, alone or after other parameters, and tells the owner to search for `_rsc=`. That matches the code: `contributionListHref` writes the filters into the query and `set-cache-busting-search-param.js` appends `_rsc` last. The count table, Results, the closing rule and Open points use the term; no `?_rsc=` count is left |
| F2 | resolved | Failure has a row for OF-2 part A: before Offline, open the Archive dialog again and wait until Archive Project is enabled. That matches `archive-project-dialog.tsx` (`isReady`) and `use-impact-read.ts` (offline the read fails at once) |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Coverage | Mapping of the deferred checks; OF-2 parts A and B | M1 is mapped with US-00-37-web AC-6, a reconnect with **no re-read due**. In both parts the click while Offline already makes a re-read due, so the refresh after Online also runs through the "last hold ended" effect of `use-page-reread.ts`: the count can be one even if the `online` trigger were broken. Only the Playwright check B3 isolates AC-6, under `next dev`. The spec follows M1's approved steps, so this is a choice | Owner's choice: (a) accept it and say in the mapping that AC-6 is seen only together with a held refresh; (b) add one short window per run: Offline, no click into the page, Online, count |
| F4 | non-blocking | Testability | OF-2 (A) Expected | The second press of Archive Project shows the same text in the same place. Part B says "a new toast"; part A does not say what shows that the second press ran | Name the sign: a second failed `POST` row in the Network panel |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1, C2 and every Spec-checklist item are in the spec.
- **Testability:** F4. The four runs, their order, the count and the observations asked are clear.
- **Tests (ops: Verification):** every AC has a named proof. F3 on what the count proves.
- **Context:** OK. The packet is unchanged since version 1 of this review, which opened at the source
  and found equal: BRD FR-004, FR-049, NFR-003 (cont., D30), D45; ADR-016 §6; D-06-26, D-06-40;
  D-05-18, D-05-19; US-00-37-web M1; epic review F1. D-06-26 was opened again now. No gap.
- **Faithfulness:** OK. "Exactly one soft refresh" goes beyond story AC-2 but comes from M1 and
  US-00-37-web AC-4 and AC-6. "Another Active Project" in place of Delta has a precedent (US-06-16-ops
  used Alpha), and Steps, Failure, OF-2 and Results all handle it.
- **Boundaries:** OK. Only the runbook and `implementation.md` change; no app code.
- **Security:** OK. Names only; `APP_ORIGIN` is a localhost value; no header value is recorded.
- **Contract, Design (web):** not applicable.
- **Ops:** OK. Failed setup, a run left midway, rollback and the local-only environment are stated;
  nothing of root §7 or §9 is touched.
- **Conventions:** OK. None invented; the `next start` step stays in the runbook.
- **Size and quality:** OK. The spec is 23,418 bytes.
- **Risk:** `normal` is right: no `high_when` entry applies.

For the human: the exact-one count has not been seen under `next start` before (spec → Open points).
A different number there is recorded as `not met` and may be a property of the production build rather
than a defect of the fix.
