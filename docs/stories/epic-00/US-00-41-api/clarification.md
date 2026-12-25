---
artifact_type: clarification
story: US-00-41-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-25T18:20:40Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
---

# US-00-41-api — Clarification

## Questions

### Q1 [scope] — Where the command lives and how it starts (blocking)

- **Status:** answered
- **Question:** Where does the command live and how is it started?
- **Why it matters:** AC-4 excludes `src` (R6); R7 and R9 decide how it runs and what checks it.
- **Recommended:** its own folder in `apps/api` outside `src`, started by a script of
  `apps/api/package.json` through `pnpm --filter @archipelago/api …`, and added to `lint`. No new
  dependency: `pg` and `dotenv` are there. PLANNING settles the file layout within R7.
- **Answer:** "yes"
- **Decision:** The command lives in its own folder of `apps/api` outside `src`, is started by a script of `apps/api/package.json` (`pnpm --filter @archipelago/api …`), the folder is added to `lint`, and no dependency is added; PLANNING settles the file layout within R7 (C1).

### Q2 [rules] — Moving Progress Events past the append-only trigger (blocking)

- **Status:** answered
- **Question:** May this command change `occurred_at` of stored Progress Events past the append-only
  trigger?
- **Why it matters:** D-05-09 allows a way past it for test cleanup in test support only, and this is
  an `UPDATE` of the development database. D-08-04 approves the move but does not name the trigger.
- **Recommended:** yes, as an extension of D-05-09 for this command only: never in `src`, only the row
  trigger, off and on inside the one transaction of the move, only Events of the named account, with a
  `lock_timeout`. A failure leaves the trigger on and nothing moved.
- **Answer:** "yes"
- **Decision:** The command may move `occurred_at` of the Events of the named account past the row trigger, within the limits of D-08-08 (amends D-05-09).

### Q3 [data] — Goal and Project lifecycle times (blocking)

- **Status:** answered
- **Question:** AC-1 names the first week, plans with versions, Contributions and Progress Events. Do
  the creation, archiving and completion times of the account's Goals and Projects move too?
- **Why it matters:** if they stay, a Goal is created weeks after its own Events and plan. The
  application would still accept the data (BR-014 waives the check before creation), but Goal Details
  and the lifecycle history would contradict the past week. If only some move, BR-014 gives wrong
  answers.
- **Recommended:** yes, all of them by the same number of weeks: Goal and Project creation and archive
  times, Goal transitions, plan confirmation times. Unchanged: `deadline` (a plan for the future),
  `version`, progress values, IDs, notes, and all identity data (R11).
- **Answer:** "yes"
- **Decision:** Everything of the account that holds a time moves by the same number of weeks: Goal and Project creation and archive times, Goal transitions, plan confirmation times, besides the data AC-1 names. Unchanged: `deadline`, `version`, progress values, IDs, notes and all identity data (R11) (C2).

### Q4 [authz] — What counts as a local database (blocking)

- **Status:** answered
- **Question:** What counts as "the local development or test database"?
- **Why it matters:** it is the only protection, since the database itself would accept the command
  (R3).
- **Recommended:** all three, checked before the first write: the effective host is loopback (R8), the
  database is `archipelago` or `archipelago_test`, and `NODE_ENV` is not `production`. A refusal names
  the failed check, never the URL. Remaining risk, to accept knowingly: an SSH tunnel to production on
  a local port, with a database of the same name, looks local. If that is not acceptable, also require
  an account whose email ends in `@example.test`; the owner's manual pass then needs such an account.
- **Answer:** "yes"
- **Decision:** Local means all three, checked before the first write: the effective host is loopback (R8), the database is `archipelago` or `archipelago_test`, `NODE_ENV` is not `production`. A refusal names the failed check, never the URL. No `@example.test` rule; the tunnel risk is accepted (C3, A1).

### Q5 [rules] — Place in the week across a clock change (blocking)

- **Status:** answered
- **Question:** Does "keep their place in the week" mean the same weekday and local time, also across a
  clock change, and may the command compute that itself?
