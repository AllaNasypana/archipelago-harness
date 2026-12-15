---
id: US-05-08-api
epic: EPIC-05
layer: api
title: Refuse any change of a Progress Event in the database
risk: high
depends_on: US-05-02-api
brd_refs: [BR-017]
epic_refs: [PRG-AC-16, PRG-AC-17, PRG-AC-12, D-05-09, D-05-10, D-05-11]
version: 2
---

# US-05-08-api — Refuse any change of a Progress Event in the database

**As** a user **I want** my recorded Progress Events to be unchangeable even by a faulty query
**so that** my progress history is never rewritten.

- **AC-1** Given a recorded Progress Event, when an `UPDATE` of it runs in `app` — any column,
  even with the same values — then the database refuses it with an error and the row is
  unchanged. _(BR-017; PRG-AC-16; D-05-09)_
- **AC-2** Given a recorded Progress Event, when a `DELETE` of it runs in `app`, then the database
  refuses it with an error and the row remains. _(BR-017; PRG-AC-16; D-05-09)_
- **AC-3** Given the progress write of US-05-02-api, then it still appends one Event per
  successful change; its existing unit, integration and e2e tests pass unchanged. _(PRG-AC-12, 17)_
- **AC-4** Given integration and e2e tests that create Progress Events, when the shared cleanup
  (`cleanIdentity()`, api pattern §3) removes a test's users, then that test's Events are removed
  and nothing it wrote stays in `archipelago_test`, while Events of other Workspaces stay; the
  way around the refusal exists only in test support, never in `apps/api/src`, and does not use
  `TRUNCATE`. _(D-05-09, D-05-10, D-05-11; pattern §3)_
- **AC-5** Given recorded Progress Events, when `TRUNCATE app.goal_progress_events` runs in `app`,
  then the database refuses it with an error and every row remains. _(BR-017; PRG-AC-16;
  D-05-11)_

Notes: module `goals`; one new migration with a hand-written `BEFORE UPDATE OR DELETE` row trigger
and a statement-level `BEFORE TRUNCATE` trigger on `app.goal_progress_events` (Prisma cannot
express them, as the CHECKs of the existing migration), proven at integration level
(`*.int-spec.ts`). Error code and message: SPECIFICATION (a fixed `SQLSTATE`, a constant message
with no row values).

**How tests clean the table** (owner's request; mechanism chosen at SPECIFICATION, reviewed at
SPEC_REVIEW as a security point). The one path the trigger breaks is
`apps/api/test/support/identity-fixtures.ts` (`DELETE FROM app.goal_progress_events WHERE
workspace_id = ANY(…)`, Events first because their FKs are `RESTRICT`); `src` has no update or
delete of Events. Facts that bound the choice:

| Candidate                                                                      | Fact                                                                                                                                                           |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ALTER TABLE … DISABLE TRIGGER`, scoped `DELETE`, `ENABLE`, in one transaction | works: `app_user` owns schema `app` (`infra/docker/initdb/01-schemas-and-roles.sh`); DDL is transactional and its lock keeps other sessions from seeing it off |
| `TRUNCATE app.goal_progress_events`                                            | refused by the `BEFORE TRUNCATE` trigger (D-05-11): not a candidate                                                                                            |
| `SET session_replication_role = replica`                                       | needs superuser; `app_user` is not one                                                                                                                         |
| a session setting the trigger checks                                           | reachable by the app role at runtime too: weakens BR-017                                                                                                       |

The runtime role owns the table, so it could disable the trigger itself: the trigger guards
against faulty code, not a hostile app role. `TRUNCATE` is refused too (D-05-11). Account deletion
(FR-046, EPIC-09) chooses its own way past the triggers and amends D-05-09 then (D-05-10). Risk
`high`
(`story_rules.risk.high_when`: a migration that alters an existing table, created by the DONE
US-05-02-api; root AGENTS.md §7 asks for a review of every migration change); the owner may lower
it at the gate. Promotes at HUMAN_ACCEPTANCE: the cleanup of an immutable table to api pattern §3
(and §6 for the trigger in a migration), for later append-only tables.
