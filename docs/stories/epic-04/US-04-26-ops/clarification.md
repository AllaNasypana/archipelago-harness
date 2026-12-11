---
artifact_type: clarification
story: US-04-26-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T18:41:05Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
---

# US-04-26-ops — Clarification

## Questions

### Q1 [verification] — A second offered Project for Add's Project select

- **Status:** answered
- **Question:** With the runbook data, Add's Project select offers Alpha alone (context R7), so
  items 1 and 3 of D-04-32 (narrowing, keeping or clearing the Goal on a Project change) cannot
  be observed. Should the pass add a data row for them?
- **Why it matters:** AC-1 asks for the Project select's order and focus. Without a second
  offered Project, CA-4's narrowing half is `not run` or unproven.
- **Recommended:** Add P-14 after P-13: create Goal "G-Search" in Search-1, so Add offers Alpha
  and Search-1 (D-04-41 order) and CA-4 observes items 1–3 by keyboard. The >8 search field of
  the Project select stays `C`, cited by its spec.
- **Answer:** "Add P-14 (Recommended)"
- **Decision:** The runbook data gets row P-14 after P-13: create Goal "G-Search" in Search-1. CA-4 checks D-04-32 items 1–3 by keyboard across Alpha and Search-1; the >8 search field of the Project select stays `C`.

### Q2 [scope] — Amend rows in place or add new rows

- **Status:** answered
- **Question:** Should the changed rows be amended in place, or should new rows be added?
- **Why it matters:** The answer fixes the runbook diff, the re-run table and the results lines.
- **Recommended:** Amend in place CA-1, CA-2, CA-4, CA-7, CA-10, CA-11, CE-1 and CG-1, plus CA-6
  ("from a field" now includes Project). Add one row, CL-13, for the arrival from Goal Details
  (Tab order with Project and Goal preset, Goal list narrowed, "Gamma (archived)" from G-Gamma,
  Back / Forward / reload keep the state). Add a "Re-run (US-04-26-ops)" table (Chrome, Firefox,
  Safari-on run; Safari-default runs CA-1 and CA-2 smoke, others `n/a`), a §1 scope paragraph
  and a §6 results-template paragraph, as US-04-15-ops did.
- **Answer:** "Amend + CL-13 (Recommended)"
- **Decision:** CA-1, CA-2, CA-4, CA-6, CA-7, CA-10, CA-11, CE-1 and CG-1 are amended in place; one new row CL-13 covers the arrival from Goal Details; the runbook gets a "Re-run (US-04-26-ops)" table, a §1 scope paragraph and a §6 results-template paragraph.

### Q3 [scope] — Stale `C` spec citations

- **Status:** answered
- **Question:** Should the stale `C` citations be re-pointed (context R8)? Only the five in
  CL/CA, or all twelve?
- **Why it matters:** A `C` row cites its spec; a citation that no longer resolves weakens the
  `n/a` of the other columns.
- **Recommended:** Re-point the five in CL-12, CA-5 and CA-12 (groups this pass touches); leave
  the seven in other groups, unless the owner widens it to all twelve (a path-only edit).
- **Answer:** "The five in CL/CA (Recommended)"
- **Decision:** Re-point the five stale `C` citations of CL-12, CA-5 and CA-12 to the paths of context R8; the seven in other groups are not touched.

### Q4 [verification] — Folder moves "covered by the same pass"

- **Status:** answered
- **Question:** The story Notes say the folder moves (US-00-27…32-web, US-04-22-web) are covered
  by the same pass. Does that add rows beyond the Project-field rows?
- **Why it matters:** Covering the moves fully would mean a full checklist pass, out of AC-1's
  scope.
- **Recommended:** No extra rows: the moves changed no expected text and their specs stayed
  green; the re-run rows exercise the moved components on the final build, and the results
  header names the build commit.
- **Answer:** "No extra rows (Recommended)"
- **Decision:** The folder moves add no rows; the re-run rows cover them on the final build and the results header names the build commit.

## Decisions

- C1 (Q1): Data row P-14 (Goal "G-Search" in Search-1) is added after P-13; CA-4 checks D-04-32
  items 1–3 across Alpha and Search-1. Kept GL/GP results stay valid (recorded before the row).
- C2 (Q2): Nine rows amended in place (CA-1, CA-2, CA-4, CA-6, CA-7, CA-10, CA-11, CE-1, CG-1),
  one new row CL-13, a "Re-run (US-04-26-ops)" table, §1 scope and §6 template paragraphs.
- C3 (Q3): The five stale `C` citations in CL-12, CA-5 and CA-12 are re-pointed (context R8).
- C4 (Q4): The folder moves add no rows to the pass.

## Assumptions

- A1 (Q1): Where the focus is after a Project change clears the Goal is not stated by the
  sources; the spec takes it from the built behaviour or leaves it out of CA-4.

## Out of scope

- The search field of the Project select above 8 Projects in real browsers (stays `C`).
- The seven stale `C` citations in groups this pass does not touch.
- Any row beyond the re-run table; a full checklist pass.
- Fixing a defect found (a web story by a backlog amend); CA-6 in Firefox (EPIC-11, D-04-11).
- App code.

## Needs an ADR

- None.

## Spec checklist

- Runbook §3: data row P-14 and what Add's Project select then offers, in D-04-41 order.
- The new expected text of each amended row (CA-1, CA-2, CA-4, CA-6, CA-7, CA-10, CA-11, CE-1,
  CG-1) and of the new row CL-13, each tied to its decision and to the built behaviour.
- The "Re-run (US-04-26-ops)" table: rows × Chrome, Firefox, Safari-on, Safari-default (CA-1 and
  CA-2 smoke only, others `n/a`); the §1 scope and §6 results-template paragraphs.
- The five re-pointed `C` citations with their new paths.
- CA-11 at 320 px with the Project field, both entry points (NFR-006).
- How results are recorded: owner attestation in `implementation.md` with exact browser
  versions, the build commit, one observation per group, kept results named (context R3, R4, R10).
- How a `not met` is reported (layer, web story by amend) and the CA-6 Firefox hand-off.
- Verification: `pnpm format:check` for the runbook; no app checks change.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given `docs/runbooks/keyboard-verification.md`, then rows CA-1, CA-2, CA-4,
  CA-6, CA-7, CA-10, CA-11, CE-1 and CG-1 expect the new order and focus (the Project select of
  Add, the read-only Project of Edit and of Add from Goal Details), a new row CL-13 covers the
  arrival from Goal Details with the Project filter preset, and data row P-14 (Goal "G-Search" in
  Search-1) gives Add a second Project to choose. _(NFR-005, FR-050, FR-051, D-04-32, D-04-34)_
- Notes, last sentence changed to: Runs after the last web story of the amend; the folder moves
  (no visible change) add no rows, and the five `C` citations they broke in CL-12, CA-5 and CA-12
  are re-pointed.
