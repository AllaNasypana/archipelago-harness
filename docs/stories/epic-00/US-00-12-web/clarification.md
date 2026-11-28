---
artifact_type: clarification
story: US-00-12-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-28T14:24:33Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
---

# US-00-12-web — Clarification

## Questions

### Q1 [scope] — Account resend "already verified" toast (story C1)

- **Status:** answered
- **Question:** On the Account page, Resend answers `409 email_already_verified`. The page then shows the `info` toast "Your email is already verified." (`account.resend.alreadyVerified`), refreshes and focuses the email heading. Is this a failed action whose toast stays, now with the 10 s lifetime, or a success-like result whose toast is removed because the refreshed status is the confirmation?
- **Why it matters:** FR-049 bullet 3 counts "the changed status" as the confirmation, but the request was refused (409). If the toast is removed, the `info` tone loses its last caller (AC-5 removes the Check Your Inbox one), so the tone, its icon entry and the string go as well, and the `resend-outcome` tests change.
- **Recommended:** Keep it as a 10 s `info` toast: the user pressed Resend and nothing was sent; without a message the page silently changes from Unverified to Verified.
- **Answer:** "Keep, 10 s (Recommended)"
- **Decision:** The Account resend `409 email_already_verified` is a refused action: its `info` toast `account.resend.alreadyVerified` stays, with the 10 s lifetime; the `info` tone stays with this one caller.

### Q2 [states] — Resume of the paused countdown

- **Status:** answered
- **Question:** When pointer and keyboard focus have both left, does the countdown restart the full 10 s or continue with the time that was left?
- **Why it matters:** sonner continues with the remaining time for hover; a focus pause built on top must behave the same, and the tests pin one of the two.
- **Recommended:** Continue with the remaining time, the same as sonner's hover pause.
- **Answer:** "Continue remaining (Recommended)"
- **Decision:** After a pause (pointer or focus) the countdown continues with the time that was left; it does not restart.

### Q3 [a11y] — Scope of the focus pause

- **Status:** answered
- **Question:** sonner pauses on hover over the toaster list but not on keyboard focus. Is the focus pause built at the toaster level (any focus inside the toast region pauses every toast, mirroring hover) or per toast (only the toast whose Close button has focus)?
- **Why it matters:** It decides where the code lives (`toaster.tsx` vs `error-toast.tsx`) and what the AC-2 test asserts when two toasts are stacked.
- **Recommended:** Toaster level, mirroring hover, so pointer and focus pause the same set.
- **Answer:** "All toasts (Recommended)"
- **Decision:** Keyboard focus anywhere inside the toast region pauses every shown toast, the same set hover pauses.

## Decisions

- C1 (Q1): the Account resend "already verified" result keeps its `info` toast, now gone after 10 s; the toast tones that remain are `destructive`, `warning` and `info`.
- C2 (Q2): a paused countdown continues with the remaining time.
- C3 (Q3): pointer and keyboard focus pause the same set — every toast in the toast region.

## Assumptions

- A1 (context R1): the countdown also pauses while the browser tab is hidden (sonner behavior that cannot be switched off); nothing is built or tested for it beyond not breaking it. The human was told and did not veto.

## Out of scope

- The inline Google sign-in alert, banners, field errors and inline save status: unchanged (FR-049 bullet 4, context R2).
- Toast position (D-02-14) and look of the remaining tones.
- Any change to the Account resend flow other than the toast lifetime.

## Needs an ADR

- None.

## Spec checklist

- `showErrorToast`: 10 s lifetime for every tone; Close dismisses earlier; replacement by a new attempt unchanged; the `ErrorToast` look (inline Google alert) gets no lifetime.
- Pause: pointer (sonner, whole list) and keyboard focus inside the toast region (built here, whole list); resume with the remaining time once both have left; the toast never takes focus.
- Tones: `success` removed (type, `TONES` entry, icon import); `destructive`, `warning`, `info` stay; `success-*` design tokens stay.
- Callers: Edit Project Save → plain navigation to the D-02-20 return target; Restore → Active state and title focus, no toast; Check Your Inbox Resend → restarted countdown only; Account resend `already_verified` unchanged apart from the lifetime.
- Strings removed in `en` and `uk`: `projects.edit.saved`, `projects.details.restored`, `auth.forgotPassword.inbox.resendSent`; no new string.
- Tests: fake-timer cases for 10 s, hover pause, focus pause, resume with remaining time, Close; specs of DONE stories that assert success toasts or "stays until Close" updated (requirement changed, FR-049).
- Promotion: web-patterns §7 (`07-bff-errors.md` toast bullet), `12-tests.md` if fake-timer handling changes.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given any page, when a failed or refused action shows a toast (tone `destructive`, `warning` or `info`, including the Account resend "Your email is already verified."), then the toast disappears by itself 10 seconds after it appears; Close dismisses it earlier; a new failed attempt still replaces it with a new toast.
- AC-2 changed to: Given one or more toasts are shown, when the pointer is over the toast region or the keyboard focus is inside it (a Close button), then the countdown of every shown toast pauses, and it continues with the time that was left when both have left; the toast still never takes focus itself.
- UI paragraph: `forgotPassword.inbox.resendSent` corrected to `auth.forgotPassword.inbox.resendSent`.
- Notes: after "the toast component loses its `success` tone" add "the `info` tone stays for the Account resend `409 email_already_verified` toast (`account.resend.alreadyVerified`), which also gets the 10 s lifetime".
- "Candidate questions for CLARIFICATION" replaced by a line pointing to clarification.md (C1 → Q1 keep; C2 → answered by the repository, context R1).
