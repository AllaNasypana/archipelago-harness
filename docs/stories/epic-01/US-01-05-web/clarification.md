---
artifact_type: clarification
story: US-01-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-18T11:36:18Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2f4ec3030619 }
---

# US-01-05-web — Clarification

## Hypothesis

A **Log out** button in the existing profile disclosure panel posts to a same-origin BFF route
that ends the BFF session (row + cookie) and revokes the NestJS session via
`POST /api/v1/auth/sign-out`, failing closed when NestJS is unreachable; the tab then opens Login
with "You have been signed out" and tells the other tabs of the browser to leave the app too.

## Questions

### Q1 [bff] — Order of logout steps and the refresh race

- **Status:** answered
- **Question:** Should the BFF logout take the same session row lock as renewal, read the refresh
  token and delete the row under it, and only then (after commit) call NestJS sign-out with that
  token?
- **Why it matters:** US-01-05-api review F1: if a refresh wins a race with sign-out, the rotated
  NestJS session stays live. Renewal runs under `withLockedSession` (`SELECT … FOR UPDATE`,
  web-patterns §11), so holding that lock closes the race; it also fixes the fail-closed order
  for AC-3.
- **Recommended:** Lock, delete, then call — closes F1 with the existing lock, ends the local
  session first, keeps the NestJS call outside the DB transaction.
- **Answer:** "Lock, delete, then call (Recommended)"
- **Decision:** C1 — Logout locks the `bff.session` row (same lock as renewal), reads its refresh
  token and deletes the row in that transaction, clears the cookie, then calls NestJS sign-out
  with that token after commit. An in-flight renewal finishes first, so the rotated token is the
  one revoked; a later renewal finds no row.

### Q2 [navigation] — How Login learns to show "You have been signed out"

- **Status:** answered
- **Question:** How does Login know to show the signed-out notice, given Login never reads
  `searchParams` today (web-patterns §11, D-01-26)?
- **Why it matters:** Decides the redirect target, whether a reload or a shared link shows the
  notice again, and whether a web pattern changes.
- **Recommended:** Query flag `/<locale>/login?signed-out=1`, parsed with a Zod schema
  (`.catch`); simplest, no cookie plumbing; a reload showing it again is harmless.
- **Answer:** "Query flag on Login (Recommended)"
- **Decision:** C2 — Logout navigates to `/<locale>/login?signed-out=1`. Login parses only that
  flag (Zod, invalid → no notice) and shows the green success notice above the form
  (sign-in-states.png "Signed out confirmation"). Login still never reads `returnTo` and still
  opens Dashboard after sign-in (D-01-26 unchanged). The §11 line "Login … never reads
  `searchParams`" is narrowed to `returnTo` — a pattern update to promote at acceptance.

### Q3 [bff] — Cross-tab propagation and what other tabs show

- **Status:** answered
- **Question:** How do other tabs learn about the logout, and where do they go?
- **Why it matters:** SES-AC-06 / UF-04 step 3; mechanism, target page and the fallback when the
  notice does not arrive.
- **Recommended:** BroadcastChannel → each protected tab goes to its own Login with the notice;
  server refusal is the fallback.
- **Answer:** "BroadcastChannel → Login (Recommended)"
- **Decision:** C3 — After logout the tab posts a `signed-out` message on one BroadcastChannel.
  Every protected page listens and does `location.replace('/<its locale>/login?signed-out=1')`.
  Auth-page tabs do not listen. If the message never arrives, the cookie is already gone, so that
  tab's next protected request or navigation gets `session_missing` → `/<locale>/login` (no
  notice) — server access is refused regardless (§7.7, SES-AC-06). No `storage`-event fallback.

### Q4 [states] — Pending and failure states of Log out

- **Status:** answered
- **Question:** What does the user see while logout runs, and if the BFF itself fails (e.g. its
  database is down)?
- **Why it matters:** UI states (loading, error) and fail-closed behavior beyond AC-3.
- **Recommended:** Cookie always cleared by the route; any BFF response → signed out; toast only
  when no response arrives.
- **Answer:** "Clear cookie always; toast only on no response (Recommended)"
- **Decision:** C4 — While pending, Log out is disabled with `aria-busy` (no spinner text). The
  route clears the cookie even when the row lock/delete throws (then answers `500 unexpected`
  without calling NestJS), so any BFF response (`204` or `5xx`) means this browser is signed out:
  broadcast (C3) and go to Login with the notice (C2). Only a fetch with no response shows the
  `errors.unexpected` error toast (web-patterns §7) and re-enables Log out.

### Q5 [copy] — `en` / `uk` wording

- **Status:** answered
- **Question:** Wording of the menu item and the notice in `en` and `uk`.
- **Why it matters:** Strings are required in both locales from the start.
- **Recommended:** en from the epic and mockups; uk «Вийти» (mirrors «Увійти») and «Ви вийшли з
  системи.».
- **Answer:** "Вийти / Ви вийшли з системи. (Recommended)"
- **Decision:** C5 — Menu item: en "Log out", uk «Вийти». Notice: en "You have been signed out.",
  uk «Ви вийшли з системи.». Failure toast reuses the existing `errors.unexpected`.

### Q6 [design] — Menu content and look

