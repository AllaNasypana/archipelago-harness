---
id: US-06-27-ops
epic: EPIC-06
layer: ops
track: manual
title: Re-run the offline row OF-2 of the Weekly Focus pass
risk: normal
depends_on: US-00-37-web
brd_refs: [NFR-003, FR-004, FR-049]
epic_refs: [D-06-26, EPIC_REVIEW F1]
version: 2
---

# US-06-27-ops — Re-run the offline row OF-2 of the Weekly Focus pass

**As** the owner **I want** runbook row OF-2 re-run in real browsers after US-00-37-web **so that**
the offline Restore Goal and Log out defect is closed where `jsdom` cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then OF-2 states the server mode it
  runs under (`next start`, and `next dev` as the earlier pass), and every deferred check of
  US-00-37-web, and of US-06-28-web if it has any, is one of its rows. _(D-06-26;
  `infra/AGENTS.md` → Manual verification)_
- **AC-2** Given OF-2, then the owner runs it in Chrome and Firefox (Safari `n/a` as for the
  other offline rows): Archive Project, Restore Goal from a Contribution row and Log out offline,
  then Online; each fails at once with no page load, can be run again, and no write request
  appears after Online. _(D-06-26; NFR-003 cont.; FR-004; FR-049)_
- **AC-3** Given the results, then `implementation.md` records them by exception, in words, under
  a "Re-run (US-06-27-ops)" heading, and names the rows that keep the results US-06-16-ops
  recorded (every row but OF-2). _(`infra/AGENTS.md` → Recorded pass: "A later pass of a shared
  checklist re-runs every row a fix changed")_
- **AC-4** Given a defect found, then it is recorded as `not met` with its layer and becomes a
  story by a backlog amend, not fixed here. _(`infra/AGENTS.md` → Manual verification)_

Notes: ops area: the keyboard runbook and a recorded pass, as US-05-10-ops and US-05-12-ops
(EPIC-05 precedent): the epic's verification pass US-06-16-ops is `DONE`, so the deferred check
of US-00-37-web needs a pass of its own. Last story of the epic, after US-00-37-web and
US-06-28-web (backlog v13: it starts only after US-06-28-web is `DONE`); it changes no app code.
Data: the runbook's G-Archived row (P-9) and a signed-in session (runbook §3).
