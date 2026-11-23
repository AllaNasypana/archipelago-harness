---
artifact_type: clarification
story: US-01-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-22T21:00:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 26 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bdfa978c62d1 }
---

# US-01-07-web — Clarification

## Hypothesis

A server-rendered reminder on the placeholder Dashboard, shown only when the account read says
`emailVerified: false`, that the user can dismiss for the rest of the current session without
anything else in the app being blocked.

## Questions

### Q1 [design] — The mockup's "Verify email" button on the banner

- **Status:** answered
- **Question:** The mockup banner has a "Verify email" button, but resend (US-01-14-api) and the
  Account page (US-01-08-web) do not exist yet. What does the banner offer besides dismiss?
- **Why it matters:** A button with no working target is a dead end; it decides the banner's
  components, copy and tests.
- **Recommended:** Text only plus dismiss (×), no action button now; US-01-08-web adds a link to the
  Account page, where resend lives (EV-05).
- **Answer:** "Лише текст + × (Recommended)"
- **Decision:** The banner has icon, title, text and a dismiss (×) button only; no "Verify email"
  button (mockup correction for this story). US-01-08-web may add a link to the Account page.

### Q2 [states] — Where "dismissed for the current session" is kept

- **Status:** answered
- **Question:** How is the dismissal kept so it lasts until the session ends and the banner shows
  again in a new session (EV-05, EV-AC-08, UI-12)?
- **Why it matters:** Decides whether the banner flashes on load, whether it reappears after
  sign-out/sign-in in the same tab, and the story risk (a `bff` session column makes it `high`).
- **Recommended:** A browser-session cookie (no `Max-Age`) set by a same-origin BFF POST, read
  server-side (no flash), deleted by sign-out and every `endSession()`. A browser restart counts as
  a new session. No migration, risk stays normal.
- **Answer:** "Кукі сесії браузера (Recommended)"
- **Decision:** D-01-31: a cookie without `Max-Age`/`Expires`, set by a same-origin BFF POST
  (`withSameOrigin`), read server-side so the Dashboard renders without the banner at once, deleted
  on sign-out and by every `endSession()`. Browser restart, sign-out or new sign-in → the banner
  shows again. No `bff` column, no migration; risk stays normal.

### Q3 [scope] — Pages that show the banner

- **Status:** answered-from-repo
- **Answer:** EV-05, EV-AC-08 and UI-12 name the Dashboard only.
- **Decision:** Dashboard only (`/<locale>/dashboard`); other protected pages show no banner.

### Q4 [bff] — Source of the status and a failed read

- **Status:** answered-from-repo
- **Answer:** US-01-13-api spec: `GET /api/v1/account` returns `emailVerified`; web
  `getAccount()` already maps it (US-01-06-web). The Dashboard already calls `requireAccount`,
  which returns `null` on a failed read without a redirect for 5xx (web-patterns §11).
- **Decision:** The banner shows only when the read succeeds with `emailVerified: false`; a failed
  read (null) shows no banner. The status comes from the same request-cached read, no second call.

### Q5 [copy] — en/uk wording

- **Status:** assumed
- **Recommended:** The spec drafts the strings from the mockup ("Verify your email" / "Confirm your
  email address to keep your account secure."), D-01-18 terms, approved at the spec gate.
- **Decision:** Copy approved at HUMAN_SPEC_APPROVAL.

## Decisions

- C1 (Q1): Banner = icon + title + text + dismiss (×); no "Verify email" button (mockup
  correction).
- D-01-31 (Q2): Dismissal in a browser-session cookie set by a same-origin BFF POST, read
  server-side, deleted when the BFF session ends.
- C3 (Q3): Dashboard only.
- C4 (Q4): Banner iff the account read succeeds with `emailVerified: false`; failed read → none.

## Assumptions

- A1 (Q5): en/uk copy drafted in the spec and approved at its gate.
- A2: Verifying in another tab is reflected on the next Dashboard render; no live update.

## Out of scope

- Resend and the Account page (US-01-14-api, US-01-08-web).

## Needs an ADR

- None.

## Spec checklist

- Where the banner renders on `app/[locale]/(protected)/dashboard/page.tsx`, and how
  `requireAccount` (or the cached account read) exposes `emailVerified` without a second NestJS
  call (C4); its Suspense/streaming placement (web-patterns §6).
- Component in `features/auth`: icon (`aria-hidden`) + title + text, `role="status"` or a region
  with a heading; dismiss is a `<button>` with an accessible name (en/uk), `focus-ring`, keyboard;
  meaning not by color alone; 360 px without horizontal scroll (NFR-005, NFR-006).
- Dismiss flow: BFF `POST /api/…` with `withSameOrigin`, sets the cookie (name in
  `features/auth/constants.ts`, `Path=/`, `SameSite=Lax`, `Secure` in production, `HttpOnly`, no
  `Max-Age`), response, client hides the banner at once (optimistic) and on failure; where focus
  goes after the banner disappears.
- Cookie deletion on sign-out (`signOutSession` path) and in `endSession()` (session clear, Session
  Expired); a test for each.
- en/uk strings (A1), D-01-18 terms.
- Tests per AC: component (render, dismiss by keyboard, accessible name), page/server helper
  (Unverified + no cookie → banner; cookie → none; Verified → none; failed read → none), BFF route
  (same-origin, cookie attributes), sign-out / `endSession` delete the cookie.

## Story changes

Applied to story.md v2 after the human's "yes" (2026-11-22):

- AC-1 → Given an Unverified user (account read succeeds with `emailVerified: false`) opens
  Dashboard in a session where the banner was not dismissed, then a nonintrusive banner with an
  icon, a title and text says the email is not verified, with one dismiss (×) button and no other
  action. _(EV-AC-08, EV-05, UI-12)_
- AC-2 → Given the banner is dismissed, then it disappears at once and stays hidden on every
  Dashboard render until the session ends (sign-out, session end or browser restart), and shows
  again in a new session. _(EV-AC-08, UI-12, D-01-31)_
- AC-3 → Given a Verified user, or an account read that fails, then no banner is shown.
  _(EV-05)_
- AC-4 unchanged.
- Notes: replace "Where the dismissal is kept is decided at SPECIFICATION; if it lives in the `bff`
  session record, risk becomes `high`." with "Dismissal: browser-session cookie (D-01-31). Mockup
  correction: no "Verify email" button on the banner (CLARIFICATION C1); US-01-08-web may add a
  link to Account."