- **Status:** answered-from-repo
- **Question:** What does the profile panel contain?
- **Why it matters:** AC-1 and the mockup show items that are not in scope.
- **Recommended:** —
- **Answer:** D-01-07: Log out only; other items come with their EPIC-09 pages. Mockup
  `alignment-dashboard-profile-menu.png`: the existing name + "Personal Workspace" header, a
  divider, then **Log out** with a log-out icon in the destructive (red) color. The panel stays the
  existing disclosure (US-00-04-web `useProfileMenu`: Escape and outside click close it).
- **Decision:** Panel = existing header + divider + one Log out button; Account Settings,
  Security, Email, Preferences are not rendered.

### Q7 [bff] — BFF route and NestJS contract

- **Status:** answered-from-repo
- **Question:** Which route and contract does the logout use?
- **Why it matters:** The web story must not invent an api contract.
- **Recommended:** —
- **Answer:** US-01-05-api spec: `POST /api/v1/auth/sign-out`, body `{ refreshToken }`, no bearer,
  always `204` for a well-formed body, `400 validation_failed` otherwise, never `401`. Web
  patterns §11: a state-changing BFF route under `app/api`, wrapped in `withSameOrigin`; §7: one
  `lib/api` adapter with the 5 s timeout (D-01-25). Sign-in lives at `app/api/auth/sign-in`.
- **Decision:** BFF route `POST /api/auth/sign-out` (`withSameOrigin`), adapter
  `lib/api/sign-out.ts`; any NestJS outcome (204, 400, 5xx, timeout, network) leaves the user
  signed out.

## Decisions

- C1 (Q1): lock row → read refresh token → delete row → clear cookie → after commit, NestJS
  sign-out with that token (closes US-01-05-api review F1; fail closed for AC-3).
- C2 (Q2): signed-out notice via `/<locale>/login?signed-out=1`, Zod-parsed; `returnTo` still
  ignored on Login.
- C3 (Q3): BroadcastChannel `signed-out` → protected tabs `location.replace` to their own
  `/<locale>/login?signed-out=1`; lost message → next request refused (`session_missing`).
- C4 (Q4): pending = disabled + `aria-busy`; route clears the cookie even if the DB step throws;
  any BFF response → signed out; no response → `errors.unexpected` toast, button re-enabled.
- C5 (Q5): en "Log out" / "You have been signed out."; uk «Вийти» / «Ви вийшли з системи.».
- C6 (Q6, repo): panel = existing header + divider + one destructive Log out button with icon
  (D-01-07, mockup).
- C7 (Q7, repo): BFF `POST /api/auth/sign-out` with `withSameOrigin`; adapter
  `lib/api/sign-out.ts` (5 s timeout); every NestJS outcome leaves the user signed out.

## Assumptions

- A1: No epic-level decision is needed; C1–C4 are web-internal. The narrowed web-patterns §11
  Login rule (C2) and the logout lock order (C1) are promoted at this story's acceptance.

## Out of scope

- Profile menu items other than Log out (D-01-07, EPIC-09).
- Signing out of Google (GOOG-06).
- "Log out everywhere" / revoking other devices (ADR-010 `sessionGeneration`).

## Needs an ADR

- None so far.

## Spec checklist

- Profile panel: divider + Log out button (icon, destructive color), disabled + `aria-busy` while
  pending; keyboard reachable inside the existing disclosure; 360 px.
- BFF route `POST /api/auth/sign-out`: `withSameOrigin`; session store function that locks the
  row, reads the refresh token, deletes the row, clears the cookie (also when the DB step
  throws); NestJS call after commit; responses `204` / `500 { code: 'unexpected' }`; no cookie →
  `204` without calling NestJS.
- `lib/api/sign-out.ts` adapter: body `{ refreshToken }`, 5 s timeout, never throws, never logs
  tokens; 204/400/5xx/timeout/network all treated as done.
- Client: mutation hook → on any response broadcast `signed-out` and `location.replace` to
  `/<locale>/login?signed-out=1`; on no response `errors.unexpected` toast.
- Cross-tab listener mounted in the protected layout; auth pages do not listen.
- Login: Zod schema for `signed-out`, green success notice above the form (sign-in-states.png);
  `returnTo` still ignored.
- en/uk keys (C5).
- Tests: route handler (int, DB lock/delete, cookie, NestJS down), session-store lock order vs
  renewal, adapter, hook, menu component, Login notice, listener.
- Promote candidates: web-patterns §11 Login `searchParams` rule (C2); logout lock order (C1).

## Story changes

Applied after the human's "yes" (story.md v2):

- AC-2 → Given a signed-in user, when Log out is selected, then the BFF locks the session row,
  deletes it and clears the cookie, then asks NestJS to revoke the credentials with the refresh
  token it held, and the tab opens `/<locale>/login?signed-out=1` showing "You have been signed
  out". A refresh in flight finishes first, so its rotated token is the one revoked.
  _(SES-AC-05, SES-AC-07, SES-03, UI-04; C1, C2)_
- AC-3 → Given NestJS cannot be reached or fails during logout, or the BFF's own row delete fails,
  then the cookie is still cleared and the user is still signed out; only when the BFF gives no
  response does the tab show an error toast and keep Log out available. _(UF-04, fail closed; C4)_
- AC-4 → Given other tabs of the same browser show protected pages, then they receive a
  BroadcastChannel notice and open their own Login with the signed-out notice; if the notice does
  not arrive, their next protected request is still refused. _(SES-AC-06, §7.7; C3)_
- Notes: add strings (C5) and "closes US-01-05-api review F1 (C1)".
