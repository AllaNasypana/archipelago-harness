---
artifact_type: clarification
story: US-05-16-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T19:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
---

# US-05-16-web — Clarification

## Questions

### Q1 [states] — Poll interval (D-05-24)

- **Status:** answered
- **Question:** D-05-24 is OPEN: how often is the revision polled while the tab is visible and
  online, and is it read at once when the tab turns visible/online again?
- **Why it matters:** AC-2 says polling resumes "at the interval D-05-24 decides"; the timer, its
  tests (fake timers) and the US-05-20-ops checks depend on the number.
- **Recommended:** 5 s, no poll while `document.hidden` or offline; on return no extra immediate
  poll (the US-05-15-web return re-read already runs), the next tick 5 s later.
- **Answer:** "5 seconds (Recommended)"
- **Decision:** D-05-24 DECIDED: poll every 5 s while visible and online; none while hidden or
  offline; no extra immediate poll on return.

### Q2 [bff] — Ended session met by a poll

- **Status:** answered
- **Question:** When a poll answers `401 session_invalid | session_expired | session_missing`, does
  the tab redirect through `/api/session/clear` (D-03-41) or is it a failed poll that changes
  nothing on the page (AC-3)?
- **Why it matters:** `useSessionClearRedirect` disarms the leave guard and replaces the page, so a
  background poll would drop typed input with no user action (cf. D-04-28 exception, pattern 07).
- **Recommended:** a failed poll: no redirect, no toast, nothing changes; polling continues. The
  next user read or mutation meets the ended session and redirects as today.
- **Answer:** "Failed poll, no redirect (Recommended)"
- **Decision:** D-05-28: a `401` poll is a failed poll — no redirect, no toast, nothing changes,
  polling continues; the BFF route still answers `401 { code }` per D-03-41.

### Q3 [states] — Baseline revision

- **Status:** answered
- **Question:** Is the baseline the first value read after page load and after each return re-read
  (US-05-15-web), adopted without a re-read?
- **Why it matters:** without resetting the baseline, the first poll after a return re-reads a
  second time.
- **Recommended:** yes to both; only a later difference re-reads. Same idea is the candidate for
  the tab's own writes (context R7), settled at SPECIFICATION.
- **Answer:** "Yes, silent baseline (Recommended)"
- **Decision:** C1: the first revision read after page load and after each return re-read is
  adopted as the baseline without a re-read; only a later difference re-reads.

## Decisions

- D-05-24 (Q1): poll every 5 s while visible and online; none while hidden or offline; no extra
  immediate poll on return — recorded in the epic's decisions.md (v16).
- D-05-28 (Q2): a poll answered `401` is a failed poll — no redirect, no toast, nothing changes,
  polling continues — recorded in the epic's decisions.md (v17).
- C1 (Q3): the baseline is the first revision read after load and after each return re-read,
  adopted silently; only a later difference re-reads.

## Assumptions

- None.

## Out of scope

- A revision carried by mutation responses (US-05-13-api Out of scope).
- Checks across windows, browsers and devices: US-05-20-ops.
- Any change to the `QueryClient` defaults (`refetchOnWindowFocus` stays `false`, D-05-18).

## Needs an ADR

- None.

## Spec checklist

- BFF route `GET /api/workspace/revision` (`app/api/workspace/revision/route.ts`) and adapter
  `lib/api/get-workspace-revision.ts`: server-side session only, `getLiveAccessToken`, `no-store`
  both ways, timeout, 200 body shape check (`revision` decimal string), `401 { code }` via
  `bffErrorResponse` with no session change, `500` mapping, no token or session data in the body
  (patterns 07, 11; D-03-41; NFR-002).
- Poll in the existing `PageRereadListener`: 5 s interval while visible and online, none while
  hidden or offline, no immediate poll on return (D-05-24); how the timer starts, stops and
  resumes.
- Baseline (C1): adopted after load and after each return re-read; equality as opaque strings.
- A changed revision runs the same `onTrigger` re-read with the D-05-19 hold; behaviour when a
  re-read is already due or running (`phase !== 'idle'`) and how the baseline moves then.
- The tab's own writes do not cause a second re-read (story Notes, context R7).
- Failed poll (network, `401`, `5xx`, bad body): no redirect, no toast, page unchanged, polling
  continues (D-05-28, D-05-22, FR-049).
- Strings: none; any new one `en` + `uk`.
- Tests: route spec + int spec (pattern 12), listener hook tests with fake timers for interval,
  hidden/offline pause, baseline, change → re-read, failure → nothing.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a visible tab that is online, when the Workspace revision read through a
  BFF `GET` differs from the baseline, then the page re-reads as US-05-15-web does, with the same
  hold; an unchanged revision re-reads nothing. The baseline is the first revision read after the
  page loads and after each return re-read, adopted without a re-read. _(D-05-18 (2); D-05-19)_
- AC-2 changed to: Given the tab is visible and online, then the revision is read every 5 seconds;
  given it is hidden or offline, then it is not read; when it is visible and online again, polling
  resumes 5 seconds later, with no immediate poll. _(D-05-24)_
- AC-3 changed to: Given the BFF revision route, then it reads the api with the server-side
  session only, returns no token or session data, and answers an ended session `401 { code }` the
  way the other BFF `GET` reads do (no session change in a `GET`); and given a poll fails (an ended
  session included), then the page does not redirect, shows no toast, changes nothing, and polling
  continues. _(NFR-002; D-03-41; D-05-28)_
- Notes: "Ask at CLARIFICATION: D-05-24 (…)" replaced by "D-05-24 and D-05-28 decided at
  CLARIFICATION"; `epic_refs` gains D-05-28.
