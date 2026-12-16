---
artifact_type: clarification
story: US-06-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T18:06:49Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
---

# US-06-05-web — Clarification

## Questions

### Q1 [scope, dependencies] — "Moved" before reordering exists

- **Status:** answered
- **Question:** AC-1 says Expected updates when a Goal is "moved", but reordering arrives with
  US-06-06-web. Does this story only key the read on the ordered Goal IDs, proven by a hook test?
- **Why it matters:** Whether this story touches the reorder UI, and what AC-1's test is.
- **Recommended:** Yes; a later reorder then re-reads with no new code, and US-06-06-web proves it
  through the UI.
- **Answer:** "Yes, query only (Recommended)"
- **Decision:** The read is keyed on the ordered Goal IDs; "moved" is proven by a hook test with
  re-ordered rows. The move controls belong to US-06-06-web.

### Q2 [states, bff] — Cached answers

- **Status:** answered
- **Question:** May a cached answer be shown when the user returns to an earlier selection, given
  that D-06-07 says the web never caches its own result?
- **Why it matters:** Cache settings of the query and what the column shows during a re-read.
- **Recommended:** No; every change of selection or order reads anew, and only the answer for the
  current IDs is shown.
- **Answer:** "No cached answer (Recommended)"
- **Decision:** Every change of the selection or order reads anew; a cached answer, or one for
  another selection or order, is never shown.

### Q3 [states, copy] — Failed read

- **Status:** answered
- **Question:** What does Expected show when the read fails, is anything said, and does a `401`
  redirect?
- **Why it matters:** FR-049 toasts are for failed actions; this is a background read.
- **Recommended:** A muted "—" named "Expected: not available"; no toast, error line or Retry; a
  `401` does not redirect, the next Confirm handles an ended session.
- **Answer:** "Quiet dash (Recommended)"
- **Decision:** On any failed read the cell and the line below `sm` show a muted "—" with the
  accessible name "Expected: not available"; no toast, error line or Retry. A `401` does not
  redirect from this read; the next Confirm handles the ended session.

### Q4 [states] — Read in flight

- **Status:** answered
- **Question:** What does the column show while the read for the current selection is in flight?
- **Why it matters:** Loading state of the cell and of the line below `sm`.
- **Recommended:** The same muted "—", with `aria-busy`; never the previous selection's numbers.
- **Answer:** "Same muted dash (Recommended)"
- **Decision:** While the read is in flight the cell shows the muted "—" with `aria-busy`; never the
  previous selection's numbers.

### Q5 [a11y] — Announcing new values

- **Status:** answered
- **Question:** Is a new Expected value announced to screen readers?
- **Why it matters:** Live region or none.
- **Recommended:** No live region; the Total is already the polite live status.
- **Answer:** "No (Recommended)"
- **Decision:** No live region for Expected; it is read with its column header, or in the Goal's row
  header line below `sm`.

### Q6 [copy] — Hint line

- **Status:** answered
- **Question:** Does the hint "Expected is a recommendation…" show with any row, or only when
  Expected has values?
- **Why it matters:** Render condition of the hint.
- **Recommended:** With any row, as the mockup draws it.
- **Answer:** "With any row (Recommended)"
- **Decision:** The hint line shows whenever the form has at least one row, also while loading and after
  a failed read.

## Decisions

- C1 (Q1): the read is keyed on the ordered Goal IDs; "moved" is proven at hook level.
- C2 (Q2): no cached or stale answer is shown; every change of selection or order reads anew.
- C3 (Q3): a failed read shows a muted "—" ("Expected: not available") and nothing else; a `401`
  does not redirect from this read.
- C4 (Q4): in flight, the same "—" with `aria-busy`.
- C5 (Q5): no live region for Expected.
- C6 (Q6): the hint line shows with any row.

## Assumptions

- None.

## Out of scope

- The drag and keyboard move controls (US-06-06-web).
- Expected in the confirmed view; any control that copies Expected into Planned.

## Needs an ADR

- None.

## Spec checklist

- BFF `GET` for Expected: input check, request and error mapping, `Cache-Control: no-store`; the
  `lib/api` adapter over the generated client.
- Query: key = ordered Goal IDs, no read at 0 rows, no re-read on typing, no cached answer (C2), no
  retry, no `401` redirect.
- Expected column from `sm` and the muted line under the Goal below `sm`; `formatPercent`.
- States: in flight, loaded, failed, refused row; hint line; accessible names and `aria-busy`.
- Planned fields never written by Expected; Confirm independent of the read.
- `en` + `uk` keys: column, line, not available, hint.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given Goals in the plan form, then each row shows its Expected percentage from
  the api for the current selection and order, and it is read anew when a Goal is added or removed
  or the order changes; numbers of another selection or order are never shown.
- AC-3 changed to: Given Expected is loading or cannot be read, then each row shows "—" in its
  place, no error is reported, and the form stays usable and the plan can still be confirmed.
- Notes: the sentence that leaves the in-flight state to SPECIFICATION is replaced by "The move
  controls belong to US-06-06-web; here a changed order is proven at hook level."
