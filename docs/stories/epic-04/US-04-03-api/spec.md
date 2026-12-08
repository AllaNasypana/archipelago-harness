---
artifact_type: specification
story: US-04-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:10:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/clarification.md, version: 1 }
---

# US-04-03-api — Tell whether a Goal can take a Contribution on a date

## Summary

`goals` publishes its first contract, `GoalReferences`: inside the caller's transaction it resolves a
Goal of the caller's Workspace, locks the Goal and its Project `FOR SHARE`, and refuses a Goal that
cannot take a new Contribution, or an existing one being edited or deleted, on a local date. `weeks`
gains one operation, the instants of a local day, so `goals` does no timezone arithmetic (ADR-017).
No HTTP endpoint; Create, Edit and Delete (US-04-04, 07, 08) only call it (D-04-08).

## Acceptance criteria

- **AC-1** Given a Goal of the caller's Workspace, when `lockForNew` is called, then a Goal under an
  archived Project throws `GoalProjectArchivedError`, else an archived Goal `GoalArchivedError`, else a
  Completed Goal `GoalCompletedError`; a Goal both Completed and archived answers the archived
  reason; both archived answers the Project reason. _(BR-014, BR-011, BR-010, CON-AC-15, CON-AC-16, CON-AC-27, D-04-20, R5)_
- **AC-2** Given a date whose day end is after the Goal's `created_at`, when either method is called
  with it, then it is accepted only if the Goal was Active and not archived during some part of
  `[max(day start, created_at), day end)` (half-open, timezone of the date's week), replayed from
  `goal_transitions` with the Goal Active and not archived from `created_at`; else
  `GoalNotActiveOnDateError`. A transition at exactly the day end belongs to the next day. The
  Project's past is never read. _(BR-014, BR-014 D23, CON-AC-14, Q-04-1, C2, A1)_
- **AC-3** Given a date whose day end is at or before `created_at`, when either method is called, then
  the historical check is skipped and only the current checks of AC-1 (new) or AC-4 (existing)
  apply. _(BR-014, CON-AC-13, C2)_
- **AC-4** Given an existing Contribution, when `lockForExisting` is called, then a Completed,
  non-archived Goal is accepted; a Goal under an archived Project throws `GoalProjectArchivedError`,
  else an archived Goal `GoalArchivedError`; with a `date` it is revalidated as AC-2 and AC-3, with
  `date: null` (Delete) no date check runs. _(BR-014 D24, BR-011, CON-AC-26, CON-AC-27, Q-04-2, D-04-20)_
- **AC-5** Given the call runs in the caller's transaction, then the Project row (`lockOfChild`) and
  then the Goal row are held `FOR SHARE` until it ends, so a concurrent Archive Project, Archive
  Goal or Complete Goal waits for it or, run first, is seen by the check; a Goal of another
  Workspace throws `403 forbidden` and an unknown one `404 goal_not_found`, before any lock, with no
  detail. _(NFR-003, NFR-002, CON-AC-40, ADR-011, D-02-02, D-03-14, epic §11 races)_
- **AC-6** Given a local date `YYYY-MM-DD` of a Workspace, when `WeekCalendar.dayBounds` is called,
  then it returns `{ start, end }` as `Date`s: the first instant of that day and of the next day in
  the timezone of the date's week (incl. the D-04-17 fallback), DST-safe (a day may be 23 or 25
  hours). A string that is not a real calendar date throws `RangeError`. _(BR-018, ADR-014, ADR-017, C1)_

On acceptance every method returns `{ goalId, projectId }` (C4).

## Out of scope

- Week finalization, future date, duration and note checks, locking the weeks: callers (D-04-12 item
  3, R6, ADR-014 lock order: weeks first, then this call).
- Any HTTP endpoint, mapping the errors to `409`/`422` (each caller's `presentation/`; codes fixed in
  D-04-20: `project_archived`, `goal_archived`, `goal_completed`, `goal_not_active_on_date`).
