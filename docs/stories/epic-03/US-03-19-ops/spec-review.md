---
artifact_type: specification_review
story: US-03-19-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-07T20:22:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-19-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
verdict: PASS
---

# US-03-19-ops — Spec review

## Verdict

PASS. F8 is fixed. Step 6 and the GF-1/2/3/11 texts now keep the from-a-Project and Edit parts
verbatim, and K-11 guards them. No blocking finding remains.

## Previous findings

- F8 (GF-3 / GF-11 / GF-2 losing the kept runs): resolved. GF-2's new action names the list run.
  GF-3 and GF-11 keep their other parts. Every K-11 phrase is in R at 1b09685 today.
- F9 (K-4 count): resolved. The spec says 3 lines, and `grep` confirms it.

## Findings

| #   | Severity     | Area        | Spec location     | Finding                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                            |
| --- | ------------ | ----------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| F10 | non-blocking | Testability | Verification K-10 | A bare `git diff --stat` also lists the files the orchestrator changes in the same tree: `docs/workflow/history.jsonl`, `workflow-state.yaml` and `docs/stories/epic-03/backlog.md`. All three are modified now. Read literally, K-10 fails for reasons that have nothing to do with the story. | PLANNING scopes K-10 so it ignores the orchestrator-owned paths (`docs/workflow/**`, the epic `backlog.md`), or states that they are excluded. |

## Checked

- Coverage: OK.
  - Story AC-1 to AC-5, C1 to C5 and A1 are in the spec.
  - Every Spec-checklist item is covered: header, §1 scope, P-8, §4, the rows, GF-16 / GL-11, the re-run table, §6, environment, K/M checks and rollback.
- Testability: F10 only.
  - K-1 to K-8 phrases are absent from R at 1b09685 (each `grep -cF` = 0). K-1 is 2 / 2 now.
  - K-11 phrases are present, so each check proves the edit.
  - "Search-1" and "Search-2" match exactly one option under P-3: there is no "Search-10", and the other labels don't contain them.
- Context: OK.
  - Opened D-03-09 (1)–(7) and D-03-13 in `decisions.md`, and the packet quotes match them.
  - D-03-09 (5) (`n/a` vocabulary) and (7) (Shift+Tab reverses; sticky header) are already in the runbook, and GF-11 / GF-13 / GL-10 carry them. Nothing new binds.
  - D-03-37, D-03-40, D-03-46 and NFR-005 were confirmed in earlier rounds.
  - The BRD has no limit on Active Projects, so P-8 is safe.
- Faithfulness: OK.
  - The row texts match US-03-18-web AC-1 to AC-5, AC-7 and P-1 to P-6, P-12, P-13: the focus is in the field on open, ↓ / ↑ move between the field and the options, and Tab from the field follows AC-3 to the next tabbable after the trigger (Priority).
  - The option counts match P-2: 9 on Create Goal and 12 on the filter.
- Boundaries: OK. Only R and `implementation.md` change, with no app code and no `docs/design/`.
- Security: OK. There is no secret, hostname or UUID, and P-8 is done through the UI with no SQL.
- Contract: OK. Every key, focus target, look and the "Search projects…" label exist in US-03-18-web spec v5.
- Ops: OK.
  - There are no secrets and no pins. Browser versions go in the header per D-03-09 (3).
  - There is a failure path (AC-4, P-8 failure, an invalid column) and a rollback (revert the commit).
  - Nothing falls under §7 / §9.
- Conventions: OK. `Select-<browser>-<n>` avoids an ADR-015 name clash.
- Size and quality: OK. The story is still small, with no code. Rule IDs are cited, not copied.
- Risk: OK, `normal`.
