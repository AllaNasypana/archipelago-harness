---
artifact_type: clarification
story: US-02-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-28T15:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
---

# US-02-07-web — Clarification

## Questions

### Q1 [copy] — Dialog copy and primary action (blocking, story C1)

- **Status:** answered
- **Question:** Dialog title, text and the two action labels in `en` and `uk`; which action is the `default` (primary) one and which comes first.
- **Why it matters:** message keys, test names by accessible name, initial focus (`ConfirmDialog` focuses the first action).
- **Recommended:** en — "Unsaved changes" / "You have changes that are not saved. If you leave this page, they will be lost." / "Stay on Page" / "Discard Changes"; uk — "Незбережені зміни" / "Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде втрачено." / "Залишитися на сторінці" / "Відхилити зміни". Stay is `outline` and first (safe initial focus); Discard is the `default` primary.
- **Answer:** "Copy OK, Discard primary (Recommended)"
- **Decision:** The recommended `en` and `uk` copy as written; Stay on Page `outline`, first, initial focus; Discard Changes the one `default` action (D-02-24).

### Q2 [scope] — Exits the application starts itself (blocking, story C2)

- **Status:** answered
- **Question:** Does the guard stay silent on exits the application makes itself: the session-ended redirect to Session Expired (D-02-05 / D-01-25), the cross-tab signed-out redirect, and the success navigation to Details?
- **Why it matters:** these use `window.location.replace` (except success), which fires `beforeunload`; without an exemption the browser prompt appears on an ended session.
- **Recommended:** silent — FR-050 speaks of the user starting to leave; the guard is lifted before any app-initiated `window.location` change (also after Discard → Log out).
- **Answer:** "Silent on all three (Recommended)"
- **Decision:** No dialog and no browser confirmation on the session-ended redirect, the cross-tab signed-out redirect and the success navigation; the guard is lifted before any app-initiated `window.location` change, also after Discard → Log out (D-02-24).

### Q3 [a11y] — Focus after Stay; Escape and outside click (blocking, story C3)

- **Status:** answered
- **Question:** Where focus goes after Stay on Page, and whether Escape / outside click count as Stay.
- **Why it matters:** `onCloseAutoFocus`; after a mouse click or browser Back the previously focused element may be none or the body (NFR-005).
- **Recommended:** Escape and outside click = Stay; focus returns to the control that started the exit when it is still focusable, otherwise to the page title (`h1` with `tabIndex={-1}`).
- **Answer:** "Esc = Stay, focus to the control (Recommended)"
- **Decision:** Escape and outside click = Stay on Page; focus returns to the control that started the exit when still focusable, otherwise to the page title (`h1`, `tabIndex={-1}`) (D-02-24).

### Q4 [scope] — Onboarding Create step (non-blocking, story C4)

- **Status:** assumed
- **Question:** Does the onboarding Create step (D-01-09, EPIC-06) get the guard?
- **Why it matters:** `CreateProjectForm` takes `onCreated` for that step; the guard could be wired inside the form or by the page.
- **Recommended:** decided in EPIC-06; here the guard is wired so the step can reuse or omit it; nothing built for onboarding now.
- **Answer:** Not asked one by one; the recommendation is taken and confirmed with the closing summary.
- **Decision:** Not decided here: EPIC-06 decides whether the onboarding step is guarded; the guard is wired so the step can reuse or omit it; nothing is built for onboarding.

### Q5 [acceptance] — "Leaves the application" in AC-4 (non-blocking)

- **Status:** assumed
- **Question:** FR-050 bullet 2 also names "leaves the application" (typed URL, external link); story AC-4 names only close and reload. Widen AC-4?
- **Why it matters:** the same `beforeunload` covers it; the manual check at acceptance gains a step.
- **Recommended:** yes, AC-4 reads "close, reload or leave the application".
- **Answer:** Not asked one by one; the recommendation is taken and confirmed with the closing summary.
- **Decision:** AC-4 covers close, reload and leaving the application (typed URL, external link).

### Q6 [states] — Raw or normalized comparison (non-blocking)

