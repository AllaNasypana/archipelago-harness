---
id: US-00-37-web
epic: EPIC-00
layer: web
title: Fail Restore Goal and Log out in place when offline
risk: normal
depends_on: US-00-38-ops
brd_refs: [NFR-003, FR-004, FR-049]
epic_refs: [D-06-26, EPIC_REVIEW F1, D-06-39, D-06-40]
version: 4
---

# US-00-37-web — Fail Restore Goal and Log out in place when offline

**As** a user who restores a Goal or logs out without a connection **I want** the attempt to fail
on the page I am on **so that** I see it did not happen and can repeat it myself, as every other
save and action already does.

- **AC-1** Given the browser has no connection, when I press Restore Goal or Restore Project on a
  row of the Contributions list, then the attempt ends at once on the page as it is: no page load,
  the failure toast it already shows for an unexpected failure, and the Restore button can be
  pressed again. _(D-06-26; US-00-36-web AC-4; FR-049)_
- **AC-2** Given the browser has no connection, when I choose Log out in the header profile menu,
  then the attempt ends at once on the page as it is: no page load and no navigation, the failure
  toast it already shows, the session is kept, and Log out can be chosen again. _(D-06-26;
  US-00-36-web AC-4; FR-004; FR-049)_
- **AC-3** Given either failed attempt, when the connection returns, then no restore or sign-out
  request is sent (no request other than a `GET`) and no full page load or navigation happens
  until I act again: the Goal stays archived and the session stays signed in. The re-read on
  `online` (D-05-18: `GET` requests and a soft refresh) stays. _(D-06-26; NFR-003 cont.;
  ADR-016 §6; D-05-18)_
- **AC-4** Given a connection, then Restore Goal, Restore Project and Log out behave as today:
  a restore re-reads the list and the page, and Log out revokes the session, other tabs lose
  access and Login shows "You have been signed out". _(FR-004; BR-011; D-03-42)_

UI: no new state, no mockup; the existing failure toasts of both actions. Strings: none (no
offline-specific text: D-06-26).

Notes:

- **Source:** EPIC-06 epic review v1, finding F1. The recorded pass of US-06-16-ops marked runbook
  row OF-2 `not met` in Chrome and Firefox: offline, Restore Goal from a Contribution row and Log
  out each load the browser's "No internet" page instead of failing in place; after Online the
  Goal is still archived and the session is alive, so nothing is written later (the AC-3 part
  holds today and is kept). Archive Project in the same row was `met`.
- **A fix of an accepted story** (US-00-36-web AC-4, which names Restore and Log out): its commit
  carries the trailers `Story: US-00-36-web` and `Defect: escaped` (AGENTS.md §8). No
  `Missed-by`: the review names no stage.
- **Cause not traced.** Checked in the code: both hooks are `useMutation` hooks
  (`features/contributions/hooks/use-restore-contribution-state.ts`,
  `features/auth/hooks/use-log-out.ts`, menu in `features/auth/components/shell-profile-menu`);
  both request mappers return a network failure as a value; the restore hook already shows its
  toast without a re-read when `navigator.onLine` is false, and Log out navigates only on
  `signed-out`. The unit tests of US-00-36-web pass, yet the browser loads a page, so the path is
  one those tests do not reach. SPECIFICATION finds it (the pass ran under `next dev`; reproduce
  under `next start` too) and the tests reproduce it: each fails on today's code. No fix is
  prescribed here.
- **Shared listener (D-06-40):** if the cause is the shared page re-read
  (`use-page-reread.ts`), this story may change it, only as far as AC-1…AC-3 need; its behaviour
  with a connection stays.
- **Size exception:** two feature folders (`contributions`, `auth`), one defect of one rule
  (D-06-26) in one runbook row (OF-2); the cause may be shared. SPECIFICATION may propose a split
  if the two causes differ.
- **`risk: normal`:** set by the owner at `HUMAN_BACKLOG_APPROVAL` of backlog v12 (2026-12-21,
  "ризик US-00-37-web normal"), though Log out ends a session (FR-004).
- **`depends_on: US-00-38-ops`** (D-06-39): the browser check tool comes first, so this story
  starts after it. US-00-36-web, the story it fixes, is `DONE`.
- **Browser checks (ADR-021 Decision 2, 3):** this story changes no page or dialog, so Decision 2
  does not require a row; but the defect is seen only in a browser, and Playwright can take a
  browser context offline, so SPECIFICATION may state AC-1…3 as browser checks (Chromium,
  Firefox, WebKit) that fail on today's code. A browser check replaces the manual row of the same
  AC (Decision 3).
- **Deferred manual check:** what the browser checks do not show — OF-2 again, offline Restore
  Goal and Log out, then Online, in Chrome and Firefox, under `next start` and `next dev`;
  Network panel per action. It is run by US-06-27-ops. If the browser checks cover all of it and
  US-06-28-web defers no row, the owner may drop US-06-27-ops (backlog → Open questions).
- Foundation story (the offline rule of every `useMutation` hook, no epic owns it), tracked in
  the EPIC-06 backlog.