- **Why it matters:** a fixed 168 hours per week shifts the local time by an hour across a clock
  change, so an Event near Monday 00:00 can fall into the neighbouring week. A move of 9 weeks or more
  made today crosses 25 October. ADR-017 keeps timezone arithmetic in `weeks/domain` and rejected SQL
  `AT TIME ZONE` for the product.
- **Recommended:** yes, same weekday and local time in the account's timezone. Allow the command to do
  it in SQL, as an exception recorded in the story: it is not product code, and a new `weeks`
  operation would put code in the production build that nothing there calls. Its tests check the result
  with the `weeks` functions, across a clock change.
- **Answer:** "yes"
- **Decision:** Every moved instant keeps its weekday and local time in the timezone of the account, also across a clock change. The command computes that in SQL, an exception to ADR-017 for this command only; its tests check the result with the `weeks` functions across a clock change (C4).

### Q6 [concurrency] — A second run and a finalized week (non-blocking)

- **Status:** answered
- **Question:** What do a second run and an account with a finalized week do?
- **Why it matters:** a second run moves everything again, so a caller must not repeat it blindly. The
  move would also rewrite finalized data (BR-029).
- **Recommended:** a second run moves again; that is how an account gets several different past weeks
  (fill, move, fill, move). An account with a finalized week is refused with nothing changed: move
  first, finalize last. Each run is one transaction, all or nothing.
- **Answer:** "yes"
- **Decision:** A second run moves the account again. An account with a finalized week is refused with nothing changed. Each run is one transaction, all or nothing (C5).

### Q7 [acceptance] — A plan for a later week (non-blocking)

- **Status:** answered
- **Question:** The account may hold a plan for a later week. Moved by the same number of weeks, it can
  land on the current week, and AC-2 (a new plan is accepted) then fails. What then?
- **Why it matters:** AC-1 and AC-2 contradict each other for such an account.
- **Recommended:** refuse an account that would still have a plan in the current or a later week after
  the move, with nothing changed. The checks do not need such accounts.
- **Answer:** "yes"
- **Decision:** An account that would still have a plan in the current or a later week after the move is refused with nothing changed (C6).

### Q8 [validation] — Naming the account and the weeks; output (non-blocking)

- **Status:** answered
- **Question:** How does the caller name the account and the number of weeks, and what is printed?
- **Why it matters:** the web helpers and US-08-01-ops depend on it; emails are never logged (ADR-007).
- **Recommended:** the email, the one identifier both the owner and a browser check know, and a whole
  number of weeks from 1 to 52. An unknown account or a wrong number is refused with a non-zero exit
  code. The output names the new first week and counts, never the email.
- **Answer:** "yes"
- **Decision:** The caller names the account by email and a whole number of weeks from 1 to 52. An unknown account or a wrong number exits non-zero with nothing changed. The output names the new first week and counts, never the email (C7).

### Q9 [dependencies] — Tables added by later stories (non-blocking)

- **Status:** answered
- **Question:** Later stories add tables with a week (Reflection drafts, US-08-06-api; the kept review,
  US-08-10-api). How does the command stay complete?
- **Why it matters:** a forgotten table leaves an account half moved, and the browser checks mislead.
- **Recommended:** a test reads the catalog and fails for an `app` table with `workspace_id` that the
  command neither moves nor lists as having no week. The story that adds the table then decides.
- **Answer:** "yes"
- **Decision:** A test reads the catalog and fails for an `app` table with `workspace_id` that the command neither moves nor lists as having no week; the story that adds such a table decides (D-08-09).

## Decisions

- C1 (Q1): the command lives in `apps/api` outside `src`, in its own folder; a script of
  `apps/api/package.json` starts it; the folder is linted; no new dependency.
- D-08-08 (Q2): the command may update `occurred_at` of Progress Events past the row trigger, for this
  command only — recorded in the epic's decisions.md.
- C2 (Q3): Goal and Project creation and archive times, Goal transitions and plan confirmation times
  move with the rest; `deadline`, `version`, progress values, IDs, notes and identity data stay.
- C3 (Q4): the guard is three checks before the first write — effective host loopback, database
  `archipelago` or `archipelago_test`, `NODE_ENV` not `production`; a refusal names the check, never
  the URL.
- C4 (Q5): "place in the week" is the same weekday and local time in the timezone of the account, also
  across a clock change; the command computes it in SQL, an exception to ADR-017 for this command
  only, and its tests check the result with the `weeks` functions.
