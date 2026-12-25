---
artifact_type: specification_review
story: US-07-01-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-24T00:36:16Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-ops/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
---

# US-07-01-ops — Spec review

## Verdict

PASS — F2 of the first review is resolved in spec v2 and nothing blocking is left. F1 and F3 are for the human.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Faithfulness | Out of scope, W rows | `infra/AGENTS.md` (last bullet) asks a later pass to re-run every row a fix changed. Context Q2 lists W-22, W-24, W-28 and W-29 as changed by this epic (shared rounding button and version choice, cell padding). The owner chose the narrower set (C2), so their kept results come from a build before the change | Owner's choice, already made. Option: the results say "kept by the owner's decision C2, although the epic changed shared parts of these rows" |
| F2 | blocking, **resolved** | Testability | Verification → Conventions; Part 1, accounts S and B | v1 did not say where the rows of S and B start | Done in v2: every DB row starts with Cmd+L, the address, Enter and Tab through the sidebar, with no click; setup comes before the start; later steps go on from the page they reached |
| F3 | non-blocking | Faithfulness | P-25; Open points | WF-8 (a new long name) replaces G-Search as the seventh Goal, unlike context R7 and assumption A1. It fits AC-2 ("long names") and leaves two unplanned Goals to check | For the human: accept, or keep G-Search and only WF-7 as the long name |

## Checked

- **Coverage:** OK. AC-1 to AC-4, C1 to C5 and the Spec checklist are all placed. The `tests.md` files of the epic
  hold four deferred checks (US-07-01, 02, 03 and 07-web); they map to DB-9 and DB-22.
- **Testability:** OK, F2 resolved. I read DB-1 to DB-22 again with the new start rule. It agrees with `infra/AGENTS.md` and
  runbook §4 ("Reach the page by keyboard"). DB-7 stays valid: the typed address only opens the row, and each return
  is by link or Back.
  Failure and recovery cases are stated, including a missed week and a failed P row.
- **Tests (Design → Verification):** OK. Each AC has a proof. The runbook passes `prettier --check` today and
  `pattern-check.mjs --gate` runs clean.
- **Context:** OK. Compared with their sources and equal: NFR-005, NFR-006, BR-020, BR-025, BR-026, D56, AD-AC-03,
  30, 47, 51, 52, D-07-08 and `infra/AGENTS.md` → Recorded pass. The packet leaves out the NFR-005 exception for the
  Weekly Focus form and BR-020 D41; neither binds a Dashboard row.
- **Claims about the code:** OK, by reading, not by running the application.
  - Tab order, plan link, disabled or absent version pills, and About rounding only with time: the Dashboard components.
  - The next steps of account A in the order DB-10 to DB-18: `require-next-step.ts`, `next-step-view.ts`.
  - Four insights with P-25 and P-26: `insights.ts` (10 pp threshold, at most four). This assumes no large other
    entries in that week on S; DB-6 records the Goals named.
  - Focus after Try again and after closing the linked dialog: `use-dashboard-retry.ts`, US-07-04-web AC-1, AC-2, AC-4.
  - Names in P-25 and DB-10 fit the 100-character limit. The quoted English texts match `en.json`.
- **Faithfulness:** F1, F3. Nothing contradicts a quoted rule.
- **Boundaries, Security:** OK. One runbook file; no app code, SQL, secret or personal data.
- **Contract, Design (web):** not applicable (ops).
- **Ops:** OK. Local only; rollback is a revert of the runbook edit; no production action.
- **Conventions:** OK. No new project-wide convention.
- **Size and quality:** OK. 22 rows and 4 data rows, each tied to an AC.
- **Risk:** OK, `normal`.

## For the human

- P-25 and P-26 must be made by Sunday 2026-12-27; otherwise part 2 moves a week later.
