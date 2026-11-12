---
id: US-00-02-api
epic: EPIC-00
layer: api
title: Transactional outbox and email delivery
risk: high
depends_on: null
brd_refs: [BR-001, NFR-004]
epic_refs: [REG-03, EV-01, EV-AC-01, '§7.10']
version: 2
---

# US-00-02-api — Transactional outbox and email delivery

**As** the system **I want** side effects queued in the same transaction as the change that
causes them and delivered after commit **so that** no email is sent for a rolled-back change and
none is lost for a committed one.

- **AC-1** Given a use case enqueues an event inside the Unit of Work, when the transaction
  commits, then the event is processed after the commit; when it rolls back, the event does not
  exist and nothing is sent. The event stores its type, IDs and locale only — never a token,
  link, recipient address or email body. _(REG-03, EV-01, AGENTS.md §3.10, D-01-12)_
- **AC-2** Given an event whose delivery fails, then it is retried later and each failure is
  recorded; after the last attempt it is `FAILED` and not retried again. Given an event recorded
  as delivered, then it is not processed again, and no event is claimed by two processors at once
  (delivery is at-least-once). _(§7.10, AGENTS.md §3.10, clarification C4, C5)_
- **AC-3** Given an email to send, then it goes through the email port; locally the SMTP adapter
  delivers it to Mailpit. _(AGENTS.md §2, BRD D8)_
- **AC-4** Given the triggering request had a UI locale, then the event keeps it and the email is
  rendered in that locale (`en`, `uk`); a missing or unsupported locale falls back to `en`.
  _(D-01-04)_
- **AC-5** Given processing or delivery fails, then the log names the event and the failure but
  never the email body, a link, a token or the recipient's email address. _(NFR-004, AGENTS.md §7)_

Notes: `infrastructure/outbox` and `infrastructure/email`; enqueueing takes the explicit
`TransactionContext` (api-patterns §1). Proven with a test event only: the business events and
their templates belong to US-01-03-api, US-01-06-api, US-01-09-api and US-01-14-api. Retry
schedule and limit are decided at PLANNING. First story that needs the ID strategy, date/time
handling and logging format ADRs (api-patterns §4): `BLOCKED` until they are accepted.
Payload per D-01-12; at-least-once delivery (clarification C4); no alerting, requeue or cleanup
in this story (C5).
