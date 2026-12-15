---
artifact_type: clarification
story: US-05-15-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T17:35:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
---

# US-05-15-web — Clarification

## Questions

### Q1 [states] — Failed re-read after the tab's own mutation (D-05-22)

- **Status:** answered
- **Question:** A failed background re-read (return to the tab) keeps the rows shown (AC-4).
  Does a failed re-read after the tab's own mutation (a save, delete or restore in this tab)
  also keep the rows, or does it show the error block as today?
- **Why it matters:** `usePagedList.view()` and `useGoalContributions` cannot tell the two
  re-reads apart today; keeping today's block needs the listener's invalidation marked as
  background, one rule for all changes one branch for every refetch. Decides tests for 4 lists
  and the Contributions section.
- **Recommended:** the error block as today after the own mutation; keep the rows only on a
  background re-read. No toast for a failed background re-read (FR-049).
- **Answer:** "b"
- **Decision:** Only a failed background re-read keeps the rows; after the tab's own mutation a
  failed re-read shows the error block as today. The listener's invalidation is marked as
  background so the lists can tell the two apart.

### Q2 [a11y] — Focus after a clean Edit form remounts (D-05-23)

- **Status:** answered
- **Question:** When a re-read remounts a clean Edit Goal or Edit Project form, where does the
  keyboard focus go?
- **Why it matters:** the remount destroys the focused input; without a rule the focus falls to
  `body` (NFR-005).
- **Recommended:** the same field, by field name, only when the focus was inside the form
  before the refresh; focus elsewhere is left alone. No announcement, no new string.
- **Answer:** "yes"
- **Decision:** Focus inside the form returns to the same field by name after the remount;
  focus outside the form is left alone; no announcement, no new string.

### Q3 [scope] — Which pending mutations hold the refresh

- **Status:** assumed
- **Question:** Any pending TanStack mutation, or only those of `goals`, `projects` and
  `contributions`?
- **Why it matters:** only the second needs new `mutationKey`s on about 11 hooks.
- **Recommended:** any pending mutation (`useIsMutating()` without a filter).

### Q4 [scope] — Which dialogs hold the refresh

- **Status:** assumed
- **Question:** Does every open Radix modal (`FormDialog`, `ConfirmDialog`,
  `UnsavedChangesDialog`, mobile navigation `Sheet`) hold the refresh, while menus and popovers
  do not?
- **Why it matters:** decides where the "dialog open" signal is raised.
- **Recommended:** yes; the signal is raised in the shared primitives.

### Q5 [acceptance] — Merging triggers; range total under AC-4

- **Status:** assumed
- **Question:** Do triggers that arrive while a re-read is due or running merge into that one
  re-read, with no extra time throttle? Is the Contributions List range total under AC-4?
- **Why it matters:** the AC-1 test counts invalidations and refreshes; AC-4's scope.
- **Recommended:** merge, no extra throttle; the range total keeps today's behavior.

### Q6 [states] — Ended session on return with a changed form

- **Status:** assumed
- **Question:** On return with an ended session and a changed form, the invalidated query meets
  `session_*` and D-03-41 replaces the page, so typed input is lost. Accepted?
- **Why it matters:** queries are not held (D-05-19); only the refresh is.
- **Recommended:** accept; D-03-41 stays the rule.

## Decisions

- D-05-22 (Q1): a failed background re-read keeps the data shown, without a toast; a failed
  re-read after the tab's own mutation shows the error block as today — recorded in the epic's
  decisions.md.
- D-05-23 (Q2): after a remount, focus that was inside the form returns to the same field by
  name; focus elsewhere is left alone; no announcement — recorded in the epic's decisions.md.

## Assumptions

- A1 (Q3): any pending TanStack mutation holds the refresh (`useIsMutating()` without a
  filter); no `mutationKey` is added. The auth mutations end in a navigation or reload anyway.
- A2 (Q4): every open Radix `Dialog` holds the refresh — `FormDialog`, `ConfirmDialog`,
  `UnsavedChangesDialog`, the mobile navigation `Sheet`; the signal is raised once in the shared
  primitives. Menus and popovers (`DropdownMenu`, `Select`, `DatePicker`, `Tooltip`) do not hold.
- A3 (Q5): triggers that arrive while a re-read is due or running merge into that one re-read;
  no time throttle beyond it. The Contributions List range total is not under AC-4 and keeps
  today's behavior.
- A4 (Q6): an ended session on return replaces the page by D-03-41 even with a changed form;
  the typed input is lost, as the save would fail too. This story does not change D-03-41.

## Out of scope

- The revision poll (D-05-18 (2), D-05-24): US-05-16-web.
- Pages outside `(protected)` (`(auth)`, `(onboarding)`, `(public)`).
- Any change to D-03-41 session handling, to the 409 stale-write paths (ADR-012) or to
  `retry: false`.
- The Contributions List range total's failure behavior.
- Checks across tabs, windows and browsers: deferred to US-05-20-ops.

## Needs an ADR

- None.

## Spec checklist

- The listener: one client leaf in `(protected)/layout.tsx`; the four triggers; one merged
  re-read per return (A3); `refetchOnWindowFocus` stays `false`.
- What a re-read does: invalidate the TanStack queries at once, marked as background (D-05-22);
  `router.refresh()` in a transition, held (D-05-19).
- The hold: the signals it reads — leave guard armed (with a way to learn when it disarms), open
  Radix dialogs (A2, one signal in the shared primitives), pending mutations (A1), the page-own
  re-reads of the hooks listed in context.md (a shared signal); one deferred refresh when all end;
  `remarkSentinel` where a refresh still meets an armed guard.
- Edit Goal / Edit Project: remount on a newer `version`; focus restore by field name only when
  the focus was inside the form (D-05-23); the stale path unchanged.
- Failed background re-read: `usePagedList` (4 callers) and `useGoalContributions` keep the last
  good data, no toast; after an own mutation the error block as today (D-05-22).
- Tests per AC with `renderHook` / Testing Library and a test `QueryClient`; no new strings
  (any new one `en` + `uk`); deferred manual checks for US-05-20-ops.

## Story changes

- AC-1 adds: "Triggers that arrive while a re-read is due or running merge into that one
  re-read." (A3)
- AC-2 names the holds: "the leave guard armed, any open Radix modal dialog (a form, a
  confirmation, Unsaved Changes or the mobile navigation sheet; not menus or popovers), any
  pending mutation, or a re-read of the page's own". (A1, A2)
- AC-3 then-clause: "then the form shows the fresh values and, when the keyboard focus was in
  the form, it returns to the same field; focus elsewhere is left alone; nothing is announced."
  (D-05-23)
- AC-4 then-clause: "then the data shown stays, without the error block and without a toast;
  a failed re-read after the tab's own mutation shows the error block as today." (D-05-22)
- `epic_refs` unchanged; Notes: "Ask at CLARIFICATION: D-05-22, D-05-23" → "Decided at
  CLARIFICATION: D-05-22, D-05-23".
