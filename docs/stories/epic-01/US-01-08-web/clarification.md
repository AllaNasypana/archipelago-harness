---
artifact_type: clarification
story: US-01-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T09:07:38Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: d4d1abdbf8f9 }
---

# US-01-08-web — Clarification

## Hypothesis

A protected `/<locale>/account` page (the sidebar already links it) with one Email card: the
address, a Verified/Unverified badge (icon + text), and for Unverified users a **Resend
verification email** button that posts through a same-origin BFF route to
`POST /api/v1/account/verification-email` and shows the server's wait as a countdown on the button.

## Questions

### Q1 [bff] — Showing the cooldown when the page opens

- **Status:** answered
- **Question:** The api reveals the remaining cooldown only as `Retry-After` on a `429`; the account
  read does not carry it (US-01-14-api spec, F6 not added). After a reload inside the 60 s, the
  page cannot know the wait. Accept "button enabled; the click answers with the wait", or add the
  field to the api first?
- **Why it matters:** AC-3 says "resend is unavailable and the remaining wait is shown until it
  ends". Taken literally that is an api contract gap (→ `BLOCKED`, new api story).
- **Recommended:** Accept: after `204` the button shows a 60 s countdown; after a `429` it counts
  down from `Retry-After` and a toast says to wait. On a fresh page load the button is enabled;
  the server still enforces the cooldown, so nothing is sent early. AC-3 reworded accordingly.
- **Answer:** "Кнопка активна, відлік після кліку (Recommended)"
- **Decision:** No api change. After `204` the button is disabled with a 60 s countdown; after a
  `429` it counts down from `Retry-After` and a toast (no number) says to wait. A fresh page load
  shows the button enabled; the server's refusal reveals the wait.

### Q2 [navigation] — Links to Account from the banner and the verify pages

- **Status:** answered
- **Question:** US-01-07-web C1 and US-01-06-web "Out of scope" left it to this story to link the
  Dashboard banner and the signed-in expired/invalid verify states to Account. Add them?
- **Why it matters:** Today an Unverified user with an expired link is sent to Dashboard, and the
  banner has no action; resend lives only on Account.
- **Recommended:** Both: the banner gets a text link "Go to Account" (keeps ×), and the signed-in
  expired and invalid/used states' one action becomes **Go to Account** instead of Continue to App.
- **Answer:** "Обидва (Recommended)"
- **Decision:** The Dashboard banner (US-01-07-web) gains a text link **Go to Account**
  (`/<locale>/account`) and keeps ×. On the verify page (US-01-06-web) the signed-in expired and
  invalid/used states' single action becomes **Go to Account**; signed out stays Go to Login;
  success and Email Already Verified keep Continue to App.

### Q3 [states] — Answer `409 email_already_verified`

- **Status:** answered
- **Question:** The page may be stale (verified in another tab). What happens on `409`?
- **Recommended:** Refresh the page data (`router.refresh()`), so it shows Verified without the
  button, plus a neutral toast "Your email is already verified."
- **Answer:** "Оновити статус + тост (Recommended)"
- **Decision:** `409 email_already_verified` → the page data is refreshed (Verified, no button) and
  a neutral toast says the email is already verified.

### Q4 [design] — Page shape against the mockup

- **Status:** answered-from-repo
- **Answer:** D-01-06: `/account` holds only this section in EPIC-01; the sidebar already links
  `/account` (`components/layout/nav-items.ts`). Mockup panel 4 draws "Settings" with tabs; design
  README: no avatar (D5), timezone belongs to Settings (A9). D-01-18: Account «Акаунт».
- **Decision:** Page `/<locale>/account` in `(protected)`, title Account «Акаунт», no tabs, one
  Email card: address, status badge (icon + text), helper text, and for Unverified the resend
  button with its hint, as in panel 4.

### Q5 [copy] — Countdown text and plural formatting

- **Status:** answered-from-repo
- **Answer:** web-patterns §10a and §5: a retry countdown is visible text on the disabled button
  ("Sign In (3s)") with a constant `aria-label`; `uk` avoids plurals ("{seconds} с"). backlog Open
  questions: the plural ADR is needed only if the wait is shown as counted words.
- **Decision:** Countdown as "Resend verification email ({seconds}s)" / "… ({seconds} с)"; no plural
  ADR needed.

### Q6 [bff] — BFF route and error mapping

- **Status:** answered-from-repo
- **Answer:** US-01-14-api spec: `204`, `401` (§8), `409 email_already_verified`, `429 rate_limited`
  + `Retry-After`; optional body `{ locale }`; needs `X-Client-Ip` (D-01-16). web-patterns §7
  (429 copied with `Retry-After`), §11 (`withSameOrigin`, locked session), D-01-25 (5 s timeout,
  session ended → `401 { code }` and Session Expired), D-01-20 (toasts).
- **Decision:** BFF `POST /api/account/verification-email` (`withSameOrigin`), forwards
  `X-Client-Ip` and the UI locale; `lib/api/request-verification-email.ts`; 5xx, timeout, network →
  toast, button enabled again.

