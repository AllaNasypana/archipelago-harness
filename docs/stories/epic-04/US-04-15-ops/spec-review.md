---
artifact_type: specification_review
story: US-04-15-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-11T09:37:30Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
verdict: PASS
---

# US-04-15-ops — Specification review

## Verdict

PASS. Spec v2 fixes all three blocking findings of v1 and both non-blocking ones. Its expected
results match the built code, and one non-blocking ambiguity in the data remains.

## Previous findings (v1)

| #   | Status   | Where fixed                                                                                               |
| --- | -------- | --------------------------------------------------------------------------------------------------------- |
| F1  | resolved | CA-4 enters 0 h 1 min before it chooses P-11's day                                                        |
| F2  | resolved | CG-2 and the GD-3 append expect no Tab stop in the section; GD-2 is unchanged                             |
| F3  | resolved | GF-6 opens on today with the focus on today when the stored Deadline is past; K-2 checks "focus on today" |
| F4  | resolved | §4 step and §6 item 5 say "Of the Goal and Contributions rows only CA-11"                                 |
| F5  | resolved | GF-6 Action: on Edit, leave by Cancel; no Edit run changes the Deadline                                   |

## Findings

| #   | Severity     | Area        | Spec location    | Finding                                         | Fix                                         |
| --- | ------------ | ----------- | ---------------- | ----------------------------------------------- | ------------------------------------------- |
| F6  | non-blocking | Testability | P-12, CE-2, CX-2 | Two G-Active entries in W2 cannot be told apart | Give P-12 or the CE-2 entry a distinct mark |

- **F6.** After CE-2, W2 holds two G-Active entries: P-12 and the moved CA-9 entry. P-12 gives no
  duration or Note. CX-2 deletes "the CE-2 entry", but its `Delete: {duration}, {date}, {goal}`
  name may match P-12. If CX-2 deletes P-12, the next browser loses P-12, so the fix should make
  the two entries distinct. Either P-12 gets a duration other than 1 minute (or a Note), or CE-2
  picks a W2 day that P-12 does not use. PLANNING can settle this.

## Checked

- **Coverage:** OK. Story AC-1 to AC-5 map to spec AC-1 to AC-6. C1 to C5 and every
  Spec-checklist item are covered, including the drift fixes (K-1, and §6 "GF-1 (date parts)").
- **Testability:** F6. Each expected result was checked against the code:
  - From the list, the dialog opens on the Goal Select. From Goal Details it opens on Hours: the
    Goal there has `tabIndex=-1`, and `focusFirstField` skips the DatePicker button. Edit opens
    on Date (`initialFocus`).
  - The submit labels are "Add Contribution" and "Save Changes".
  - Both dialog forms arm the leave guard (`useUnsavedChangesGuard`, `'dialog'`).
  - "No contributions match these filters" has its own Clear filters.
  - "View all in Contributions" shows only when the section has entries. P-9 gives the sections
    of GD-4, GD-10 and GD-11 entries.
  - The Goal forms pass `min={today}`, and the Contribution Date passes `max={today}`.
  - Every cited `.spec.tsx` exists.
  - The counts add up: K-4 = 35, and 11 + 5 = sixteen smoke rows. GD-1 is already a smoke row.
- **Context:** OK. Opened in their sources: NFR-005 and NFR-006 (BRD l.690), the FR-050 dialog
  AC (BRD l.657), and D-04-05, D-04-09 and D-04-10 (`epic-04/decisions.md`). The quotes are
  faithful. NFR-005 "Menus" is not quoted, but the Contributions screens add no menu, so this is
  no gap.
- **Faithfulness:** OK. The spec adds GD-10 and GD-11 under C1's own condition (their sections
  show View all once P-9 has run). Nothing goes beyond the ACs, the rules and C1 to C5.
- **Boundaries:** OK. The story writes only the runbook and `implementation.md`. A defect goes to
  a backlog amend.
- **Security:** OK. P-13 is owner-only, on the local dev database, and records no id. No
  credential, hostname or UUID is recorded.
- **Ops:** OK. No secret and no permission change. Exact browser versions are recorded. The
  failure path is `not met` + layer; a failed P row makes its rows `not run`. Every AC has a K or
  M check. Nothing reserved by root §7 / §9 is done here.
- **Conventions:** OK. Marks, columns, smoke rows and recording by exception follow D-03-09 and
  infra/AGENTS.md → Recorded pass.
- **Size and quality:** OK. One pass, no code.
- **Risk:** OK (`normal`).
