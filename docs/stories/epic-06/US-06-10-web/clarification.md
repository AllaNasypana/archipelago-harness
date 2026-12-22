---
artifact_type: clarification
story: US-06-10-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T09:24:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
---

# US-06-10-web — Clarification

## Questions

### Q1 [scope] — Needs Review highlights inside History

- **Status:** answered
- **Question:** In the snapshot of the Current version, are the Goals that cause Needs Review highlighted, with the reason line under the table, or is that US-06-20-web?
- **Why it matters:** the api already sends `causesNeedsReview` and `needsReviewReasons`. The backlog gives WF-AC-41 "History's Current item too" to US-06-20-web, and README → Needs Review asks for highlighted rows.
- **Recommended:** this story shows the `needsReview` badge and each Goal's state badge only. Highlights and reasons inside History stay with US-06-20-web, so both tabs get them from one place.
- **Answer:** "Leave to US-06-20-web (Recommended)"
- **Decision:** History shows the item's `needsReview` badge and each Goal's state badge only; row highlights (`causesNeedsReview`) and the reason line (`needsReviewReasons`) in History belong to US-06-20-web.

### Q2 [states] — History for a week beyond the planning range

- **Status:** answered
- **Question:** What does the History tab show for a week beyond the planning range (the Plan tab shows "This week is not open for planning yet")?
- **Why it matters:** the api answers `version: 0` for any Monday, so AC-3 applies. The mockup has only current/future and past variants of the no-plan block.
- **Recommended:** the current/future block ("Versions appear here after you confirm a weekly plan." with Go to Plan), whose link leads to the beyond block. A past or finalized week gets the past text with no link, as in the mockup `noPlanTab`.
- **Answer:** "Current/future block (Recommended)"
- **Decision:** A week beyond the planning range without a plan shows the current/future no-plan block with the Go to Plan link; a past or finalized week shows the past text ("No confirmed plan") with no link.

### Q3 [states] — No-plan block shared with Comparison

- **Status:** answered
- **Question:** Should the no-plan block be shared with the Comparison tab (US-06-11-web uses the same block with its own icon and text)?
- **Why it matters:** if it is shared, one component lands here, parameterised by tab.
- **Recommended:** no. This story builds only the History block. US-06-11-web extracts it when it needs it (AGENTS.md: no speculative abstraction).
- **Answer:** "No, History only (Recommended)"
- **Decision:** This story builds the History no-plan block only; a component shared with Comparison is US-06-11-web's to extract.

## Decisions

- C1 (Q1): History renders `needsReview` as a badge only; no highlighted rows and no reason line in this story.
- C2 (Q2): the no-plan block has two variants chosen from the week view: current, future and beyond-range weeks get the "Versions appear here after you confirm a weekly plan." text with Go to Plan; past and finalized weeks get the past text without a link.
- C3 (Q3): the no-plan block is built for History only, not shared with Comparison.

## Assumptions

- None. R1–R10 of `context.md` → Answered by the repository were shown to the human and none was vetoed.

## Out of scope

- Highlighting the Goals that cause Needs Review and the reason line in History (US-06-20-web, WF-AC-41).
- A no-plan block shared with the Comparison tab (US-06-11-web).
- The Comparison tab itself; editing, restoring or deleting a version (WF-AC-19).

## Needs an ADR

- None.

## Spec checklist

Route and tab (`/weekly-focus?week=&tab=history`) and the History branch of `WeekTabGate`; the server-gate read through a new `lib/api` versions adapter (errors `400`, `401`, unexpected; no route handler); the versions table (columns, row header, labels Original / Current, confirmation time in the response `timeZone`, Goal count, total, Needs Review badge, "N versions" plural, columns hidden below `sm` / `md` with muted lines); the View / Hide disclosure (button, one open at a time, `aria-expanded` / `aria-controls`, focus to the snapshot heading, not in the URL); the read-only snapshot table (stored allocations, Goals in the api's order, live names and state badges, "Not allocated" on `unallocated > 0`, its own table name); UI states: Loading, Load error (`WeekLoadError`), no plan in both variants (C2), one version (Original and Current together); 320 px behavior; en + uk keys with plural categories; tests per ADR-001 (adapter, components by role and name).

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given a week without a confirmed plan, when the History tab opens, then it shows an empty block: for a current or future week, also one beyond the planning range, the text that versions appear after a plan is confirmed, with a Go to Plan link; for a past or finalized week "No confirmed plan" with no link. _(README → Tabs, Past weeks; clarification C2)_
- Out of scope added: highlighted Needs Review rows and the reason line in History (US-06-20-web); a no-plan block shared with Comparison (US-06-11-web).
