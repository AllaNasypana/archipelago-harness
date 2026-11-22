---
artifact_type: clarification
story: US-01-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-22T14:15:16Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 25 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: faf284325366 }
---

# US-01-06-web — Clarification

## Hypothesis

A public page `/<locale>/verify-email?token=…` that never consumes the token on GET. Verify Email
posts it once through a same-origin BFF route to `POST /api/v1/auth/verify-email`, then shows one
neutral result state with exactly one next step chosen by the session, never offers a resend from
the link, and keeps the token out of referrers and third parties.

## Questions

### Q1 [navigation] — Next step on the expired and invalid/used states

- **Status:** answered
- **Question:** The mockup's "Send New Link" cannot resend (EV-07, EV-AC-12), and the Account page
  with resend (US-01-08-web) does not exist yet. What is the one action on these states?
- **Why it matters:** A link to `/account` is a dead link until US-01-08-web ships; the action
  decides the routes, copy and tests of AC-4.
- **Recommended:** Signed in → **Continue to App** (Dashboard); signed out → **Go to Login**. The
  text says a new link can be requested from the Account page. US-01-08-web may later point the
  signed-in action to Account.
- **Answer:** "By session (Recommended)"
- **Decision:** Expired and invalid/used show one action: signed in → Continue to App
  (`/<locale>/dashboard`), signed out → Go to Login (`/<locale>/login`); no "Send New Link"; the
  text points to the Account page for a new link.

### Q2 [states] — When "Email Already Verified" shows

- **Status:** answered
- **Question:** D-01-30 shows it only to a signed-in user whose own account is Verified. Does it
  replace both the expired and the invalid/used state for that user?
- **Why it matters:** Decides which outcomes read the account and which state wins.
- **Recommended:** Yes: for a signed-in, Verified user every non-success outcome shows Email
  Already Verified with Continue to App. Signed out or Unverified → the neutral state.
- **Answer:** "Both (Recommended)"
- **Decision:** `verification_link_expired` or `verification_link_invalid` + signed in + own
  account Verified → Email Already Verified with Continue to App; otherwise the neutral expired or
  invalid/used state.

### Q3 [bff] — Token in the address bar and referrers

- **Status:** answered
- **Question:** How is the token kept out of referrers and history?
- **Why it matters:** AC-5 (§7.8, D-01-29); a refresh before the click must still work.
- **Recommended:** The page sends `Referrer-Policy: no-referrer`, loads no third-party asset and no
  analytics, and keeps the token in the URL until a final result; then it replaces the URL with
  `/<locale>/verify-email` (no query).
- **Answer:** "No-referrer + clean URL (Recommended)"
- **Decision:** `Referrer-Policy: no-referrer` on the verify page; no third-party asset or
  analytics; the token stays in the URL until a final result (success, expired, invalid/used,
  already verified), then the URL is replaced with `/<locale>/verify-email`. The token is sent
  only in the POST body to the same-origin BFF.

### Q4 [states] — Server-error state

- **Status:** answered
- **Question:** What does the server-error state (UI-11) offer?
- **Why it matters:** The token is not consumed on a 5xx or timeout, so a retry is safe.
- **Recommended:** A neutral "We couldn't verify your email right now" with **Try Again**, which
  posts the same token once more.
- **Answer:** "Try Again (Recommended)"
- **Decision:** 5xx, timeout, network failure or any unexpected BFF answer → server-error state
  with one **Try Again** that posts the same token again through the same verifying state and
  double-submit guard; the token stays in the URL.

### Q5 [design] — The mockup's secondary "Go to Login" link

- **Status:** answered
- **Question:** The mockup shows "← Go to Login" under every button, including Verify Email and
  the success states. Keep it?
- **Why it matters:** AC-3 says exactly one action on success; a signed-in user sent to Login is
  bounced to Dashboard.
- **Recommended:** Drop it everywhere: Ready shows only Verify Email, each result shows one action.
- **Answer:** "Drop it (Recommended)"
- **Decision:** No secondary "Go to Login" link: Ready shows only Verify Email, Verifying shows the
  loading button, each result state shows exactly one action. Mockup correction for this story.

### Q6 [navigation] — Route and access

- **Status:** answered-from-repo
- **Answer:** `/<locale>/verify-email?token=<token>` (D-01-29, D-01-13). The page works signed in
  or out (story notes), so `/verify-email` joins `PUBLIC_PATHS` only, not `AUTH_PATHS`, and lives in
  the `(public)` route group in `AuthLayout` (web-patterns §2, D-01-28 pattern).
- **Decision:** Public page in `(public)`; added to `PUBLIC_PATHS`; a session cookie never
  redirects it.

### Q7 [bff] — API contract and error mapping

- **Status:** answered-from-repo
- **Answer:** US-01-06-api spec: public `POST /api/v1/auth/verify-email` with `{ token }` →
  `204`; `422 verification_link_expired`; `422 verification_link_invalid` (unknown, used or
  superseded); `400 validation_failed` for a missing, empty or over-1024 token; no session needed;
  no rate limit, so no `X-Client-Ip` (C1). The BFF wraps it in a same-origin
  `POST /api/auth/verify-email` (`withSameOrigin`, web-patterns §11) and maps it in `lib/api`
  (web-patterns §7, 5 s timeout D-01-25). No shared validation vectors (api spec "Shared vectors").
- **Decision:** `400 validation_failed` maps to the invalid/used state (a truncated link is just an
  invalid link); 5xx, timeout, network and unknown codes map to the server-error state (Q4).

### Q8 [states] — "Active session" for the one CTA (EV-06, EV-AC-10)