- **Status:** assumed
- **Question:** "Differ from the opening values": raw field values or normalized (trimmed) ones?
- **Why it matters:** react-hook-form's dirty state compares raw values; a normalized compare needs own code.
- **Recommended:** raw values (RHF dirty state); changing back to the exact opening values clears it (AC-5).
- **Answer:** Not asked one by one; the recommendation is taken and confirmed with the closing summary.
- **Decision:** Raw field values (react-hook-form dirty state); changing back to the exact opening values clears it.

### Q7 [states] — Mobile nav drawer (non-blocking)

- **Status:** assumed
- **Question:** A sidebar link in the mobile nav drawer: does the drawer close before the dialog, and on Stay stay closed?
- **Why it matters:** two Radix focus traps (Sheet and Dialog); focus return target.
- **Recommended:** the drawer closes as today, the dialog opens; Stay leaves the drawer closed and focus follows Q3.
- **Answer:** Not asked one by one; the recommendation is taken and confirmed with the closing summary.
- **Decision:** The drawer closes as today, then the dialog opens; Stay leaves the drawer closed; focus goes to the page title (Q3 fallback).

### Q8 [states] — Exit while Create is submitting (non-blocking)

- **Status:** assumed
- **Question:** While Create is submitting, does an exit still open the dialog, and what does Discard do with the in-flight request?
- **Why it matters:** the create may still succeed after the user left.
- **Recommended:** the dialog opens as usual; Discard leaves and drops the entries; a create that completes anyway is visible in the list (no extra handling, no toast).
- **Answer:** Not asked one by one; the recommendation is taken and confirmed with the closing summary.
- **Decision:** The dialog opens as usual while submitting; Discard leaves and drops the entries; a create that completes anyway shows in the list, with no extra handling and no toast.

## Decisions

- D-02-24 (Q1, Q2, Q3): dialog copy and action order, Escape / outside click = Stay, focus after Stay, silence on app-initiated exits — recorded in the epic's decisions.md.

## Assumptions

- A1 (Q4): the onboarding Create step is settled in EPIC-06; nothing built for it here.
- A2 (Q5): AC-4 also covers leaving the application (typed URL, external link).
- A3 (Q6): "differ" compares raw field values (RHF dirty state).
- A4 (Q7): the mobile drawer closes before the dialog and stays closed on Stay; focus → page title.
- A5 (Q8): an exit while submitting opens the dialog; Discard does not cancel the in-flight create.

## Out of scope

- Edit Project (US-02-08-web); forms in dialogs (BRD §14).

## Needs an ADR

- None.

## Spec checklist

- The guard's home outside `features/*` (hook, Provider if any) and how each exit consults it: in-app `Link`s (back link, sidebar, drawer, logo), browser Back, `LocaleToggle` (held before the cookie write), Log out; Cancel bypasses by control, not by URL.
- When the guard is armed and lifted: raw dirty state; lifted on success, on Discard (before `window.location.replace` of Log out), on app-initiated redirects, and when the page is hidden by Activity.
- Discard drops the draft (today it is kept while hidden) and completes the held exit unchanged.
- Dialog: `ConfirmDialog`, local state, D-02-24 copy as `en` + `uk` keys, action order and variants, Escape / outside = Stay, focus return with the page-title fallback (drawer, browser Back).
- `beforeunload` for close, reload and leaving the application; modifier-click is not a leave.
- Exit while submitting; UI states; no toast.
- Tests per AC (AC-4 manual in a real browser, with the leave-the-application step); the pattern §13 row to promote for browser Back.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given the dialog, when I choose Stay on Page, press Escape or click outside it, then it closes, every value and field error is kept, and focus returns to the control that started the exit (to the page title when that control is gone or the exit was browser Back); when I choose Discard Changes, then the navigation I started completes and the entries are dropped. _(FR-050 bullet 1; PRJ-AC-043; NFR-005; D-02-24)_
- AC-4 changed to: Given the same changed form, when I close or reload the tab or leave the application (a typed URL, an external link), then the browser's own confirmation is shown. _(FR-050 bullet 2; PRJ-AC-044)_ Checked manually at acceptance in a real browser (close, reload, typed URL).
- AC-5: add "or an exit the application starts itself (session ended, signed out in another tab)" to the Given list; reference D-02-24.
- UI line: "(copy settled at CLARIFICATION)" → "(copy: D-02-24)"; Stay on Page `outline` and first, Discard Changes `default`.
- `epic_refs`: add D-02-24.
