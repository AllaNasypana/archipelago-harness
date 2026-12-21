---
artifact_type: clarification
story: US-06-24-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T22:19:06Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-24-ops/story.md, version: 1 }
---

# US-06-24-ops — Clarification

## Questions

### Q1 [environments] — Reused or fresh test account

- **Status:** answered
- **Question:** Run the pass on the reused test account (data of the earlier passes, with the migration of US-06-22-api applied) or on a fresh account made by P-1 to P-18?
- **Why it matters:** On the reused account P-6, P-7 and P-9 are not re-made; their new text is checked by the state the migration gives (context R3) and by the restore and re-archive of CL-8. A fresh account runs every P row (about 30 setup steps, two owner-only SQL steps).
- **Recommended:** Reused account, after confirming the api runs on a database where `20261219201239_archive_goals_with_project` is applied (GD-10 shows the banner of context R7, not the order banner). P-7 and P-9 are recorded as `met` through the CL-8 cycle in each column.
- **Answer:** "Reused account (Recommended)"
- **Decision:** The pass runs on the reused test account. P-6, P-7 and P-9 are not re-made: before the rows, the owner confirms the migration `20261219201239_archive_goals_with_project` is applied (GD-10 shows the banner of US-06-23-web); P-7 and P-9 are recorded `met` through the restore and re-archive of CL-8 in each column.

### Q2 [verification] — The re-run list and its columns

- **Status:** answered
- **Question:** Is the re-run list GD-10, CL-8, CL-13 (step 6 only), CG-3, CG-7 (G-Gamma and G-Both only) and CG-8, in Chrome, Firefox and Safari-on (context R10, R11)?
- **Why it matters:** It fixes the Re-run table and the result lines; CG-7 is 3 widths × 2 locales.
- **Recommended:** Yes. GD-11, GP-3 and the G-Both part of CL-8 keep their text but run anyway inside the same Tab-throughs; they are not listed as changed.
- **Answer:** "Yes, that list (Recommended)"
- **Decision:** The re-run rows are GD-10, CL-8, CL-13 (step 6), CG-3, CG-7 (G-Gamma and G-Both) and CG-8, in Chrome, Firefox and Safari-on; Safari-default is `n/a`. GD-11, GP-3 and the G-Both part of CL-8 are not listed as changed.

### Q3 [scope] — The dialog count in P-7

- **Status:** answered
- **Question:** Does the expected result of P-7 also state the count of the Archive Project dialog ("1 goal")?
- **Why it matters:** It is the visible proof that G-Both, archived before, is not counted (BR-009 D45).
- **Recommended:** Yes, one clause; the keyboard rows of the dialog itself stay with US-06-16-ops.
- **Answer:** "Yes, one clause (Recommended)"
- **Decision:** The expected result of P-7 states in one clause that the Archive Project dialog of Gamma counts 1 Goal; the keyboard rows of the dialog stay with US-06-16-ops.

### Q4 [scope] — D-4 / D-5 archive and restore Alpha

- **Status:** answered
- **Question:** D-4 / D-5 archive and restore Alpha, which now cascades to the Goals of Alpha. Change them?
- **Why it matters:** Their expected texts (focus on the title) still hold, and Restore Alpha brings back exactly the Goals it archived; G-Archived, archived on its own, stays archived.
- **Recommended:** No change; out of this story (it names P-7, P-9 and the G-Gamma rows).
- **Answer:** "No change (Recommended)"
- **Decision:** D-4 and D-5 keep their text and are not re-run in this pass.

## Decisions

- C1 (Q1): the pass runs on the reused test account; the owner first confirms the migration of US-06-22-api is applied (GD-10 shows the banner of US-06-23-web). P-6, P-7 and P-9 are not re-made; P-7 and P-9 are recorded `met` through the restore and re-archive of CL-8 in each column.
- C2 (Q2): the re-run rows are GD-10, CL-8, CL-13 (step 6), CG-3, CG-7 (G-Gamma and G-Both) and CG-8, in Chrome, Firefox and Safari-on; Safari-default is `n/a`.
- C3 (Q3): P-7 states in one clause that the Archive Project dialog of Gamma counts 1 Goal.
- C4 (Q4): D-4 and D-5 are not changed.

## Assumptions

- None.

## Out of scope

- The deferred rows of the web stories of this epic: they run in US-06-16-ops (context R1).
- The keyboard rows of the Archive Project dialog itself: US-06-16-ops (Q3).
- D-4 and D-5, the archive and restore of Alpha (Q4).
- A fresh account by P-1 to P-18, and any SQL step (Q1; context R13).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` only; each row and note to change, with its new expected text (P-6 if its wording needs it, P-7 with the dialog count of C3, P-9, the preparation notes, the GD intro, GD-10, CL-8, CL-13 step 6, CG-3, CG-7, CG-8), and the rows read and kept (GD-11, GP-3; context R8).
- The binding archive order of P-9 and CL-8: G-Archived and G-Both, then Gamma (context R4).
- Pass bookkeeping as US-05-20-ops did: a scope paragraph in §1, a "Re-run (US-06-24-ops)" table, a §6 results line.
- Environment: the reused account and the precondition check of C1; the columns of C2.
- Verification checklist: the rows of C2, how P-7 and P-9 are recorded (C1), results by exception per group line and column, no screenshot (context R12); every `not met` becomes a web story (AC-4).
- Rollback: revert the runbook edit; no data or app change.

## Story changes

- None: the answers narrow how AC-4 is run and add one clause under AC-1 (C3); the ACs stand as written.