- Goal and Project names in the result (US-04-04-api adds them if needed); Project archive history
  (BR-014 D23); "Goal was not active" message text (web stories, FR-022); contract of `contributions`.
- Module-map edit (`goals` contracts, `weeks` day bounds): at acceptance, no ADR change (C1).
- Every quote of `context.md` is met by an AC, or is the callers' (BR-018 by AC-6; FR-022 and §4
  message text by the callers).

## Design — api

### Endpoints

None. Two contract methods of `GoalReferences`, exported by `GoalsModule` from `goals/contracts/index.ts`;
one new method of `WeekCalendar` (`weeks/contracts`). Every call takes the caller's `tx`.

### Contract signatures

```ts
// goals/application/goal-references.ts
type Caller = { userId: string; workspaceId: string };
type GoalRef = { goalId: string; projectId: string };

class GoalReferences {
  lockForNew(ref: { goalId: string; date: string; caller: Caller }, tx): Promise<GoalRef>;
  lockForExisting(ref: { goalId: string; date: string | null; caller: Caller }, tx): Promise<GoalRef>;
}

// weeks/application/week-calendar.ts
dayBounds(workspaceId: string, date: string, tx): Promise<{ start: Date; end: Date }>;
```

`goals/contracts/index.ts` exports `GoalReferences`, `GoalRef` and the four errors the callers map
(`GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError`, `GoalNotActiveOnDateError`).
Two methods mirror `lockForNewChild` / `lockOfChild` (`ProjectReferences`); a mode flag is not used.

### Steps (both methods, lock order R7)

