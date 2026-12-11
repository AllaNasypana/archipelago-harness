---
artifact_type: specification_review
story: US-04-26-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-11T18:50:59Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-26-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-26-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
verdict: PASS
---

# US-04-26-ops — Specification review

## Verdict

PASS: both blocking findings of version 1 are resolved, and spec v2 adds no new blocking issue.

## Previous blocking findings

| #   | Status   | Evidence                                                                                                                                                                                                                                  |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | CL-13 steps 3 to 5 give one result per key. Back lands on G-Active's Goal Details. Forward and Cmd+R show the preset From/To/Project/Goal, and the focus is not on From.                                                                  |
| F2  | resolved | The Runbook edits name l. 59 ("P-3 to P-14"), l. 81 ("P-14 follows P-13") and l. 101 (adds CA-4 (b) to (d)). Each line was checked against the runbook and holds the text the spec replaces. Failure and Verification follow these edits. |

## Findings

| #   | Severity     | Area         | Spec location        | Finding                                                                                                                                                                                                | Fix                                                             |
| --- | ------------ | ------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| F3  | non-blocking | Faithfulness | AC-4, Open points    | Story AC-2 says results go "under a Re-run (US-04-26-ops) section". The spec puts them in `implementation.md` (infra/AGENTS.md → Recorded pass, context R10), and the runbook section lists rows only. | None. This is for the human's attention at HUMAN_SPEC_APPROVAL. |
| F5  | non-blocking | Coverage     | Re-run table         | CA-3 (smoke loop) gains the Project stop but is not re-run, because C2 fixed the row set. CA-2 walks the same stops.                                                                                   | Owner's choice: keep as is, or add CA-3 to the CA smoke row.    |
| F6  | non-blocking | Context      | context.md → NFR-005 | The packet omits NFR-005's Requirement line (visible focus). The spec still meets it: CA-2, CL-13 and CG-1 expect visible focus.                                                                       | None for this story.                                            |

F4 (lines 3 and 5, D-04-33) is resolved in v2.

## Checked

- **Coverage:** OK (F5). Story AC-1 to AC-4 map to spec AC-1 to AC-6. C1 to C4, A1 and every Spec-checklist item are present.
- **Testability:** OK. Each row change has its own expected result. CA-4 (a) to (d) each name one D-04-32 item. The `not met` and `not run` paths have their own AC (AC-6) and their own Failure line.
- **Context:** OK (F6). Each Sources quote is either met or named under Out of scope: CON-AC-38 → CL-6 (1), FR-050 tab close → CA-8, D37 → CA-5.
- **Faithfulness:** OK (F3).
  - P-14's order follows D-04-41 (Alpha P1 first).
  - CA-4 (d)'s focus follows A1 by citing the built behaviour.
  - CL-13 step 1 ("From empty, To today") matches D-04-42, which has no `from`.
  - CL-13 step 6 ("Gamma (archived)") matches US-04-25-web AC-4.
- **Consistency:** OK. The re-run table, §1 scope, §6 paragraph, Failure and Verification agree on the rows and on the Safari-default smoke (CA-1, CA-2).
- **Boundaries:** OK. Only the runbook and this story's artifacts change, and there is no app code.
- **Security:** OK. No credential, UUID or hostname is recorded. P-14 is made in the UI only, and P-4/P-13 stay owner-only.
- **Contract:** OK.
  - CG-1 and CL-13 match US-04-25-web AC-1, AC-3 and AC-4.
  - Every newly cited test name resolves under `apps/web/src` (`grep -rlF`, 2026-12-11):
    - CA-6 "submits on %s+Enter from Hours, Note, Project, Goal and Date";
    - CA-7 "asks Stay on Page / Discard Changes when only a Project is chosen";
    - CA-4 "keeps the Goal when the Project chosen is its own (AC-4)";
    - CA-10 "puts the Project group directly above the Goal group", "tabs Close, Date, Hours";
    - CA-1 and CA-2 names.
  - CL-13 step 2 ("archived ones '(archived)'") matches `contribution-filter-bar.spec.tsx` l. 283/294.
- **Ops:** OK. There are no secrets or variables, and no CI or permissions change. Failure and rollback are stated, and each AC has a named check (diff review, `pnpm format:check`, grep, owner attestation).
- **Conventions:** OK. No new convention is introduced. The later-pass rule is already in infra/AGENTS.md.
- **Size and quality:** OK. The story is small, and the spec copies no rule text and contains no code.
- **Risk:** OK. The risk is `normal`, as in the story.
