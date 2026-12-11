---
id: US-04-03-api
epic: EPIC-04
layer: api
title: Tell whether a Goal can take a Contribution on a date
risk: normal
depends_on: null
brd_refs: [BR-009, BR-010, BR-011, BR-014, NFR-002]
epic_refs:
  [
    CON-AC-13,
    CON-AC-14,
    CON-AC-15,
    CON-AC-16,
    CON-AC-26,
    epic §3,
    epic §11,
    D-03-05,
    D-04-08,
    Q-04-1,
    Q-04-2,
  ]
version: 2
---

# US-04-03-api — Tell whether a Goal can take a Contribution on a date

**As** the Contributions module **I want** one `goals` contract that answers whether a Goal can
take a new or changed Contribution on a date **so that** the eligibility rules live where the
Goal's history is.

- **AC-1** Given a Goal of the caller's Workspace, when the contract is asked for a new
  Contribution, then it refuses a currently Completed Goal, an archived Goal and a Goal whose
  Project is archived, each with its own reason; the Project reason wins when both are archived
  (Restore Project first, BR-011). Precedence and codes: D-04-20. _(BR-014, CON-AC-15, CON-AC-16)_
- **AC-2** Given a date whose day ends after the Goal's `created_at`, then the date is accepted
  only if the Goal was Active and not archived during at least part of
  `[max(day start, created_at), day end)` (half-open, in the date's week timezone), from its
  lifecycle history, else `goal_not_active_on_date`; only the Goal's own history is read, never a
  Project archive period. _(BR-014 D23, CON-AC-14, Q-04-1)_
- **AC-3** Given a date whose day ends at or before the Goal's `created_at`, then the historical
  check is waived and only the current checks of AC-1 apply. _(BR-014, CON-AC-13)_
- **AC-4** Given an existing Contribution being edited or deleted, then a Completed, non-archived
  Goal is accepted; an archived Goal or Project is refused; for an edit the date is revalidated as
  in AC-2 and AC-3. _(BR-014 D24, CON-AC-26, Q-04-2)_
- **AC-5** Given the check runs inside the caller's transaction, then the Goal and its Project are
  locked for sharing so an archive or complete running at the same moment waits or is seen; a
  Goal of another Workspace is `403 forbidden`, an unknown one `404 goal_not_found`.
  _(NFR-003, ADR-011, D-02-02 §13.7)_

Notes: module `goals` (contract) over the delivered lifecycle history (US-03-07-api,
US-03-08-api) and `projects` `lockOfChild`; day boundaries come from the `weeks` contract (ADR-014;
`goals` depends on `weeks`). No HTTP endpoint. Reason codes: D-04-20. Adds one `weeks` contract operation, the
boundaries of a local date as instants (clarification C1; module map `weeks` line at acceptance).
Returns `{ goalId, projectId }`. The archive race of D-02-02 (EPIC-02 §13.7) is settled
here (AC-5); Create, Edit and Delete only call the contract.
