---
id: US-00-36-web
epic: EPIC-00
layer: web
title: Fail a save at once when the browser is offline
risk: normal
depends_on: null
brd_refs: [NFR-003, FR-049, FR-050]
epic_refs: [D-06-26]
version: 2
---

# US-00-36-web — Fail a save at once when the browser is offline

**As** a user who submits a form without a connection **I want** the attempt to fail at once and
keep what I entered **so that** I know nothing was saved and decide myself when to repeat it.

- **AC-1** Given the browser has no connection, when I submit a create or edit form or dialog
  (e.g. Save Changes of a Weekly Focus plan, Create Project, Add Contribution), then the attempt
  ends at once: the submit leaves its pending state, the form shows the failure toast it already
  shows for a failed save, and Submit and Cancel are usable again. _(D-06-26; ADR-016 §6;
  FR-049)_
- **AC-2** Given that failure, then the form or dialog stays open with the entered values, and
  leaving it or closing it behaves as for any changed form: Cancel without a question, any other
  way asks Stay on Page / Discard Changes. _(D-06-26; ADR-016 §6; FR-050)_
- **AC-3** Given that failed attempt, when the connection returns, then no write request is sent
  until I submit again; reads keep their defaults (D-03-42, D-05-18, D-05-24). _(D-06-26; NFR-003
  cont., D30; ADR-016 §6)_
- **AC-4** Given the browser has no connection, when I run any other action that changes data
  (Archive, Restore, Complete, Reopen, Delete, Log out, Resend verification), then it fails at
  once with the failure message it already has, and no write request is sent when the connection
  returns.
  _(D-06-26; NFR-003 cont.; ADR-016 §6)_
- **AC-5** Given a connection, then every save and action behaves as today, and reads keep their
  defaults: no automatic retry, no refetch on window focus. _(D-03-42)_

UI: no new state, no mockup; the existing failure toasts and messages of each form and action.
Strings: none (no offline-specific text: D-06-26).

Notes: owner feedback of 2026-12-17 (D-06-26). Today TanStack Query pauses a mutation while the
browser is offline: no toast, Cancel stays disabled, and the request is sent on its own when the
connection returns, which breaks NFR-003 (cont.) and ADR-016 §6. The change belongs to the shared
query client (`apps/web/src/providers/query-provider`, `QUERY_DEFAULTS`), so it reaches every
`useMutation` hook (20 today, in `features/{auth,projects,goals,contributions,focus}/hooks`).
Direction for SPECIFICATION to settle: a mutation default that runs the request regardless of the
connection, so it fails like a network error; each `requests/*.ts` already returns a network
rejection as a failure value (e.g. `focus/requests/put-save-plan.ts`) — SPECIFICATION confirms
every request a hook calls does, and a request that does not is in scope. Out of scope: reads
(D-03-42 is unchanged), an offline indicator, a queue or a draft store. `risk: normal`: the sign-in,
register and reset forms inherit the default, but no session, cookie or BFF token handling
changes (`story_rules.risk.high_when`). The real-browser offline check (DevTools Offline, then
online again, network panel shows no write request) is a deferred manual row for the epic's
verification pass. Foundation story (the app-wide query client no open epic owns), tracked in the
EPIC-06 backlog; no story depends on it.
