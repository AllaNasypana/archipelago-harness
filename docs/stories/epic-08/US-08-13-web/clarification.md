---
artifact_type: clarification
story: US-08-13-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T14:12:38Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
---

# US-08-13-web — Clarification

## Questions

### Q1 [scope] — Where a confirmed AC-1 is repaired

- **Status:** answered
- **Question:** If AC-1 is confirmed, where is it repaired: (a) sign-in and registration open the
  next page as a new document, or (b) the two Dashboard stores are cleared when the account
  changes, as D-07-11 says?
- **Why it matters:** By the code, more than the two stores outlives a change of account without a
  page load: TanStack Query keeps the lists of Projects, Goals, Contributions and past weeks for 5
  minutes under keys without the account, so the next user could briefly see the previous user's
  rows (not reproduced). (b) leaves that open; (a) ends it but is wider than the story's Notes and
  changes `useSignInForm`, `useRegisterForm` and five specs that expect `router.replace`.
- **Recommended:** (a). Web-patterns §13 already asks for a full document load when a session
  ends, and no reset code is needed in the stores. AC-1 is then worded by its result.
- **Answer:** "(a) New document (Recommended)"
- **Decision:** After a successful sign-in or registration through the form, the next page is
  opened as a new document, not by `router.replace`; the destinations stay (FR-001, FR-034). No
  reset code is added to the two Dashboard stores.

### Q2 [acceptance] — The same user signs in again with an unseen save

- **Status:** answered
- **Question:** The same user signs in again in the same tab after the session expired, with a save
  not yet seen on the Dashboard. Does the first open show Updated?
- **Why it matters:** AC-1 speaks of another user only. Read literally, FR-039 keeps the line; both
  repairs of Q1 drop it, unless the stores compare the accounts.
- **Recommended:** No line: a new sign-in counts as a first open. The values are right either way.
- **Answer:** "No line (Recommended)"
- **Decision:** A sign-in through the form counts as a first open for the same user too: no Updated
  line, the values are the current ones. Nothing ties a pending save to an account.

### Q3 [acceptance] — The order AC-1 is meant for

- **Status:** answered
- **Question:** Is AC-1 meant for the order "A sees the Dashboard, saves, does not return; B signs
  in"?
- **Why it matters:** In the order the story words ("saved and saw the Dashboard") the save is used
  up and no false line can appear, so its test would guard nothing.
- **Recommended:** Yes; the specification states this order, and also B saving before B's first
  open.
- **Answer:** "Yes, that order (Recommended)"
- **Decision:** AC-1 is worded and tested in the order: A sees the Dashboard, saves, does not return
  to it; B signs in or registers in the same tab with no page load in between. It also covers a
  save B makes before B's own first open.

## Decisions

- D-08-21 (Q1, Q2): after a successful sign-in or registration through the form the next page is
  opened as a new document; a sign-in is a first open for whoever signs in, the same user included
  — recorded in the epic's decisions.md.
- C1 (Q1): no reset code is added to `dashboard-read-store.ts` or `dashboard-save-store.ts`.
- C2 (Q3): AC-1 is tested in the order "A sees the Dashboard, saves, does not return; B comes in
  through the form reached by a client navigation"; the check asserts that no new document was
  loaded between A's save and B's submit.

## Assumptions

- A1 (Q1, confirmed by the owner at close: "yes, I confirm, including A1"): the story's Note stands — if the AC-1 test, written in the order of C2, is green before
  any change, it stays and no code changes for AC-1. The kept lists of the previous user (TanStack
  Query, router cache) get no acceptance criterion of their own; the new document ends them as a
  side effect of the repair.
- A2 (Q1): Google sign-in, Log out and the session ends that already load a new document are not
  changed.

## Out of scope

- A change of what counts as a difference (D75), of the line's look or texts, of the api.
- Account-aware keys or an explicit clearing of the TanStack Query cache.
- A second copy of the AC-3 tests (R5): AC-3 is traced to the delivered ones.
- The pass in real Safari (US-08-01-ops).

## Needs an ADR

- None.

## Spec checklist

- AC-1: which paths end a session and bring the next user in without a new document (context →
  AC-1), the exact order of the check (C2), and how the form opens the next page as a new document:
  which call, the destinations unchanged (FR-001 Welcome, FR-034 Dashboard, the return path),
  locale kept, the pending state of the form until the document loads; the five specs that expect
  `router.replace`.
- AC-1 also for the same user signing in again (Q2) and for a save made before the first open.
- AC-2: when a new entry takes the count of saves (at the press, not at the commit) without breaking
  the store spec "is none after a save before a new entry is opened"; every way in that creates a
  new entry (`Link`, `router.push` after Discard); which user path the browser check takes.
- AC-2: say whether the first switch to the other period is included (old values, no line due).
- UI states stay as delivered (R2–R4); no new string, style or keyboard stop (R6).
- AC-3: trace to the delivered tests (R5).
- Commit trailers `Story: US-07-08-web`, `Defect: escaped` (R9); what is promoted to
  web-patterns §13 at acceptance (a sign-in loads a new document).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given user A saw the Dashboard, then saved a Contribution, a plan or progress and
  did not return to the Dashboard, when another user signs in or registers through the form in the
  same tab, then that user's first open of the Dashboard shows no Updated notice, also when that
  user saved before it; the same holds for the same user signing in again after the session ended.
  _(D-07-11 item 2; D-08-21; FR-039; D56)_
- First Note changed to: Feature `analytics` and its two stores for AC-2; for AC-1 the sign-in and
  registration forms of `auth` open the next page as a new document (D-08-21), with no reset code
  in the stores. The finding of AC-1 was read from the code, not reproduced (D-07-11): if a test in
  the order of AC-1 shows that it cannot happen, the test stays and no code changes.
- `epic_refs`: D-08-21 added.