- C5 (Q6): a second run moves again; an account with a finalized week is refused; one transaction per
  run, all or nothing.
- C6 (Q7): an account that would keep a plan in the current or a later week after the move is
  refused, nothing changed.
- C7 (Q8): the account is named by email, the weeks by a whole number 1–52; an unknown account or a
  wrong number exits non-zero; the output has the new first week and counts, never the email.
- D-08-09 (Q9): a catalog test keeps the command complete as later stories add tables — recorded in
  the epic's decisions.md.

## Assumptions

- A1 (Q4): the question offered two options and the answer was "yes"; it is read as the recommended
  one — the three checks, the SSH-tunnel risk accepted, no `@example.test` rule. The owner was told
  this reading in the interview.

## Out of scope

- Sessions, the user row, outbox and throttle data: never moved (R11).
- Finalized weeks: made with Finalize Week itself, after the move; the command refuses such an account.
- An HTTP endpoint, a grant for `apps/web`, anything in `apps/api/src` or the production build.
- The Playwright helper that calls the command and the wording of `apps/web/docs/patterns/12-tests.md`:
  the first web story that calls it.
- Deleting data; moving an account forward; moving part of an account.

## Needs an ADR

- None.

## Spec checklist

- Where the command lives (outside `src`), its `package.json` script, its arguments (email, weeks
  1–52), exit codes and output; the folder in `lint`; proof that `nest build` output lacks it.
- The guard and its order before the first write: effective host (R8), database name, `NODE_ENV`;
  what a refusal prints.
- The full list of tables and columns moved, per module, and of `app` tables with `workspace_id`
  that hold no week; what stays (`deadline`, `version`, values, IDs, notes, identity data).
- The local-time rule in SQL across a clock change (exception to ADR-017), for instants and for
  calendar dates; the timezone entry that makes the first week of use (R1, R2).
- The one transaction: lock order (ADR-014), the row trigger off and on with `lock_timeout`
  (D-08-08), `SET CONSTRAINTS ALL IMMEDIATE` before the `ALTER` (ADR-011), how adjacent weeks move
  without a unique-key failure (R4), one Workspace only.
- Refusals with nothing changed: unknown account, wrong number, finalized week, a plan left in the
  current or a later week.
- Tests against `archipelago_test`: AC-1 read back through the application and the `weeks`
  functions, a clock-change move, a second run, another account untouched, each refusal, the trigger
  on after success and after failure, the catalog test (D-08-09).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given an account made through the application, with a confirmed plan, Contributions
  and progress updates in its current week, when the command moves it back by a number of weeks, then
  its first week of use, plans with their versions and confirmation times, Contributions, Progress
  Events and the creation, archive and transition times of its Goals and Projects lie that many weeks
  earlier, at the same weekday and local time in the timezone of the account, also across a clock
  change, and the application reads them as a real past week; deadlines, versions, progress values
  and identity data are unchanged. _(BR-028; WR-AC-02; D-08-04; D-08-08)_
- AC-4 changed to: Given a connection whose effective host is not loopback, a database other than
  `archipelago` or `archipelago_test`, or `NODE_ENV=production`, when the command starts, then it
  refuses before its first write and names the failed check, never the URL; no HTTP endpoint offers
  the move and the production build does not carry it. _(D-08-04; AGENTS.md §7)_
- AC-5 added: Given an unknown email, a number of weeks that is not a whole number from 1 to 52, an
  account with a finalized week, or an account that would keep a plan in the current or a later week
  after the move, when the command runs, then it exits with a non-zero code and nothing changes; a
  successful run is one transaction, and a second run moves the account again. _(BR-029; BR-020)_
- Notes, the `risk: high` line: "The mechanism (a script of `apps/api` or another) is settled at
  CLARIFICATION" replaced by "The command lives in `apps/api` outside `src` and is started by a
  script of its `package.json`".
- Notes added: The output names the new first week and counts, never the email (ADR-007). A test
  fails for an `app` table with `workspace_id` that the command neither moves nor lists as having no
  week (D-08-09).
- `epic_refs` gains D-08-08, D-08-09 and ADR-017.
