# ADR-014 — The `weeks` module: week identity, timezone and finalized state

- **Status:** Accepted (2026-11-25, project owner). Amended 2026-12-21 (owner, BRD D48): the
  current week and "today" after a timezone change, see Amendment
- **Deciders:** project owner
- **Related:** AGENTS.md §3.6, §3.7, §3.9, §3.12; `apps/api/AGENTS.md` (Structure);
  `apps/api/docs/api-patterns.md` §1, §4; BRD BR-013, BR-015, BR-017, BR-018, BR-028, BR-029,
  FR-008, D2, D22; EPIC-04 §4; EPIC-05 §2.3; EPIC-06 §3; EPIC-07 §3; EPIC-08 §4, §7.2; ADR-006,
  ADR-011. First needed by the first api story of EPIC-04

## Context

A week is Monday 00:00 to the next Monday 00:00 in a timezone fixed for that week, identified by
its local Monday (BR-018). Five epics depend on it: Contributions belong to a week and cannot
change in a finalized one (EPIC-04), Progress Events belong to the week of their timestamp
(EPIC-05), plans exist per week (EPIC-06), the Dashboard and Reflection read both (EPIC-07,
EPIC-08). Only EPIC-08 adds the Finalize action, and it is delivered last.

No module owns the week. If EPIC-04 computes boundaries itself and EPIC-08 later adds the
finalized state, each earlier module must be reopened to add a check, and there will be several
implementations of "which week is this date in". The finalized check also has to be safe against
a finalization running at the same moment (CON-AC-41, NFR-003).

The owner decided (D22) that a week's timezone is fixed **when the week starts**: a future week
follows the current profile timezone until then.

## Options

|       | Owner of the week                 | For                                                    | Against                                                                    |
| ----- | --------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------- |
| **A** | A new `weeks` module              | Depends on no domain module; every reader depends one way | One more module                                                         |
| **B** | `reflections`                     | Finalization is part of Reflection                     | Must exist from EPIC-04; Contributions would depend on Reflections         |
| **C** | `workspaces`                      | The BRD draws Week under Workspace                     | A second responsibility for the module that provisions Workspaces          |
| **D** | A shared helper in `common/`      | No module                                              | Finalized state is persisted business state, not a technical concern       |

## Decision

**Option A.**

### Ownership

`apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
no other domain module _(noted 2026-12-21: except the `identity` and `workspaces` contracts, which
its protected reads import, US-04-02-api C1; `docs/architecture/module-map.md`)_. `contributions`, `goals` (progress), `focus`, `analytics` and
`reflections` depend on its `contracts/`; it never imports them.

### Timezone per week

- The module stores the Workspace's timezone history: `(workspace_id, time_zone,
  effective_from_week)` where `effective_from_week` is a local Monday (`date`, ADR-006).
- Registration writes the first entry, effective from the registration week (REG-05, A2). The
  registration workflow calls the `weeks` contract in its Unit of Work. The EPIC-04 story that
  introduces the module backfills one entry per existing Workspace from `users.time_zone`.
- A profile timezone change (FR-008, EPIC-09) writes an entry effective from the **next** week's
  Monday, replacing an entry already scheduled for that week. Past and current weeks are not
  touched.
- The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
  D22 without a scheduled job: a week that has started can no longer be affected by a change, a
  future week follows the latest change made before it starts, and a week with no record of any
  kind still has a defined timezone.
- "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
  contains it.

### Contract

Other modules use only these operations, inside their own transaction:

| Operation                                   | Use                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------ |
| the week of a local date                    | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday)           |
| the week containing an instant              | Progress Event timestamp → week; "current week"; "today"                             |
| the boundaries of a week as instants        | Queries over `timestamptz` columns (history, Start/End progress)                     |
| assert that the given weeks are open        | Every mutation of week-owned data; takes the lock described below                    |
| mark a week finalized                       | Only the finalization workflow of EPIC-08                                            |
| the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker           |

### Finalized state and the lock

- A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
  created on first use.
- A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
  cross-week Contribution edit) before changing anything. The call ensures the row exists and
  takes a shared row lock on it; a finalized week raises the module's error, which the caller
  maps to its own `409` code (EPIC-04 "Week finalized").
- Finalization takes an exclusive lock on the same row, so it waits for running mutations and
  later mutations see the finalized state. Neither side can slip between check and write.
- Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
  own rows. This extends api-patterns §1.
- Until EPIC-08 ships nothing sets `finalized_at`, but every mutation written from EPIC-04 on
  already calls the contract.

### Finalization

EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
stores the finalized Reflection through the `reflections` contract and marks the week finalized
through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

### Web

The browser and the BFF never compute week boundaries or "today". They send local dates
(`YYYY-MM-DD`) and receive the week and its status from the API read models.

## Amendment (2026-12-21, owner, BRD D48)

The Decision stands. The owner confirmed how the current week and "today" behave after a profile
timezone change, as the stories had settled it (D-03-33, D-04-14, D-04-17, D-05-07, D-05-08 in
`docs/stories/epic-03…05/decisions.md`) and as `weeks` already implements it. No code changes.

- **Which entry owns an instant (D-03-33).** The entry whose `effective_from_week` Monday 00:00,
  taken in the entry's **own** timezone, is the latest such start ≤ the instant. A new entry
  therefore takes over at Monday 00:00 in the **new** timezone.
- **The current week and "today" (BRD D47, D48; D-04-14).** The current week is the latest week
  that has started: the local Monday of the current instant in the timezone of the entry that
  owns it. "Today" is the date in that timezone, so the date does not go back at the switch. This
  is what "the week that contains it" means under Timezone per week.
- **The weeks around the switch.** After a move east the new timezone's Monday comes first, so
  the week in which the change was made is shorter by the difference. After a move west the old
  timezone keeps the instants up to the new timezone's Monday; they already belong to the week
  of that Monday, with the old timezone (D-05-07), so that week is longer by the difference. Past
  weeks are unchanged.
- **Fixed and owning timezone.** The timezone of week `W` is still the entry with the greatest
  `effective_from_week` ≤ `W`. The timezone that owns an instant differs from it only inside the
  gap of a move west (D-05-07).
- **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
  entry.
- **Writing an entry (D-05-08).** The story that writes a timezone entry (EPIC-09) never writes
  one whose start, Monday 00:00 in the new timezone, has already passed, so no recorded Progress
  Event changes its week.

## Consequences

- Timezone arithmetic lives in one module. The date library ADR-006 left open is
  `temporal-polyfill` (ADR-017), imported only by this module's domain.
- EPIC-04's backlog starts with the `weeks` story; EPIC-03's Overdue indicator, which needs
  "today" earlier, either depends on a first slice of this module or is ordered after it — the
  backlog decides. _(Noted: a first slice was delivered in EPIC-03, US-03-11-api.)_
- The registration workflow gains one contract call; EPIC-01 behaviour does not change.
- `apps/api/AGENTS.md` lists `weeks/` and `workflows/week-finalization/` _(noted 2026-12-21: that
  list is now `docs/architecture/module-map.md`, which holds both)_; api-patterns §4 drops
  "week" and gains the lock-order rule when the module is accepted.
- The timezone history is keyed by Workspace because all week data is Workspace-scoped
  (ADR-011) and a Workspace has one member in MVP. Shared workspaces need a decision on whose
  timezone defines a shared week; the table does not prevent either answer.
- Account deletion (FR-046) removes the module's rows by `workspace_id`.