- **Status:** answered-from-repo
- **Answer:** D-01-30: known from the account read model; `GET /api/v1/account` already returns
  `emailVerified` (US-01-13-api `AccountResponseDto`).
- **Decision:** Signed in = the account read through the BFF session succeeds. Any other result
  (no cookie, ended session, 5xx) counts as signed out for the CTA, and this public page never
  redirects to Session Expired.

### Q9 [scope] — Superseded link clicked mid-flow (carry-over from US-01-06-api)

- **Status:** answered-from-repo
- **Answer:** The api answers `verification_link_invalid` for a superseded token (US-01-06-api spec
  Open point 1, confirmed at its HUMAN_SPEC_APPROVAL 2026-11-19). The page shows the neutral
  invalid/used state (or Email Already Verified per Q2), so a link superseded while the user clicks
  is covered by AC-4.
- **Decision:** No extra state; D-01-30 gets a note that "invalid" includes superseded tokens.

### Q10 [copy] — en/uk wording

- **Status:** assumed
- **Recommended:** The spec drafts the en/uk strings from the mockup titles (Verify Your Email,
  Email Verified, Email Already Verified, Verification Link Expired, Invalid Verification Link) plus
  the server-error state, using D-01-18 terms (Account «Акаунт»), for approval at the spec gate.
- **Decision:** Copy approved at HUMAN_SPEC_APPROVAL, as for the US-01-06-api email.

## Decisions

- C1 (Q1): Expired and invalid/used offer one action by session: Continue to App or Go to Login;
  no "Send New Link"; the text points to the Account page.
- C2 (Q2): Signed in + own account Verified + expired or invalid outcome → Email Already Verified
  with Continue to App.
- C3 (Q3): `Referrer-Policy: no-referrer`, no third-party assets or analytics, token only in the
  same-origin POST body, URL cleaned after a final result.
- C4 (Q4): Server error → one Try Again that re-posts the same token.
- C5 (Q5): No secondary "Go to Login" link anywhere (mockup correction).
- C6 (Q6): Public route in `(public)`, in `PUBLIC_PATHS` only.
- C7 (Q7): BFF `POST /api/auth/verify-email` with `withSameOrigin`; `400` → invalid/used; other
  failures → server error.
- C8 (Q8): Signed in = account read succeeds; never a Session Expired redirect from this page.
- D-01-30 (Q9): note added — "invalid" includes a superseded (invalidated) token.

## Assumptions

- A1 (Q10): en/uk copy is drafted in the spec and approved at its gate.
- A2: A URL without a `token`, or with an empty one, shows the invalid/used state without posting.
- A3: Visiting the page while signed in does not change the session; verification never signs in
  (US-01-06-api A1).

## Out of scope

- Resend and its cooldown (US-01-14-api, US-01-08-web); the Dashboard banner (US-01-07-web).
- Pointing the signed-in action of the expired/invalid states to the Account page (US-01-08-web may
  change it).
- Any GET route that verifies (EV-03).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(public)/verify-email/page.tsx`, `PUBLIC_PATHS` change, metadata titles en/uk;
  `Referrer-Policy: no-referrer` for this page (how it is set) and a test for it.
- States: Ready, Verifying, Email Verified, Email Already Verified, Verification Link Expired,
  Invalid Verification Link, server error; the single action of each and its target
  (`/<locale>/dashboard`, `/<locale>/login`, Try Again); focus and live-region announcement when the
  state changes; icon plus text, never color alone; 360 px.
- Reading `token` from `searchParams` (Zod with `.catch`, web-patterns §4/§6); missing → invalid.
- BFF route `POST /api/auth/verify-email`: `withSameOrigin`, body parsing and rebuild, response
  contract (outcome + whether signed in / Verified, or another split), no session change, never logs
  the token; `lib/api/verify-email.ts` adapter with 5 s timeout and the error mapping of C7.
- How the account read decides the CTA and Already Verified without redirecting (C2, C8).
- Double-submit guard on Verify Email and Try Again (web-patterns §10a), `useMutation`.
- URL replacement after a final result (C3).
- en/uk strings for every state (A1), D-01-18 terms.
- Tests per AC: component states, hook, BFF route handler, adapter, proxy path list, referrer header.

## Story changes

Applied to story.md v2 after the human's "yes" (2026-11-22):

- AC-1 → Given `/<locale>/verify-email?token=<token>` is opened signed in or out, then Verify
  Your Email shows one **Verify Email** button and nothing is posted, so the token is not used; a
  missing token shows the invalid/used state. _(EV-AC-04, EV-03, UI-10, D-01-29)_
- AC-2 → Given Verify Email (or Try Again) is pressed, then the button shows the verifying state
  and the token is posted once to the same-origin BFF, which calls `POST /api/v1/auth/verify-email`.
  _(UI-10, UI-AC-04)_
- AC-3 → Given success, then Email Verified shows exactly one action: **Continue to App** with an
  active session, otherwise **Go to Login**. _(EV-AC-10, EV-06)_
- AC-4 → Given an expired or invalid/used outcome, then a signed-in user whose account is Verified
  sees Email Already Verified with Continue to App, and everyone else the neutral expired or
  invalid/used state with one action (Continue to App signed in, Go to Login signed out) and a
  pointer to the Account page; a server error shows Try Again; nothing on the page requests a new
  email. _(EV-AC-11, EV-AC-12, EV-06, EV-07, UI-11, D-01-30)_
- AC-5 → Given these pages, then they send `Referrer-Policy: no-referrer`, load no third-party asset
  or analytics, never log the token, and replace the URL without the token after a final result.
  _(§7.8, D-01-29)_
- Notes: `(public)` route, `PUBLIC_PATHS`; mockup correction: no secondary "Go to Login" link.
