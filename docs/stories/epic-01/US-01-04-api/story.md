---
id: US-01-04-api
epic: EPIC-01
layer: api
title: Session refresh and lifetime
risk: high
depends_on: null
brd_refs: [FR-003, BR-003]
epic_refs: [SES-AC-01, SES-AC-02, SES-AC-03, SES-AC-08]
version: 2
---

# US-01-04-api — Session refresh and lifetime

**As** a signed-in user **I want** my session renewed while I use it and ended when its limits are
reached **so that** I stay signed in safely.

- **AC-1** Given a valid refresh credential, when it is used, then a new access and refresh
  credential are issued and the used refresh credential is refused afterwards; of two concurrent
  uses of one credential exactly one succeeds and the session stays valid. _(SES-05, SES-AC-03,
  C3)_
- **AC-2** Given a session at or past 30 days after its creation, then refresh and protected
  operations answer `401 session_expired`; rotation never moves this deadline. _(SES-AC-01,
  SES-AC-03, C4)_
- **AC-3** Given 7 days since the last sign-in or refresh, then refresh and protected operations
  answer `401 session_expired`. _(SES-AC-02, C2, C4)_
- **AC-4** Given a refused refresh or protected operation, then `session_expired` means a lifetime
  limit was reached and `session_invalid` means the session was revoked or replaced by another
  sign-in (or the credential is unknown or used); when both hold, `session_invalid`.
  _(SES-AC-08, UI-03, D-01-24)_

Notes: module `identity`. Decisions: D-01-24, `clarification.md` C1–C5.
