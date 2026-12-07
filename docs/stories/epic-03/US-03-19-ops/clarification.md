---
artifact_type: clarification
story: US-03-19-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-07T20:09:33Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
---

# US-03-19-ops — Clarification

## Questions

### Q1 [scope] — The search field in this pass

- **Status:** answered
- **Question:** The search field (shown with more than 8 options) is a new focusable control. Does
  this pass check it, with a new data-prep row that creates enough Projects to reach the threshold?
- **Why it matters:** 12-tests: "the epic's keyboard-pass story checks every new focusable
  control"; infra/AGENTS.md re-runs "the rows of its new groups". Today's P rows give 2 Active
  Projects (Create Goal) and 5 filter options, so no search field appears. With the extra
  Projects, GF-7 (2) / GL-4 (2) on a Project select change: the open list puts the focus in the
  field first.
- **Recommended:** yes. A row P-8 after P-7: create 7 Active Projects ("Search-1"…"Search-7";
  Create Goal 9, filter 12 options). Status and Priority stay the short-list reference; the
  Project selects run searchable, with the search-field checks (typing narrows, "No matches",
  ↓ / ↑, Enter picks the first match, Escape / Tab close without a change, `field-focus`).
- **Answer:** "Yes, add P-8 (Recommended)"
- **Decision:** The pass checks the search field. A data-prep row P-8 after P-7 creates 7 Active
  Projects ("Search-1"…"Search-7"), so both Project selects run searchable; Status and Priority
  stay the short-list reference.

### Q2 [verification] — The final re-run set

- **Status:** answered
- **Question:** Which rows form the final re-run set, and do the new behaviours go into existing
  rows or a new row?
- **Why it matters:** AC-2 says "at least" GF-2, GF-3, GF-11, the Goals List Tab order and visible
  focus; the spec must list the set once.
- **Recommended:** re-run (Create from the Goals List runs only) GF-1, GF-2, GF-3 (`C`, Chrome),
  GF-7, GF-11; GL-1, GL-4, GL-5; §4 Visible focus gains the option rows. Keep GF-13 and GL-10
  results. Add to GF-7 and GL-4: a printable key on a closed select changes nothing; Tab and
  Shift+Tab on an open list close it and move on; the highlighted / chosen option look.
  Safari-default: GF-1 and GL-1 smoke runs with Option+Tab reaching the select.
- **Answer:** "Yes, that set (Recommended)"
- **Decision:** Re-run GF-1, GF-2, GF-3 (`C`, Chrome), GF-7, GF-11 (Create from the Goals List
  runs), GL-1, GL-4, GL-5, and §4 Visible focus with the option rows; Safari-default re-runs the
  GF-1 and GL-1 smoke rows. GF-13 and GL-10 keep their results. The three new behaviours are new
  steps of GF-7 and GL-4, not new rows.

### Q3 [manual] — The GL-5 Windows `not run` line

- **Status:** answered
- **Question:** GL-5 had "Windows is `not run` (the pass runs on macOS)" because a native select
  behaves per OS. Does that line stay now that the select is not native?
- **Why it matters:** the §6 Not run list carries it; it is the only standing `not run`.
- **Recommended:** drop it: Radix handles the keys the same on every OS; the expected result
  becomes "the list opens, the filter does not change, focus in the list".
- **Answer:** "Drop it (Recommended)"
- **Decision:** The GL-5 Windows `not run` line is removed from the row and from the §6 Not run
  list. GL-5 expects: the list opens, the filter does not change, the focus is in the list; a
  filter change on Arrow Up / Down is `not met`, layer `web`.

### Q4 [manual] — F-6 (Firefox Ctrl+Enter) on GF-7

- **Status:** answered
- **Question:** F-6 (Firefox Ctrl+Enter does not submit; owner: no new story) also covered GF-7
  run 1. With Ctrl+Enter on the Radix trigger bubbling to the form, how is GF-7 (3) Firefox
  recorded?
- **Why it matters:** decides whether a Firefox miss there is a known `not met` under F-6 or a new
  defect.
- **Recommended:** unchanged rule: a miss is listed under F-6, no new story; a submit is `met` and
  noted in words.
- **Answer:** "Under F-6, no new story (Recommended)"
- **Decision:** A Firefox Ctrl+Enter miss in GF-7 (3) is recorded `not met` under the known F-6,
  with no new story; a submit there is `met` and noted in words.

### Q5 [scope] — Load More checks

- **Status:** answered
- **Question:** Add the Load More keyboard, throttled and 320 px checks (EPIC_REVIEW F8) to this
  pass?
- **Why it matters:** the backlog leaves them to the human before merging unless the owner adds
  them here; adding them widens the story beyond the select.
- **Recommended:** no, out of scope as the story notes say; they stay with the human at
  EPIC_REVIEW.