### Q7 [states] — Source of the email and status

- **Status:** answered-from-repo
- **Answer:** `GET /api/v1/account` returns email and `emailVerified` (US-01-13-api);
  `requireAccount` (web-patterns §11) returns `{ fullName, emailVerified }` from the
  request-cached read.
- **Decision:** `requireAccount` also returns `email`; no second NestJS call; a failed read shows
  the page's error state, not a wrong status.

## Decisions

- C1 (Q1): No api change; the countdown starts after `204` (60 s) or `429` (`Retry-After`); a
  fresh load shows the button enabled and the server's refusal reveals the wait.
- C2 (Q2): Banner gains **Go to Account**; verify page signed-in expired and invalid/used → **Go to
  Account**.
- C3 (Q3): `409` → refresh to Verified + neutral toast.
- C4 (Q4): `/<locale>/account`, title Account «Акаунт», one Email card, no tabs, avatar or
  timezone.
- C5 (Q5): Countdown on the disabled button "({seconds}s)" / "({seconds} с)"; no plural ADR.
- C6 (Q6): BFF `POST /api/account/verification-email` with `withSameOrigin`, `X-Client-Ip`, locale.
- C7 (Q7): `requireAccount` also returns `email`; one cached read.

## Assumptions

- A1: The sent state is a polite live-region line under the button ("We sent a new verification
  link to {email}.") while the countdown runs; en/uk copy drafted in the spec, approved at its gate.
- A2: The countdown lives in client state only; leaving or reloading the page drops it (C1).
- A3: A failed account read (5xx, timeout) shows a neutral error on the Email card with no badge
  and no button, never a guessed status.
- A4: Risk stays `normal` unless the spec touches the `bff` session record beyond the existing
  `withLockedSession` call pattern.

## Out of scope

- Every other Account/Settings section (EPIC-09); Change Password, Delete Account.
- Showing the remaining cooldown on page load (needs an api field, declined in C1).

## Needs an ADR

- None (C5 avoids plural formatting).

## Spec checklist

- Route `app/[locale]/(protected)/account/page.tsx`, metadata titles en/uk; reuse of the existing
  sidebar item `account`.
- `requireAccount` returns `email` (and its callers/tests); Email card Server Component; badge icon
  (`aria-hidden`) + text, never color alone; 360 px.
- Resend client component: `useMutation`, synchronous double-submit guard (web-patterns §10a),
  states idle / sending / sent + countdown / waiting after `429` / error; constant `aria-label`
  during the countdown; focus stays on the button.
- BFF route `POST /api/account/verification-email`: `withSameOrigin`, session handling per §11,
  `X-Client-Ip`, body `{ locale }`; adapter `lib/api/request-verification-email.ts` (5 s timeout,
  `204`, `409`, `429` + `Retry-After`, session ended → `401 { code }` per D-01-25, else
  `unexpected`).
- `409` → `router.refresh()` + toast; `429` → toast without number + countdown; unexpected → toast.
- Banner link Go to Account (US-01-07-web component, tests updated); verify page signed-in
  expired/invalid action → `/<locale>/account` (US-01-06-web component, tests updated).
- en/uk strings (A1), D-01-18 terms.
- Tests per AC: page/server helper (Verified, Unverified, failed read), component states and
  countdown with fake timers, BFF route (same-origin, header forwarding, each status), adapter,
  banner and verify-page link changes.

## Story changes

- AC-1 → Given the Account page (`/<locale>/account`), then one Email card shows the address and
  its status, Verified or Unverified, with an icon and text, not by color alone; a failed account
  read shows a neutral error and no status. _(EV-AC-09, NFR-005, D-01-06)_
- AC-2 → Given an Unverified user, then **Resend verification email** is offered; pressing it posts
  once through the BFF with a loading state; `204` shows the sent state; an unexpected failure
  shows a toast and allows a retry; `409 email_already_verified` refreshes the page to Verified with
  a toast. _(EV-AC-09, UI-13)_
- AC-3 → Given a resend was just accepted (`204`, 60 s) or refused with `429` (`Retry-After`), then
  the button is disabled and shows the remaining seconds until the wait ends; a `429` also shows a
  toast. The server enforces the cooldown; a fresh page load shows the button enabled.
  _(EV-AC-06, UI-13, D-01-20)_
- AC-4 unchanged.
- AC-5 (new) → Given an Unverified user, then the Dashboard banner links to Account (**Go to
  Account**, × kept), and on the verify page the signed-in expired and invalid/used states offer
  **Go to Account** as their one action. _(EV-05, EV-06, EV-AC-09)_
- Notes: replace "If the wait is shown as a counted number ("in 45 seconds"), the plural-formatting
  ADR is needed first (backlog → Open questions)." with "Countdown on the button as "({seconds}s)" /
  "({seconds} с)" (web-patterns §10a), no plural ADR. Cooldown on page load is not shown
  (CLARIFICATION C1). Touches US-01-07-web banner and US-01-06-web verify states (C2)."

Applied to story.md v2 after the human's "yes" (2026-11-23).
