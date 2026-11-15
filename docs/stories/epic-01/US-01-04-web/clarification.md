---
artifact_type: clarification
story: US-01-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-15T19:16:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: c441c2a4be01 }
---

# US-01-04-web — Clarification

## Hypothesis

The story adds the `/<locale>/session-expired` page that US-01-15-web already redirects to: it
explains why the session ended (`reason=expired|replaced`), offers only re-authentication, and
after a successful email sign-in opens the validated `returnTo` path instead of Dashboard — the
"Session Recovery" sign-in that LOGIN-02 keeps distinct from normal Login.

## Questions

### Q1 [navigation] — Where re-authentication happens

- **Status:** answered
- **Question:** Does **Log in with Email** reveal the email/password form on the Session Expired
  page itself (and sign in there), or navigate to `/<locale>/login?returnTo=…`?
- **Why it matters:** LOGIN-02 says normal Login always opens Dashboard and only a distinct
  Session Recovery login may return elsewhere; UF-03 step 2 says "navigate to Login with a
  validated internal return destination"; the mockup (`session-management-flow.png`, panel 3) and
  AC-5 put the form and its loading button on the Session Expired card. Decides the route, which
  component owns `returnTo`, and whether Login changes at all.
- **Recommended:** Form on this page — matches the mockup, AC-5 and LOGIN-02; Login stays
  unchanged.
- **Answer:** "Form on this page (Recommended)"
- **Decision:** C1 — **Log in with Email** reveals the email + password form (with Forgot
  password?) on the Session Expired card; it reuses the sign-in form behaviour (US-01-01-web,
  D-01-20) and on success opens the validated return path, else Dashboard. `/login` is unchanged
  and always opens Dashboard (LOGIN-02).

### Q2 [navigation] — Return destination: locale and authorization

- **Status:** answered
- **Question:** How is "an internal app path the user may still open, in the current locale"
  (AC-3) applied?
- **Why it matters:** `internalReturnPath` (US-01-15-web) already accepts only same-origin paths
  under a supported locale; the language toggle on this page may change the locale after
  `returnTo` was built; the BFF cannot pre-check NestJS authorization for an arbitrary page.
- **Recommended:** Current locale, page checks.
- **Answer:** "Current locale, page checks (Recommended)"
- **Decision:** C2 — after sign-in, `returnTo` is re-validated with `internalReturnPath`; if it
  passes, its locale segment is replaced by the page's current locale and it opens; otherwise
  `/<locale>/dashboard`. No extra authorization pre-check: the target page's own NestJS calls
  authorize it (SES-AC-10 "authorized" is met by NestJS, AGENTS.md §3.2).

### Q3 [copy] — Wording per reason, missing reason, and the info box

- **Status:** answered
- **Question:** Exact `en` text for `expired`, `replaced` and a missing/unknown `reason`; is the
  "Secure return flow" info box from `session-management-flow.png` shown?
- **Why it matters:** Strings are externalized `en` + `uk`; `session_invalid` (→ `replaced`) also
  covers other revocations (D-01-24), so the "another device" text may not always be literally
  true.
- **Recommended:** Board text, no info box.
- **Answer:** "Board text, no info box (Recommended)"
- **Decision:** C3 — title "Session Expired"; `expired` and a missing or unknown `reason`: "Your
  session has ended due to inactivity or the 30-day limit. Please sign in again to continue.";
  `replaced`: "Your session is no longer valid because you signed in on another device."; button
  "Log in with Email". No "Secure return flow" info box. `uk` translations are written in the
  spec.

### Q4 [navigation] — Visiting Session Expired with a live session cookie

- **Status:** answered
- **Question:** What happens when a request with a session cookie opens `/session-expired`?
- **Why it matters:** The proxy sends cookie holders away from `AUTH_PATHS` (`/login`,
  `/register`) to Dashboard; the session is normally already cleared before the redirect
  (`/api/session/clear`, `sessionFailureResponse`), but a stale tab or a manual visit can carry a
  cookie.
- **Recommended:** Treat like `/login`.
- **Answer:** "Treat like /login (Recommended)"
- **Decision:** C4 — `/session-expired` is added to both `PUBLIC_PATHS` and `AUTH_PATHS`
  (`features/auth/constants.ts`). A cookie holder is sent to Dashboard; an ended session then
  reaches Session Expired again through `/api/session/clear`, without a cookie. `returnTo` is
  dropped in that case.

### Q5 [scope] — Go to Dashboard, Google button