1. `goals.findById` (unlocked, existing) → `assertWorkspaceResource({ resourceType: 'goal', … })`
   (`404 goal_not_found`, `403 forbidden`, mapped by the caller's `presentation/`); `projectId` is
   immutable, so the unlocked read is safe.
2. `ProjectReferences.lockOfChild({ projectId, caller })` → `{ archived }` (`FOR SHARE`).
3. New `GoalRepository.findForShare(id, tx)` → the Goal's `status`, `archived`, `createdAt`
   (`SELECT … FOR SHARE`); the Goal is re-read here, so a transition committed while waiting is seen.
4. Current checks in the D-04-20 order: Project archived → Goal archived → Completed (`lockForNew`
   only).
5. If `date` is not null: `WeekCalendar.dayBounds(workspaceId, date, tx)`; if `end > createdAt`, new
   `GoalRepository.transitionsOf(id, tx)` and the domain replay (below); false →
   `GoalNotActiveOnDateError`.
6. Return `{ goalId, projectId }`.

Current checks run before the history is read (epic §4 item 8); the history is read only when needed.

### Domain (goals, no framework)

`goals/domain/goal-activity.ts`:
`wasEligibleDuring(createdAt: Date, transitions: readonly { kind; occurredAt: Date }[], from: Date, to: Date): boolean`.
State starts `{ completed: false, archived: false }` at `createdAt`; `completed` / `reopened` /
`archived` / `restored` flip it in the given order. Eligible state = neither flag. True when some
eligible segment overlaps `[max(from, createdAt), to)` for a positive length (half-open; a
zero-length segment between equal instants does not count). Transitions with `occurredAt` ≤ the
window start only set the starting state; a transition before `createdAt` (Clock vs DB `now()`,
ms apart) is applied the same way. Pure function; the caller passes `from = day start`, `to = day end`.

`goals/domain/errors.ts` adds `GoalCompletedError` and `GoalNotActiveOnDateError` (plain classes like
the existing ones; the callers carry the `code`s of D-04-20).

### Weeks

`weeks/domain/week.ts` adds `dayBoundsOf(date: string, timeZone: string): { start: Date; end: Date }`:
`start` = `PlainDate.toZonedDateTime(timeZone)`, `end` = the next day's, so 00:00 missing on a DST
date resolves to the first instant of the day (ADR-017 DST); validates with the existing
`plainDateOf` (`RangeError`). `WeekCalendar.dayBounds` = `weekOf` (zone, D-04-17) + `dayBoundsOf`.
No `Temporal` type leaves `weeks/domain` (ADR-017).

### Errors

| Throws                                    | When                                  | Caller maps to                   |
| ----------------------------------------- | ------------------------------------- | -------------------------------- |
| `WorkspaceResourceNotFoundError` (`goal`) | no Goal row                           | `404 goal_not_found` (ADR-011)   |
| `WorkspaceAccessDeniedError`              | Goal of another Workspace             | `403 forbidden`                  |
| `GoalProjectArchivedError`                | Project archived (new and existing)   | `409 project_archived`           |
| `GoalArchivedError`                       | Goal archived                         | `409 goal_archived`              |
| `GoalCompletedError`                      | Completed Goal, `lockForNew` only     | `409 goal_completed`             |
| `GoalNotActiveOnDateError`                | AC-2 fails                            | `422 goal_not_active_on_date`    |
| plain `Error` / `RangeError`              | Project missing; date not a real date | `500` (invariant / caller's bug) |

### Authorization

Caller passes `{ userId, workspaceId }` (resolved with `CallerWorkspace.of`); a foreign Goal is
`403`, an unknown one `404` (ADR-011), checked before the first lock.

### Persistence

No schema change and no migration: `goal_transitions` and its index `(goal_id, occurred_at)` exist.
`GoalRepository` gains (raw SQL in `PrismaGoalRepository`, pattern 06):

- `findForShare(id, tx): Promise<{ status; archived; createdAt } | null>`: `FOR SHARE`.
- `transitionsOf(id, tx): Promise<{ kind; occurredAt: Date }[]>`: ordered by `occurred_at`,
  `created_at`, `id` (ties keep the write order).

`FOR SHARE` (not `FOR KEY SHARE`) conflicts with the `UPDATE` of Archive/Restore/Complete/Reopen; the
lock order Project, then Goal matches theirs, so no deadlock.

### Wiring

`GoalsModule`: `provide(GoalReferences, [GoalRepository, ProjectReferences, WeekCalendar])` and
`exports: [GoalReferences]`. `goals` already imports `projects`, `weeks`, `workspaces`; no new
dependency direction (module map: `contributions` → `goals`). `GoalReferences` takes no `Clock`.

### Side effects, Shared vectors

None: no outbox event, no email; no validation rule a web form mirrors (the date is validated by the
callers' DTOs).

## Tests (for the plan's AC → test matrix)

- Unit: `dayBoundsOf` incl. one 23-hour and one 25-hour day, a DST day whose 00:00 does not exist, and
  a bad date (AC-6); `wasEligibleDuring` incl. boundaries (transition at day start, at day end, at
  `created_at`, equal instants, Complete then Reopen inside the day) (AC-2); `GoalReferences` with
  fakes: precedence of AC-1, AC-4 Completed accepted, `date: null`, pre-creation skip, no history
  read when not needed (AC-1..4).
- Integration: each AC on PostgreSQL; other-Workspace `403` and unknown `404`, no lock taken
  (AC-5); `findForShare` and `transitionsOf` against the real adapter. A fixture sets `created_at`
  and inserts transitions (`insertGoal` has neither today).
- Race (`*.int-spec.ts` after `goal-status.race.int-spec.ts`, C3): a held transaction of the check
  against Archive Project, Archive Goal and Complete Goal, each: the competing change waits, or
  the check run after its commit sees the new state (AC-5).

## Open points

- `lockForExisting` with a date takes the new date of an Edit; an Edit that keeps its date still
  passes it (§3 Edit revalidates on Save). US-04-07-api decides whether to pass an unchanged date.
- US-04-04-api may ask for names in the result; then only `GoalRef` grows.
