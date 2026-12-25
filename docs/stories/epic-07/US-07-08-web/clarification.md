---
artifact_type: clarification
story: US-07-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T22:00:08Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
---

# US-07-08-web — Clarification

## Questions

### Q1 [acceptance] — Which changes count as "the data of the shown week" (D-07-10) (blocking)

- **Status:** answered
- **Question:** After a save in this tab, does any difference in what the Dashboard shows for that week
  give the notice, or only a difference in the week's own time, plan and attention? (a) anything shown:
  also a Goal's time in all weeks, its progress, name, state and the order of the rows; (b) not the time
  in all weeks.
- **Why it matters:** it is what the comparison compares, and the cases of the tests. Progress changes no
  time, plan or attention (AD-AC-18), yet D56 names a progress save as a reason for the notice, so a
  strict reading "only the week's time and plan" would contradict D56.
- **Recommended:** (a). The user sees a figure change and the notice explains it; one comparison of the
  whole answer is the simplest rule. A rename alone still gives nothing, since it is not a save (R1).
- **Answer:** "a"
- **Decision:** Everything the Dashboard shows for the week is compared: the week's time, plan and
  attention, each Goal's time in all weeks, its progress, name, state and the order of the rows.
  Any difference after a save in this tab gives the notice (D-07-10, DECIDED).

### Q2 [acceptance] — Returning to the other period (blocking)

- **Status:** answered
- **Question:** The user looks at Previous Week, saves, and comes back by the sidebar link to Current
  Week. What are the values compared with, and is the save then used up?
- **Why it matters:** AC-2 compares with the values shown before the save, AC-3 forbids a notice on a
  change of period and allows one per save. It fixes what is remembered and when it is forgotten.
- **Recommended:** compare with the last values shown in this tab for the same week; if that week was not
  shown before the save, no notice. The first successful read on the return uses the save up, with or
  without a notice, so a later change of period gives none. A change of period also removes a notice that
  is still shown.
- **Answer:** "так"
- **Decision:** Compared with the values this tab last showed for the same week; a week not shown before the save
  gives no notice. The first successful read on the return uses the save up, with or without a
  notice, so a later change of period gives none. A change of period removes a notice still shown.

### Q3 [states] — Try again after a failed return

- **Status:** answered
- **Question:** The read on the return after a save fails (Load error), then Try again brings the changed
  values. Does the notice appear?
- **Why it matters:** AC-4 says only that the failed read gives no notice; it decides whether a failure
  uses the save up.
- **Recommended:** yes. The save was not reported yet, the values differ from those shown before it, and
  it is still one notice per save. It follows from Q2: only a successful read uses the save up.
- **Answer:** "так"
- **Decision:** Yes. A failed read does not use the save up: Try again that brings values differing from those
  shown before the save shows the notice, still one per save.

### Q4 [acceptance] — A save here without effect, together with a change from another tab

- **Status:** answered
- **Question:** A save in this tab changes nothing in the shown week, but before the return another tab or
  device changed it. Does the notice appear?
- **Why it matters:** AC-3 says that neither gives a notice; the page can compare values, but it cannot
  tell whose save changed them.
- **Recommended:** yes, accept the notice in this rare overlap: there was a save here (D-07-05) and the
  values differ (D-07-09).
- **Answer:** "так"
- **Decision:** Yes. After a save in this tab any difference in the shown week gives the notice, also when
  another tab or device caused it; the page does not tell whose save changed the values.

## Decisions

- D-07-10 (Q1): everything shown for the week is compared, the time in all weeks included —
  recorded in the epic's decisions.md.
- C1 (Q2): the comparison is per week, with the values this tab last showed for that week; a week
  not shown before the save gives no notice.
- C2 (Q2): the first successful read on the return uses the save up, with or without a notice; a
  change of period gives no notice and removes one still shown.
- C3 (Q3): a failed read does not use the save up; Try again may show the notice.
- C4 (Q4): after a save in this tab the notice does not depend on whose change made the values
  differ.

## Assumptions

- None.

## Out of scope

- Telling a change made by another tab or device from the tab's own save (Q4).
- Keeping the shown values on a failed background re-read on pages other than the Dashboard
  (context.md → Drift).
- Complete, Reopen, Archive, Restore, a rename or another edit of a Goal or Project as a reason for
  the notice (context.md R1).

## Needs an ADR

- None.

## Spec checklist

- The shared save signal: where it lives, which five success paths raise it (context.md → Success
  paths of the saves), that it lives in the tab and is gone on a reload (R2).
- Fresh values on every return (AC-1), Back after a Contribution save included (context.md E1).
- What is remembered per week and compared (D-07-10: everything shown, the time in all weeks,
  progress, name, state and row order included; R9), and when it is forgotten (C1, C2).
- The notice: place under the period switch, `role="status"` outside `<Suspense>`, 5 seconds, no
  Close, no focus move, not restored by Activity (R3, R4, R5, R7); `en` + `uk` keys.
- UI states: no notice on first open, reload, change of period, return without a save here, a save
  without effect, a week not shown before the save; the notice removed on a change of period.
- Failures: Load error on a failed return after a save and Try again with the notice (C3); a failed
  background re-read keeps every part of the Dashboard as shown, no toast (context.md E2); a
  failed read on a return by Link without a save stays the Load error (R6).
- The overlap with a change from another tab (C4).
- Browser checks (ADR-021): 320 px in `en` and `uk` with the notice shown; the save made through
  the page's own form (R8).
- Specs the change may make wrong (context.md → Specs the change may make wrong).

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given such a save in this same tab, when the user returns to the Dashboard and
  the re-read data of the shown week differ from those this tab last showed for the same week
  before the save, then a status line Updated appears under the period switch, is announced to
  assistive technology, and disappears by itself after 5 seconds; it has no Close control. The
  data of the week are everything the Dashboard shows for it, each Goal's time in all weeks, its
  progress, name, state and the order of the rows included. _(AD-AC-47; AD-10; D56; D-07-05;
  D-07-09; D-07-10; README → EPIC-07)_
- AC-3 changed to: Given the first open, a reload, a change of period, a return with nothing saved
  in this tab (a save in another tab alone does not count), a save that changed nothing in the
  shown week, or a week this tab did not show before the save, then no Updated notice appears. One
  save gives at most one notice: the first successful read on the return uses the save up, with or
  without a notice, and a change of period removes a notice still shown. _(AD-AC-47; epic §10
  case 15; D-07-05; D-07-09)_
- AC-4 changed to: Given the read on the return after such a save fails, then the Load error of
  the page is shown, with no Updated notice and no toast, and Try again that brings differing
  values shows the notice; given nothing was saved in this tab and a background re-read fails,
  then the values already shown stay. _(D-05-22; FR-049; epic §5)_
- Notes: the last sentence ("Whether a change only in a Goal's time in all weeks counts is
  D-07-10, asked at CLARIFICATION.") replaced by: "A change only in a Goal's time in all weeks
  counts (D-07-10). After a save here the notice does not depend on whose change made the values
  differ."