- **Status:** answered-from-repo
- **Question:** Does the page offer "Go to Dashboard" (drawn on `session-management-flow.png`) or
  Continue with Google?
- **Answer:** No Dashboard link: SES-04 "Do not offer unauthenticated Dashboard access on the
  expired-session screen" (story AC-2). Google arrives with US-01-11-web (story UI note, D-01-08);
  this story leaves room for it above an "or" divider only when that story adds it.
- **Decision:** Only Log in with Email (and the form it reveals).

### Q6 [bff] — Sign-in call, errors and loading

- **Status:** answered-from-repo
- **Question:** Which call re-authenticates and how do its failures and loading look?
- **Answer:** The same BFF `POST /api/auth/sign-in` as Login (US-01-01-web; US-01-01-api, US-01-12-api
  contract); sign-in revokes previous sessions (SES-01). Field errors under fields, other errors
  and `429` as toasts with the countdown on the button (D-01-20, web-patterns §7, §10a). Loading
  and single submit as the sign-in form (UI-AC-04, story AC-5).
- **Decision:** Reuse the sign-in form behaviour; only the success destination differs (C2).

### Q7 [navigation] — Path, locale, language toggle

- **Status:** answered-from-repo
- **Question:** Route and locale handling.
- **Answer:** `/<locale>/session-expired` (D-01-13, D-01-25, US-01-15-web `sessionExpiredPath`);
  under the `(auth)` layout with the EN / УКР toggle (D-01-05); links and redirects keep the
  locale and `returnTo` (web-patterns §10). Query `reason=expired|replaced`, `returnTo` optional.
- **Decision:** Page at `app/[locale]/(auth)/session-expired`; the toggle keeps the query string.

## Decisions

- C1 (Q1): Log in with Email reveals the sign-in form on Session Expired; `/login` unchanged.
- C2 (Q2): `returnTo` re-validated, locale segment set to the current locale, else Dashboard; no
  extra authorization pre-check.
- C3 (Q3): Reason texts from the boards; missing/unknown reason → `expired` text; no info box.
- C4 (Q4): `/session-expired` in `PUBLIC_PATHS` and `AUTH_PATHS`.
- D-01-26 (Q1, Q2, Q4): Session Recovery sign-in lives on Session Expired; Login never reads
  `returnTo` — recorded in the epic's decisions.md (v20).

## Assumptions

- A1 (Q1): The form is hidden until Log in with Email is pressed, and focus then moves to the
  Email field (a11y); the button is not shown again while the form is open.
- A2 (Q3): The `uk` texts are proposed in the spec and confirmed at HUMAN_SPEC_APPROVAL.

## Out of scope

- Continue with Google on Session Expired (US-01-11-web).
- Cross-tab notification when the session ends elsewhere (epic §7.7: UX only, not required here).
- Any change to `/login` (LOGIN-02).
- Distinguishing idle from 30-day expiry in the text: NestJS returns one `session_expired`
  (D-01-24).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(auth)/session-expired` (page + metadata), reading `reason` and `returnTo`
  from the query; `PUBLIC_PATHS` / `AUTH_PATHS` change and proxy tests.
- UI states: initial (reason text + Log in with Email), form revealed, submitting (loading,
  single submit), field errors, toast errors, `429` countdown; 360 px layout; focus management.
- Success destination: `internalReturnPath(returnTo)` → locale segment replaced → `router.replace`;
  else `/<locale>/dashboard`; vectors for external, protocol-relative, malformed, `\`, encoded
  dot segments.
- How the sign-in form is reused without changing Login's Dashboard-only behaviour.
- `en` + `uk` keys for title, both reason texts, button; reuse of existing sign-in keys.
- Language toggle preserves `reason` and `returnTo`.
- Mockup panels used and the corrections (no Go to Dashboard, no info box, Log in with Email
  label, Google later).

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given Session Expired, then it offers only **Log in with Email**, which reveals
  the email + password form on the same page, and no link into protected pages. _(SES-04, C1)_
- AC-3 changed to: Given re-authentication on Session Expired succeeds, then the return
  destination opens if it is an internal app path, with its locale replaced by the current
  locale; otherwise Dashboard. Login itself always opens Dashboard. _(SES-AC-10, LOGIN-02, UF-03,
  C2, D-01-26)_
- Notes: add "`/session-expired` joins `PUBLIC_PATHS` and `AUTH_PATHS` (C4); missing or unknown
  `reason` shows the inactivity text (C3); no 'Secure return flow' box."