- **Answer:** "No, out of scope (Recommended)"
- **Decision:** The Load More keyboard, throttled and 320 px checks (EPIC_REVIEW F8) are not part
  of this pass; they stay with the human at EPIC_REVIEW.

## Decisions

- C1 (Q1): the pass checks the search field; data-prep row P-8 after P-7 creates 7 Active
  Projects ("Search-1"…"Search-7"), so the Create Goal Project select has 9 options and the
  Project filter 12; Status and Priority are the short-list reference.
- C2 (Q2): the re-run set is GF-1, GF-2, GF-3 (`C`, Chrome only), GF-7, GF-11 on the Create from
  the Goals List runs; GL-1, GL-4, GL-5; §4 Visible focus with the open-list option rows;
  Safari-default re-runs the GF-1 and GL-1 smoke rows (Option+Tab reaches the select). GF-13 and
  GL-10 and every other row keep their earlier results.
- C3 (Q2): GF-7 and GL-4 gain steps, not new rows: a printable key on a closed select changes
  nothing; Tab and Shift+Tab on an open list close it without a change and move on; the
  highlighted and chosen option look.
- C4 (Q3): the GL-5 Windows `not run` line is dropped; GL-5 has a definite expected result.
- C5 (Q4): a Firefox Ctrl+Enter miss in GF-7 (3) falls under F-6, no new story; a submit is `met`
  and noted in words.

## Assumptions

- A1 (Q1): the search-field checks (typing narrows and keeps the caret, "No matches", Arrow Down
  to the first option and Arrow Up back, Enter picks the first match, Escape / Tab close without a
  change, `field-focus` on the field) are one new row per page, marked `B`, run in the three full
  columns; the spec names the rows. Extra Projects from P-8 leave every kept result valid.

## Out of scope

- Load More keyboard, throttled and 320 px checks (EPIC_REVIEW F8) — with the human at
  EPIC_REVIEW (Q5).
- Any fix of a `not met`: it becomes a web story by a backlog amend (story AC-4).
- App code and `docs/design/` (infra/AGENTS.md → Scope); the design README's "native select"
  lines are drift, not this story's edit.
- Windows runs.

## Needs an ADR

- None.

## Spec checklist

The one file edited (`docs/runbooks/keyboard-verification.md`) and each changed passage: header
rule list (D-03-46, US-03-19-ops); §1 "Scope of the US-03-19-ops pass" with the re-run rows and
the kept results by story; §3 row P-8; §4 Visible focus (closed trigger `field-focus`, option
rows, search field); the new expected text of GF-1, GF-2, GF-3, GF-7, GF-11, GL-1, GL-4, GL-5
matching pattern 10a and US-03-18-web AC-1…AC-5, AC-7 (focus inside the open list, Safari
exception removed); the two search-field rows with their marks; the "Re-run (US-03-19-ops)"
table with columns and `n/a` reasons (GF-3 Chrome only; From-a-Project and Edit GF-7 `n/a`);
Safari-default smoke rows; §6 results template paragraph, header fields per D-03-09 (3), the
Not run list without GL-5 Windows, the F-6 rule; environment (dev server over HTTPS, owner runs
before REVIEW); verification checks in the K-1…K-12 shape (text checks, `prettier --check`, the
owner's pass, the `not met` routing); rollback (revert the runbook commit).

## Story changes

Edits to story.md, applied after the owner's "yes" (story v2):

- AC-2 changed to: Given the rows US-03-18-web changes, then GF-1, GF-2, GF-3, GF-11 (Create from
  the Goals List), GL-1, GL-5 and §4 Visible focus state the new behaviour — Arrow keys and Space
  on a closed select open its list and never change the value, the focus is inside the open list,
  the option rows have their highlighted and chosen look — GF-7 and GL-4 also expect that a
  printable key on a closed select changes nothing and that Tab / Shift+Tab on an open list close
  it and move on, and the GL-5 Windows `not run` line is removed; GF-13 and GL-10 keep their
  results.
- AC-3 changed: the re-run names GF-1, GF-2, GF-3 (Chrome only), GF-7, GF-11, GL-1, GL-4, GL-5,
  §4 Visible focus and the search-field rows; the Safari-default smoke rows are GF-1 and GL-1; a
  Firefox Ctrl+Enter miss in GF-7 is recorded under F-6 without a new story.
- AC-5 added: Given data-prep row P-8 (7 more Active Projects), when the Project select of Create
  Goal and the Project filter are opened, then one new row per page expects the search field:
  typing narrows the list, "No matches", Arrow Down / Up between the field and the options, Enter
  picks the first match, Escape and Tab close without a change, and the field shows the
  `field-focus` border.
- Notes: "Load More rows … not in scope unless the owner adds them" becomes "Load More rows are
  out of scope (owner, CLARIFICATION Q5)"; the sentence about the spec listing the final set is
  replaced by a pointer to this clarification.
