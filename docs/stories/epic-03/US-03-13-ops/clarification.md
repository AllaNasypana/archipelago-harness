---
artifact_type: clarification
story: US-03-13-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T15:08:50Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
---

# US-03-13-ops — Clarification

## Questions

### Q1 [scope] — Which rows the pass runs

- **Status:** answered
- **Question:** Which rows does this pass run? (a) only the new Goal groups; (b) the Goal groups
  plus the earlier rows that changed since US-00-18-ops: M-4, M-5, M-9, D-7c (fixed by
  US-00-20-web, no browser re-run recorded) and V-1 / V-2 (the page now has the Goals section);
  (c) the whole checklist again.
- **Why it matters:** Sets the size of the pass and whether the M, D, V expected texts are
  re-run; infra/AGENTS.md says "A keyboard pass runs the full checklist", AC-1 says the checklist
  "gains the Goal screens".
- **Recommended:** (b): the Goal groups are new, the four D-03-10 rows lack browser evidence after
  their fix, V's page changed; the other EPIC-02 rows were recorded on 2026-12-02.
- **Answer:** "Goal groups + changed rows (Recommended)"
- **Decision:** The pass runs the new Goal groups plus M-4, M-5, M-9, D-7c and V-1 / V-2; the other EPIC-02 rows keep their 2026-12-02 results and are not re-run.

### Q2 [verification] — Firefox Ctrl+Enter on the Goal forms

- **Status:** answered
- **Question:** If Firefox does not submit on Ctrl+Enter on the Goal forms (as F-6 in
  US-00-18-ops, still an open owner call), is it (a) a `not met` that joins F-6, no new story;
  (b) a new `not met` sliced as its own web story; (c) `met`, since only Cmd+Enter is expected on
  macOS?
- **Why it matters:** The expected text of the Ctrl/Cmd+Enter rows and what AC-4 sends to the
  backlog.
- **Recommended:** (a): the rows expect both keys to submit, each browser is recorded, a Firefox
  miss is listed under F-6 so one decision settles both forms.
- **Answer:** "not met, joins F-6 (Recommended)"
- **Decision:** The Ctrl/Cmd+Enter rows of the Goal forms expect both keys to submit; a Firefox Ctrl+Enter miss is `not met` listed under F-6 (same defect, same open owner call), no new web story.

### Q3 [environments] — Windows arrow-key check on the filter selects

- **Status:** answered
- **Question:** US-03-05-web (C7 / A1) handed "the Windows arrow-key `change` per step" on the
  filter selects to this pass; AC-1 runs on macOS only. (a) record on macOS what an arrow key does
  on a closed filter select in each browser and that the focus stays, leave Windows out with the
  reason; (b) add a Windows column (who runs it?); (c) drop the item?
- **Why it matters:** A check handed over by an accepted story; `EPIC_REVIEW` checks it was
  routed.
- **Recommended:** (a): one `B` row on macOS; Windows is a `not run` line with the reason and who
  can run it; one navigation per step is accepted (C7), so only a lost focus is `not met`.
- **Answer:** "macOS row, Windows not run (Recommended)"
- **Decision:** One `B` row on macOS records what an arrow key does on a closed filter select per browser and that the focus stays; Windows is a `not run` line (reason: the pass runs on macOS, AC-1; anyone with Windows can run it); only a lost focus is `not met`.

### Q4 [verification] — Convention: reach the page by keyboard

- **Status:** answered
- **Question:** Does the runbook §4 gain a convention for every group, "reach the page by keyboard
  (Enter on a link, or load the URL and Tab from the address bar); never click the page before a
  Tab row"? (T-1 and V-1 failed in Firefox because the title had been clicked before Tab.)
