---
artifact_type: clarification
story: US-08-11-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T10:41:10Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
---

# US-08-11-web — Clarification

## Questions

### Q1 [states] — Back to the Dashboard while the week is being finalized

- **Status:** answered
- **Question:** The user confirms Finalize Week and presses browser Back while the dialog still says
  Finalizing… . The Dashboard may then show the week as Not finalized, with Review Week, although the
  server has finalized it. Is that acceptable until the Dashboard is read again?
- **Why it matters:** a page that was left does not refresh (`useFinalizeWeek`), so Back can show the
  kept Dashboard, and the 5-second check re-reads nothing for the tab's own change (web-patterns §13).
  Closing the gap means a change outside this feature; accepting it leaves AC-3 to the return made
  after the server answered.
- **Recommended:** accept it. The old link opens the week, which is shown as Finalized; the approved
  spec of US-08-09-web already accepts that a page left at that moment "may say Pending". Reporting the
  finalization as a save would let the Updated line appear against D-08-03.
- **Answer:** "yes, accept it; R1–R12 stand"
- **Decision:** Accepted. A Dashboard reached by Back before the server answered the finalization may show
  Not finalized with Review Week until it is read again; the story adds no re-read for it and does not
  report a finalization as a save.

## Decisions

- C1 (Q1): The stale Dashboard after Back during Finalizing… is accepted; AC-3 is about a return made
  after the finalization was answered. No change outside `analytics` and the export of
  `reflectionWeekHref`.
- C2: R1–R12 of `context.md` stand as answered by the repository; none vetoed.

## Assumptions

- None.

## Out of scope

- A re-read of the Dashboard for a finalization still in flight when the user left the Reflection page (Q1).
- A link from the Reflection page back to the Dashboard (R8).
- A new lock on the plan or the time of a finalized week: the delivered ones are proved, not added (R12).
- The link of the past-week banner of Weekly Focus (US-08-12-web), the Updated notice (US-08-13-web), the
  Safari pass and row DB-21 of the keyboard runbook (US-08-01-ops).

## Needs an ADR

- None.

## Spec checklist

- The gate of Review Week in the header actions: shown only for `finalization: not_finalized`, absent
  (not disabled) on the current week, a finalized week and a week before the first week of use; with and
  without a plan, with and without time (R3, R4).
- Place and look: after View Plan, `outline`, icon `notebook-pen`, full width below `sm`; no empty
  wrapper and no gap when neither link is shown; how `dashboard/page.spec.tsx` keeps holding (R1, traps).
- The address: `reflectionWeekHref(locale, weekStart)` with the api's `weekStart`, exported through
  `reflections/index.ts`; no date computed in the web (R5, R6).
- States: first read failed — no link; failed background re-read — the link shown stays (R7).
- Strings `en` "Review Week" and `uk` «Рефлексія тижня» beside `dashboard.viewPlan` (R2).
- AC-3 on a really finalized week (finalized through the page or the BFF, never by SQL): Back and the
  sidebar path show Finalized without Review Week, the same Tracked Time, shares, Planned, Δ and insights,
  no Updated line (R9–R11); the plan is read-only and the Contributions have no Edit or Delete (R12).
- The accepted exception of Q1, stated as a known state, not tested.
- Browser checks (ADR-021): 320 px in `en` and `uk` for the header with both links and with Review Week
  alone; the keyboard path to Review Week and into the Reflection page in the three projects.
- Module map row `analytics` (web) to be updated at acceptance.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given the Previous Week was finalized on the Reflection page and the finalization was
  answered, when the user returns to the Dashboard, then it shows Finalized without Review Week, with the
  same attention, and its plan and time cannot be changed from there. _(AD-AC-32, 34; state 10; D-07-02)_
- Note added: A Dashboard reached by browser Back while the finalization is still in flight may show Not
  finalized with Review Week until it is read again (clarification Q1).
