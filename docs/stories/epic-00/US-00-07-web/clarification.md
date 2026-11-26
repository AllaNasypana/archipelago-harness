---
artifact_type: clarification
story: US-00-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T11:55:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
---

# US-00-07-web — Clarification

## Questions

### Q1 [bff / states] — Brief shell paint before an ended-session redirect on a first load

- **Status:** answered
- **Question:** With the session read inside `<Suspense>`, `redirect()` on a first document load
  becomes a streamed meta-tag redirect, not an HTTP 307: the shell and the page's static frame
  paint briefly, then Session Expired follows. No account data is rendered. Acceptable under
  FR-003, UI-03 and AC-2?
- **Why it matters:** decides whether AC-2 means "the server decides and no protected data reaches
  the browser" or literally an HTTP redirect (only `instant = false` gives that — the opposite of
  D-01-37). Reverses US-00-04-web AC-6 (§6 L5–8).
- **Recommended:** accept; reword AC-2 to "the server render redirects to Session Expired with
  reason and return path, and no account or page data is in the response".
- **Answer:** "Accept (Recommended)"
- **Decision:** A brief paint of the shell and the page's static frame before the streamed redirect
  to Session Expired is acceptable; AC-2 is read as "the server decides; no account or page data
  reaches the browser". US-00-04-web AC-6 is superseded for first loads.

### Q2 [acceptance] — How AC-1 is proven

- **Status:** answered
- **Question:** Page specs show where the read sits, not that a navigation paints first. Which test
  level proves AC-1?
- **Why it matters:** fixes the test level in PLANNING and whether a dependency is added.
- **Recommended:** structural unit tests (no `instant` export under `(protected)`/`(onboarding)`
  pages; frame returned without awaiting the verdict; verdict component inside `<Suspense>`) plus
  a recorded dev check with the Navigation Inspector. No Playwright now (ADR-001 Decision 3).
- **Answer:** "Unit + dev check (Recommended)"
- **Decision:** AC-1 is covered by structural unit tests plus a Navigation Inspector dev check
  recorded in implementation.md; no Playwright or other new dependency.

### Q3 [bff] — React `cache` vs `'use cache: private'`

- **Status:** answered
- **Question:** Keep React `cache` for the session read (§11), not `'use cache: private'` from the
  Cache Components auth guide?
- **Why it matters:** `getAccount` may renew credentials (a `bff.session` write) during render; a
  private cache could show the account after the session ended (AC-2, SES-AC-08).
- **Recommended:** keep React `cache`.
- **Answer:** "Keep React cache (Recommended)"
- **Decision:** The session read stays in React `cache` (one call per request render); no
  `'use cache'` / `'use cache: private'` on account or session reads.

### Q4 [scope] — `(onboarding)/layout.tsx` `instant = false`

- **Status:** answered
- **Question:** Drop it? Its only stated reason goes away; it reads no cookie.
- **Why it matters:** an unexplained `false` would survive into EPIC-06 onboarding steps.
- **Recommended:** remove it and update its spec; the `(protected)` layout's `false` stays a
  SPECIFICATION decision (R1).
- **Answer:** "Remove it (Recommended)"
- **Decision:** `(onboarding)/layout.tsx` drops `instant = false`; its spec is updated.

### Q5 [states / design / copy / a11y] — What is outside the boundary, and the fallback

- **Status:** answered
- **Question:** What sits outside the boundary on each page, and what is the fallback?
- **Why it matters:** sets UI states, en/uk keys and a11y of the swap.
- **Recommended:** outside: h1 + subtitle (Dashboard, Account), all of Welcome's static content;
  inside: one server session gate per page (Dashboard: Unverified banner gate; Account: email
  card; Welcome: nothing visible). Fallback: the `.card` skeleton for Account's email card,
  nothing for Dashboard and Welcome; no new visible text. Keep h1 `tabIndex={-1}` and
  `ACCOUNT_EMAIL_HEADING_ID` stable; a screen-reader status, if any, gets en/uk keys.
- **Answer:** "As proposed (Recommended)"
- **Decision:** Static frame outside the boundary; one session gate per page inside it renders
  the account-dependent part; fallback is the `.card` skeleton on Account only; no new visible
  text; focus targets unchanged.

### Q6 [scope] — The new §6 rule for later pages

- **Status:** answered
- **Question:** What does the new rule say for later (Projects) pages whose data reads can return
  `session_*`?
- **Why it matters:** those pages follow this rule; a read outside the gate could render before
  the verdict or redirect twice.
- **Recommended:** every NestJS read of a protected page runs inside `<Suspense>` and maps
  `session_*` through `requireAccount`'s redirect (or `/api/session/clear`); no page awaits the
  session before its frame; no page under `(protected)`/`(onboarding)` exports `instant = false`;
  §11 L24–27 reworded to match (R7).
- **Answer:** "Yes, as proposed (Recommended)"
- **Decision:** The rule is recorded as D-02-05 and written into web-patterns §6 and §11 by this
  story.

## Decisions

- C1 (Q1): First-load ended session: brief shell/frame paint, then streamed redirect to Session
  Expired, is acceptable; AC-2 tests "no account or page data in the response".
- C2 (Q2): AC-1 = structural unit tests + recorded Navigation Inspector dev check; no Playwright.
- C3 (Q3): Session read stays in React `cache`; no `'use cache'` variants.
- C4 (Q4): `(onboarding)/layout.tsx` drops `instant = false`.
- C5 (Q5): Static frame outside the boundary; one session gate per page; `.card` skeleton fallback
  on Account only; no new visible text; h1 `tabIndex={-1}` and `ACCOUNT_EMAIL_HEADING_ID` kept.
- D-02-05 (Q1, Q3, Q6): Suspense rule for every protected page — recorded in the epic's
  decisions.md.

## Assumptions

- None.

## Out of scope

- Playwright / any new dependency (C2).
- `proxy.ts` and `/api/session/clear` (unchanged; R2).
- Caching the account or session read (C3).

## Needs an ADR

- None.

## Spec checklist

- Pages: Dashboard, Account, Welcome — what renders outside the boundary, the session gate inside,
  the fallback per page (C5); no `instant` export on any page.
- Layouts: `(onboarding)` drops `instant = false` (C4); `(protected)` keeps or drops its `false`
  for the sidebar cookie — decide with reason (R1, AC-4).
- Redirects: ended session → Session Expired with `reason` + `returnTo` (D-01-25) from inside the
  boundary; no cookie → Login (proxy, unchanged).
- Data exposure: no `Account` field in the response for an ended session (AC-2).
- a11y: focus targets unchanged; any screen-reader status has en/uk keys.
- Pattern texts: rewrite web-patterns §6 (incl. `(onboarding)`) and §11 L24–27 per D-02-05.
- Tests: which existing assertions (AC-6 of US-00-04-web, `instant === false`) are replaced and
  why; the Navigation Inspector dev check as a recorded step.

## Story changes

- AC-2 changed to: Given a request with the session cookie but an ended session, when a protected
  page is opened, then the server render redirects to Session Expired with the reason and the
  return path (D-01-25), and no account or page data reaches the browser; a brief paint of the
  shell and the page's static frame on a first load is allowed (C1, D-02-05).
- Notes: also rewrites web-patterns §11 L24–27; `(onboarding)/layout.tsx` drops
  `instant = false`; AC-1 is proven by unit tests plus a recorded Navigation Inspector check.
- `epic_refs` add D-02-05.