- **Why it matters:** The Goal groups' Tab-order rows would otherwise repeat T-1 / V-1.
- **Recommended:** Yes; T-1 and V-1 stay as recorded (their re-run is the owner's open call).
- **Answer:** "Yes, add it (Recommended)"
- **Decision:** Runbook §4 gains the convention for every group: reach the page by keyboard (Enter on a link, or load the URL and Tab from the address bar); never click the page before a Tab row. T-1 stays as recorded; V-1 is re-run under Q1.

### Q5 [scope] — FR-050 rows on the Goal forms

- **Status:** answered
- **Question:** Do Create and Edit Goal repeat F-10 (Shift+Tab), F-11 (Cmd+R / Cmd+W), F-12
  (sticky header) and one Unsaved Changes row (leave by a sidebar link), with the other D-6 / D-7
  variants `C` (form specs)?
- **Why it matters:** AC-2 names Tab order, Enter and Ctrl/Cmd+Enter only; the epic §8 asks that
  the Goal forms guard unsaved changes and pattern 12 says only the pass proves the real Tab order.
- **Recommended:** Yes, those four `B` rows per Goal form; Back and the language / Log out exits
  are `C`.
- **Answer:** "Yes, four rows per form (Recommended)"
- **Decision:** Create Goal and Edit Goal each get four `B` rows: Shift+Tab reverses the order, Cmd+R / Cmd+W show the browser confirmation, the focused control is not hidden behind the sticky header, Unsaved Changes on leaving by a sidebar link; browser Back and the language / Log out exits are `C`.

## Decisions

- C1 (Q1): The pass runs the new Goal groups plus the re-run rows M-4, M-5, M-9, D-7c and V-1 /
  V-2; every other EPIC-02 row keeps its US-00-18-ops result (2026-12-02) and is not re-run.
- C2 (Q2): The Ctrl/Cmd+Enter rows of the Goal forms expect both keys to submit; a Firefox
  Ctrl+Enter miss is `not met` listed under F-6, with no new web story.
- C3 (Q3): One `B` row on macOS for the arrow keys on a closed filter select (what happens per
  browser, the focus stays); Windows is a `not run` line with the reason and who can run it; only
  a lost focus is `not met`.
- C4 (Q4): Runbook §4 gains "reach the page by keyboard; never click the page before a Tab row",
  for every group.
- C5 (Q5): Each Goal form gets four `B` rows (Shift+Tab, Cmd+R / Cmd+W, sticky header, Unsaved
  Changes by a sidebar link); the other leave-guard exits are `C`.

## Assumptions

- A1 (Q1): The Projects List change of US-03-09-web (Goals count) is text and adds no Tab stop, so
  group T is not re-run (context.md Q1).

## Out of scope

- Fixing any `not met` (AC-4); the F-6 rule decision and the re-run of T-1.
- A Windows run of any row; automated browser tests (D-03-01 item 6, EPIC-11).
- A 320 px checklist of its own (context.md R17): an overflow seen along the way is a `not met`.
- "No ring on a mouse click" and forced colors (D-03-13).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` only (§1 Purpose and "Rules:" line, §3 new P
  rows, §4 convention of C4, §5 Goal groups, §6 results template); no app code.
- New P rows and their order (context.md R14), the 100% Goal by the owner's local `UPDATE`
  (R15), run before archiving the parent.
- Goal groups with every row marked `B` or `C` (citing the spec file for `C`) and its expected
  result: Create Goal (plain and from a Project), Edit Goal (both return targets, D-03-26),
  Goals List (pills, three selects, Clear filters, table), Goal Details in each state (actions,
  Archive and Mark as Completed dialogs, Restore, Reopen, disabled Restore, banner link), the
  Goals section of Project Details.
- Form rows: Tab order with the Deadline date parts recorded (R5), Enter per field incl. Deadline
  → Submit (R3) and the Project select (R4), Ctrl+Enter and Cmd+Enter (C2), the four rows of C5.
- The arrow-key row and the Windows `not run` line (C3); Clear filters landing recorded in words
  (R11); the `409` rows as `C` or left out (R12).
- Re-run rows of C1 and how the results template shows them beside the US-00-18-ops results.
- Columns and smoke rows for Safari-default on the Goal screens (R2); visible-focus expectations
  (R16); results by exception, header fields, no credentials, hostnames or UUIDs (R19).
- How a `not met` is recorded (defect, owning layer) and routed (AC-4, C2); what is promoted to
  `infra/AGENTS.md` → Manual verification at acceptance (C4, R18).
- Steps for the owner, verification that the runbook is complete before the pass, and rollback
  (revert the runbook commit).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 gains: "The pass runs the Goal groups and re-runs M-4, M-5, M-9, D-7c, V-1 and V-2; the
  other rows keep their US-00-18-ops results. Safari with the setting off runs the smoke rows
  (D-03-09)."
- AC-2 gains: "…and, per form, Shift+Tab, Cmd+R / Cmd+W, the sticky header and one Unsaved
  Changes row (FR-050). A Firefox Ctrl+Enter miss is recorded under F-6."
- AC-3 gains: "The arrow keys on a closed filter select are recorded on macOS; Windows is
  `not run` with the reason."
- Notes gain: "Runbook §4 gains the convention 'reach the page by keyboard; never click the page
  before a Tab row'."
