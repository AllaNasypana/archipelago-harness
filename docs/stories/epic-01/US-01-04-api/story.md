---
id: US-01-04-api
epic: EPIC-01
layer: api
title: Session refresh and lifetime
risk: high
depends_on: null
brd_refs: [FR-003, BR-003]
epic_refs: [SES-AC-01, SES-AC-02, SES-AC-03, SES-AC-08]
version: 1
---

# US-01-04-api — Session refresh and lifetime

**As** a signed-in user **I want** my session renewed while I use it and ended when its limits are
reached **so that** I stay signed in safely.

- **AC-1** Given a valid refresh credential, when it is used, then a new access and refresh
  credential are issued and the used refresh credential is refused afterwards. _(SES-05,
  SES-AC-03)_
- **AC-2** Given a session 30 days after its creation, then refresh and protected operations are
  refused; rotation never moves this deadline. _(SES-AC-01, SES-AC-03)_
- **AC-3** Given 7 days without qualifying activity, then refresh and protected operations are
  refused. _(SES-AC-02)_
- **AC-4** Given a refused refresh, then the outcome tells the caller whether the session expired
  or was replaced by another sign-in. _(SES-AC-08, UI-03)_

Notes: module `identity`. Qualifying activity, idle-clock updates and clock tolerance (epic §9.2)
are settled in this story's CLARIFICATION (D-01-03).
