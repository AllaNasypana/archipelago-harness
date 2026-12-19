---
artifact_type: clarification
story: US-06-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-19T22:39:55Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
---

# US-06-08-web — Clarification

## Questions

### Q1 [a11y] — Focus after Stay on Page (blocking)

- **Status:** answered
- **Question:** Story AC-4 says the focus "returns to the form on Stay". D-02-24, README Dialogs
  and the shared guard return it to the control that started the exit, or to the page title when
  there is none (browser Back). "Returns it to that form" is the README rule for Unsaved Changes
  over a dialog form only. Which applies here?
- **Why it matters:** the AC-4 test, and whether the shared guard changes for one page.
- **Recommended:** the shared rule (D-02-24, NFR-005 Dialogs): focus back on the control that
  started the exit, else the page title; the guard stays unchanged.
- **Answer:** "yes, the shared rule"
- **Decision:** After Stay on Page the focus returns to the control that started the exit when it is
  still focusable, otherwise to the page title (D-02-24); the shared guard is unchanged.

### Q2 [dependencies] — Where the untouched carried draft is delivered

- **Status:** answered
- **Question:** AC-3 covers "an untouched carried draft", but Carry Forward is US-06-09-web (READY,
  not built). Where is that case delivered?
- **Why it matters:** the create form has no pre-filled opening today; testing it here needs a new
  input no delivered story uses yet.
- **Recommended:** here the dirty state is measured against the rows the form opened with (Create:
  none; Edit: the opened version). US-06-09-web passes the carried rows as that opening and tests
  the untouched carried draft. No speculative prop now (AGENTS.md §5).
- **Answer:** "yes, leave it to US-06-09-web"
- **Decision:** This story compares against the rows the form opened with and adds no pre-filled
  input; the untouched carried draft is delivered and tested by US-06-09-web (D-06-32).

### Q3 [states] — Leaving during the 409 conflict state

- **Status:** answered
- **Question:** During the conflict state (`409 stale_write`, US-06-07-web AC-5) the draft is
  locked and README Conflict says "the unsaved numbers are lost". Does leaving then ask?
- **Why it matters:** whether the guard disarms on `stale` and re-arms when the re-read finds the
  opened version again.
- **Recommended:** keep asking while the changed draft is shown (FR-050: values differ), as Edit
  Goal does after a stale save. D-02-26 still covers Back during the re-read.
- **Answer:** "yes, keep asking while the draft is shown"
- **Decision:** On `stale` the guard stays armed while the changed draft is shown; Reload Current
  Plan leaves it without a question; after the re-read the guard follows the changed / unchanged
  rule against the reloaded opening. D-02-26 covers Back during the re-read.

## Decisions

- C1 (Q1): Focus after Stay follows D-02-24 (the control that started the exit, else the page
  title), not "the form"; story AC-4 is reworded accordingly.
- D-06-32 (Q2): The untouched carried draft is delivered and tested by US-06-09-web; this story
  measures the change against the rows the form opened with.
- C2 (Q3): In the 409 conflict state the guard keeps asking while the changed draft is shown;
  Reload Current Plan asks nothing.

## Assumptions

## Out of scope

- The untouched carried draft (AC-3's "an untouched carried draft too"): US-06-09-web (D-06-32).

## Needs an ADR

- None.

## Spec checklist

- Where the plan form arms the shared guard (`useUnsavedChangesGuard`, page scope) for Create and
  Edit, and the dirty rule: Create — any row; Edit — `planChange !== 'unchanged'` (R3, R4).
- Every in-app exit of AC-1 (link, sidebar, Previous / Next week, "Go to the current week",
  calendar, tabs, language toggle, Log out, browser Back) opens Unsaved Changes; tab close /
  reload shows the browser confirmation (R1, R2).
- Silent exits: Cancel, Reload Current Plan, `confirmed` / `saved` / `plan_exists` outcomes call
  `await leave()` before the form closes; a dialog open at that moment closes (R5, R7; D-02-25).
- Save in flight, refused and failed saves keep the guard (R6); conflict state keeps it (C2).
- Discard runs the held exit and drops the draft so it does not come back under Activity (R9).
- `remarkSentinel()` after the focus hooks' own `router.refresh()` while armed (R11).
- Focus: Stay on Page has the initial focus; after Stay the focus returns to the control that
  started the exit, else the page title (C1; D-02-24).
- The wizard step reuses the form, so it is guarded too (R10).
- en / uk: the dialog's existing `unsavedChanges.*` keys; no new strings.
- Tests: the existing focus specs wrapped in `LeaveGuardProvider`, `fakeLeaveGuard` /
  `guardWrapper` extended.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given Cancel, an untouched draft or a plan just saved, then nothing is asked;
  the untouched carried draft is US-06-09-web (D-06-32). _(WF-AC-16; FR-050)_
- AC-4 changed to: Given the dialog, then the focus follows Foundations → Dialogs: Stay on Page
  has the initial focus, and after Stay the focus returns to the control that started the exit,
  or to the page title when there is none (D-02-24). _(NFR-005)_
- AC-5 added: Given the conflict state (`409 stale_write`) with the changed draft shown, when I
  leave inside the app, then Unsaved Changes asks; Reload Current Plan asks nothing. _(FR-050)_
