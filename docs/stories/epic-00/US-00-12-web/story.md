---
id: US-00-12-web
epic: EPIC-00
layer: web
title: Show toasts only for errors, gone after 10 seconds
risk: normal
depends_on: null
brd_refs: [FR-049, NFR-005, BR-032]
epic_refs:
  [
    EPIC-02 PRJ-AC-019,
    EPIC-02 PRJ-AC-031,
    EPIC-02 PRJ-AC-042,
    EPIC-02 PRJ-BR-022,
    EPIC-02 PRJ-BR-023,
    EPIC-02 PRJ-BR-024,
    D-02-22,
  ]
version: 2
---

# US-00-12-web — Show toasts only for errors, gone after 10 seconds

**As** a user of any page **I want** a notification only when something went wrong, and for it
to go away by itself **so that** the result of a successful action speaks for itself and an
error does not stay on screen after I have read it.

- **AC-1** Given any page, when a failed or refused action shows a toast (tone `destructive`,
  `warning` or `info`, including the Account resend "Your email is already verified."), then the
  toast disappears by itself 10 seconds after it appears; Close dismisses it earlier; a new
  failed attempt still replaces it with a new toast. _(FR-049; PRJ-AC-042, PRJ-BR-024; D-02-22)_
- **AC-2** Given one or more toasts are shown, when the pointer is over the toast region or the
  keyboard focus is inside it (a Close button), then the countdown of every shown toast pauses,
  and it continues with the time that was left when both have left; the toast still never takes
  focus itself. _(FR-049; PRJ-AC-042; NFR-005)_
- **AC-3** Given Edit Project, when Save succeeds, then the page opens at its return target
  (Details, or the list it was started from, D-02-20) and no toast is shown. _(PRJ-AC-019,
  PRJ-BR-022, UF-03 step 4)_
- **AC-4** Given an Archived Project's Details, when Restore succeeds, then the Active state is
  shown with focus on the Project title as before and no toast is shown; a failed Restore or
  Archive still shows its error. _(PRJ-AC-031, PRJ-BR-023, UF-06 step 3)_
- **AC-5** Given Check Your Inbox, when Resend succeeds, then no toast is shown and the restarted
  countdown is the confirmation; field errors under their fields, banners and the inline Google
  sign-in alert are unchanged. _(FR-049 bullets 1, 3, 4)_

UI: no mockup change. Mockups that draw a success toast (`03-project-details.html` "Save
success", "Restore success") are overridden by the design README Foundations "Messages"
correction. Strings: `projects.edit.saved`, `projects.details.restored` and
`auth.forgotPassword.inbox.resendSent` (`en` + `uk`) are removed with their use; no new string.

Notes: no success toast remains in the product; the toast component loses its `success` tone;
the `info` tone stays for the Account resend `409 email_already_verified` toast
(`account.resend.alreadyVerified`), which also gets the 10 s lifetime.
Foundation work like US-00-08-web: `components/ui` (`error-toast.tsx`, `toaster.tsx`)
and the callers that show a success toast (`features/projects` Save and Restore hooks,
`features/auth` Check Your Inbox). Justified size exception: removing the `success` tone forces
its two consumers to change in the same change. The 10 s lifetime belongs to the toast shown by
`showErrorToast`, not to the `ErrorToast` look, so the inline alert that reuses it
(`google-sign-in-alert.tsx`, US-01-11-web) keeps staying until dismissed. Error toasts that stay,
now with the 10 s lifetime: rate-limit warnings, `projects.edit.archivedNotSaved`, the Archive and
Restore errors, Log out failure. Specs of DONE stories that assert the Save and Restore success
toasts or "stays until Close" change in this story because the requirement changed (FR-049), not
to hide a defect. Promotes web-patterns §7 (`07-bff-errors.md`, toast bullet: lifetime, pause,
no `success` tone) and, if the fake-timer handling changes, `12-tests.md`.

Clarified in `clarification.md`: C1 → Q1 (the toast stays, 10 s); C2 → answered by the
repository (`context.md` R1).
