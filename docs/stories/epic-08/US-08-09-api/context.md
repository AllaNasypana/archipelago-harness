---
artifact_type: context
story: US-08-09-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T12:10:24Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: 05430b17797e }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 05430b17797e }
---

# US-08-09-api — Context

## Story in one line

Finalize carries what the user confirmed; under the exclusive week lock the server compares it with
the week as it is now and refuses a difference with a `409` of its own, and the races with every
writer of the week are proven through the real workflow.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: deduplicated union of Original and Current Focus Goals; without a plan, Goals with Contributions or Progress Events in the week.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-043

> - **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §3 — D10, D21…D24, D26, D31, D32

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |

> | D21 | Finalization uses one atomic server transaction that checks week state, persists Reflection, marks the week Finalized, and enforces subsequent write restrictions. |

> | D22 | Concurrent Contribution changes invalidate finalization; refresh the review and require a new confirmation. |

> | D23 | Repeated finalization requests are idempotent; no duplicate side effects. |

> | D24 | A failed finalization leaves the week Pending and preserves its saved Draft; allow retry. |

> | D26 | Contributions added late to a past, unfinalized week update Actual Attention and the final review. |

> | D31 | Reflection Draft autosaves use optimistic concurrency with revision/version. Reject stale writes and offer to reload the latest Draft. |

> | D32 | Any relevant change to Contributions, historical Progress/Plan state, Draft revision, or week status invalidates Finalize Confirmation and requires renewed review and confirmation. |

#### §7.2

> - The server revalidates the selected week, authorization, Draft revision, and a coherent version/snapshot of all Reflection-relevant data (Contributions, historical Progress/Plan state, week status) when executing finalization.

> - The check and state transition must be atomic relative to competing writes. All endpoints that mutate week-owned historical data must enforce the finalized state and coordinate with the finalization transaction; a UI-only lock is insufficient.

> - If any relevant data changed since the user confirmed, **do not finalize**. Present refreshed review data and require another explicit confirmation.

> - An idempotent repeat request must not create duplicate finalized records, notifications, or other side effects.

> - On a definitive transaction failure, leave the week Pending and preserve the Draft. On an ambiguous network failure, retry safely and resolve authoritative server status rather than assuming failure or success.

#### §7.3

> Retry must be idempotent and revalidate current data; if review data changed, require a fresh confirmation rather than silently committing an outdated confirmation.

#### §8 — WR-12, WR-16

> | WR-12 | Handle Concurrent Changes | Invalidate confirmation, refresh review, require reconfirmation. |

> | WR-16 | Handle Finalization Review Conflict | Detect changed review data, cancel prior confirmation, re-review and reconfirm. |

#### §9 — WR-AC-18, 29…33, 39, 40, 43…45

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

> | WR-AC-29 | Server finalization is atomic with eligibility and concurrency checks. |

> | WR-AC-30 | Repeated finalization requests are idempotent. |

> | WR-AC-31 | Concurrent changes affecting review data prevent finalization until re-review. |

> | WR-AC-32 | A failed finalization does not mark the week Finalized. |

> | WR-AC-33 | The saved Draft survives finalization failure. |

> | WR-AC-39 | Contributions belonging to a finalized week cannot be changed. |

> | WR-AC-40 | Historical Progress Events and Weekly Plan versions governed by the finalized week cannot be modified. |

> | WR-AC-43 | Draft writes require the expected revision; stale writes are rejected with an explicit conflict and an option to reload the latest server Draft. |

> | WR-AC-44 | Finalize confirmation is invalidated by relevant Contributions, Progress/Plan state, Draft revision, or week-status changes. |

> | WR-AC-45 | After a finalization conflict, refreshed data must be reviewed and the user must explicitly reconfirm before a new finalization attempt. |

#### §10.1

> - A finalization conflict and a Draft revision conflict are separate error classes with separate recovery paths.

#### §11 — EPIC-04, EPIC-05

> - Cross-week date edits must check **both affected weeks**; a finalized source or destination week prevents an invalid historical mutation.

> - Any operation that would alter historical events governed by a finalized week must be rejected.

#### §12

> - Use a server-authoritative week identifier and revision/version for Draft writes; use a consistent read snapshot or version vector for review and finalize confirmation.

> - Ensure mutation endpoints and finalization coordinate through database transactions/locks or equivalent concurrency control, including cross-week Contribution edits.

> - The precise autosave debounce, exact backend DTOs, lock strategy, and tie-break ordering are technical-design details, not new product decisions.

> D-04-10, D-05-03 — Finalize racing a Contribution mutation and a progress update is proven through the real workflow (CON-AC-41, PRG-AC-33)

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-41

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-33

> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

### docs/product/Archipelago_PRD_v1.2.md

#### §11 — finalizing

> - Finalizing a week derives its progress review from historical events, never from current goal progress, and never changes goals, contributions or plans.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 2

> 2. Finalizing is four api stories: the transaction with its eligibility (US-08-08-api), the refusal
>    of a changed week with the races (US-08-09-api), the review kept as it was (US-08-10-api), the
>    proof in the other modules (US-08-11-api). No web story calls the endpoint before the refusal
>    exists.

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
> Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
> approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
> were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
> (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
> Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
> US-08-10-api does it.

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
>   checked against covers all of it, whichever read brought it: the attention of both plan versions,
>   the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
>   new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
>   epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
>   carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-06 item 2

> 2. D-04-10, D-05-03 (Finalize racing a Contribution change and a progress update, CON-AC-41,
>    PRG-AC-33): US-08-09-api; the locks after a real finalization: US-08-11-api.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

#### D-08-12

> - **Decision:** A `week` that is a Monday but is the current week, a future week or a week before
>   the first week of use is answered `400 validation_failed` with `fieldErrors.week` =
>   `week_not_reviewable`, one code for the three cases. `calendar_date` and `monday` stay for a
>   value that is not a date or not a Monday. Every Reflection endpoint that takes a week refuses
>   these weeks the same way.

#### D-08-14

> - **Decision:** The three answers of a past week and their `version` are read by
>   `GET /reflections/weeks/{week}/answers`; the review read `GET /reflections/weeks/{week}`
>   (D-08-11) does not carry them. A week with no saved draft answers `200` with three empty answers
>   and `version: 0`, the value the first save sends. A reload after a conflict reads the answers
>   only; what a confirmation covers (D-08-05) takes the draft `version` from this read.

#### D-08-15

> - **Decision:** The answers of a past week are one row per Workspace and week, written by
>   US-08-06-api. The finalization does not copy them: the same row is the finalized Reflection's
>   answers, read-only because its week is finalized (`WeekLock.assertOpen`). The state of the week
>   is held by `weeks` only. US-08-08-api adds no second table of answers and settles how the
>   finalization reads this row through the `reflections` contract (ADR-014).

#### D-08-16

> - **Decision:** In the finalization transaction `reflections` writes nothing. The saved answers row,
>   untouched, is the stored Reflection once its week is finalized (D-08-15). A week with no answers
>   row gets none: its answers read keeps giving three empty answers at `version: 0` (D-08-14). The
>   one write of US-08-08-api is the mark on the week row; "stores the Reflection" (epic D21, ADR-014)
>   means this.

#### D-08-17

> - **Decision:** The finalization compares the confirmation with the review as the page shows it, not
>   with every change of the records behind it: a change the review does not show (a Contribution's
>   note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
>   of the answers counts, through their `version`. A new name or state (completed, archived) of a
>   Goal or Project in the review, made after the user read it, counts as a change and refuses the
>   finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
>   states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.

### docs/stories/epic-04/decisions.md

#### D-04-10

> Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
> (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
> seed, and the race with a running mutation with a concurrent lock in an integration test.
> EPIC-08 proves the same with its Finalize action and its workflow.

### docs/stories/epic-05/decisions.md

#### D-05-03

> PRG-AC-33 is proven here only as "setting a week finalized changes no
> Event"; EPIC-08 proves it with its Finalize workflow, and the race of a Finalize with a running
> progress update.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, mapping

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal, One name

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

#### Consequences — the Finalize confirmation

> - The Finalize confirmation of EPIC-08 (D32: invalidated by any relevant change) needs more than
>   one resource's `version`; its token is designed in that epic on top of these versions and the
>   week lock of ADR-014.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

#### Decision — Finalization

> EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
> stores the finalized Reflection through the `reflections` contract and marks the week finalized
> through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §4

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
>   it carries is out of date; on a week that is still open, a stale confirmation is refused as
>   EPIC-08 describes (D32).

#### Decision §6

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

## Existing code

Paths are under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `FinalizeWeek`: Workspace, `ReviewableWeek`, `WeekFinalization.lock`, then `mark` when open | `src/workflows/week-finalization/finalize-week.ts` | the comparison goes between `lock` (gave `null`) and `mark` |
| `WeekFinalization.lock` creates a missing week row, then `FOR UPDATE` | `src/modules/weeks/application/week-finalization.ts` | a refusal must throw out of the Unit of Work, so that this row is rolled back too ("nothing is stored") |
| Controller: no body, maps only `WeekNotReviewableError` | `week-finalization.controller.ts` (same workflow) | gains the request body and the `409` |
| `GetWeekReview.execute` | `src/modules/reflections/application/get-week-review.ts` | opens its own Unit of Work and is not in `contracts/`; the workflow needs the same read in its own `tx`, after the lock. Do not write a second copy of the read |
| `WeekReviewResponseDto`, `GET /reflections/weeks/{week}` | `src/modules/reflections/presentation/` | attention of both versions, `progress`, `weeklyAttention`, status; has no version of the whole today |
| `GetWeekAnswers`, `ReflectionAnswersRepository.find` | `src/modules/reflections/application/` | `version` is `0` without a row; every accepted save raises it, also with the same text |
| `ReviewableWeek`, `WeekReviewParamsDto`, `PastWeekResponseDto` | `src/modules/reflections/contracts/index.ts` | already published for the workflow; what the comparison needs is published here too |
| Writers that take `WeekLock.assertOpen` | `contribution-gate.ts` (create, edit with both weeks, delete), `update-goal-progress.ts`, `confirm-first-plan.ts`, `save-plan-changes.ts`, `save-week-answers.ts` | unchanged; after a finalization each controller answers `409 week_finalized` |
| Writers that do not take it | Edit, Archive, Restore, Complete, Reopen of a Goal; Edit, Archive, Restore of a Project | they change only names and states (Q2) |
| `track`, `expectWaiting`; `waitsForLock` | `test/support/lock-wait.ts`, `goal-status-race.ts` | race helpers |
| `WatchedWeeks`, `WatchedAnswers`: real adapter, transaction held open after its write | `week-finalization.int-spec.ts`, `save-week-answers.race.int-spec.ts` | the pattern for the races |
| Races against a seeded finalization | `{create,update,delete}-contribution.race.int-spec.ts`; `{confirm-first-plan,save-plan-changes}.race.int-spec.ts` | they set `finalized_at` by SQL; this story uses the workflow (D-04-10, D-05-03) |

**The dependency's contract that changes** (US-08-08-api `spec.md`: "no request body", "exactly
`200`, `400` and `401`"). Existing tests that become wrong:

- `test/openapi.e2e-spec.ts`, `finalizeWeek`: no `requestBody`, three statuses.
- `test/reflections-week-finalize.e2e-spec.ts`: "does not read a JSON body that is sent (AC-1)", and
  every call that sends no confirmation and expects `200`.
- `src/workflows/week-finalization/week-finalization.int-spec.ts`: builds `FinalizeWeek` directly.

`packages/api-client` is regenerated (pattern 07). No web code calls the endpoint yet (D-08-01).

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the token need an ADR? | No, ADR-012 leaves its design to this epic | ADR-012 Consequences |
| R2 | Which read gives which part? | the review read gives the version of the review, the answers read gives the draft `version`, `0` included | D-08-11, D-08-14 |
| R3 | An out-of-date confirmation on a finalized week? | `200` with the first time, nothing compared | ADR-016 §4 |
| R4 | Is a stale draft at Finalize `stale_write`? | No, the finalization's own code; `stale_write` stays the autosave conflict | AC-1, epic §10.1 |
| R5 | Does the refusal say what changed? | No, one version is compared, no list of changes | story Notes; mockup 10, state 13 (owner, 2026-12-25) |
| R6 | Can the comparison run before the lock? | No. Isolation is `READ COMMITTED`; only reads made after `FOR UPDATE` see every committed change and no later one | ADR-014, pattern 01 |
| R7 | Is the Workspace `revision` usable? | No, any write in the Workspace raises it, also one of the current week | ADR-011 amendment, D-05-20 |
| R8 | Is the review one snapshot? | No, it runs several statements. Its version must be derived from the values that same response returns, not from a separate query, or old figures could carry a new version | `get-week-review.ts`, pattern 01 |
| R9 | Can plan or progress of a past week change through the application? | Only by a write that began before the week ended: plans are never saved for a past week, an Event takes the server's time. `UpdateGoalProgress` reads its instant before it takes the lock, so that race is real. Other cases need seeded rows | BR-020, BR-017, `update-goal-progress.ts` |
| R10 | Can a cross-week edit and Finalize deadlock? | No, the edit locks weeks in ascending order and Finalize locks one week, then only reads | ADR-014 |
| R11 | Order of the answers? | `401`, `400` (value, then reviewable week), finalized → `200`, changed → `409` | US-08-08-api spec, ADR-016 §4 |
| R12 | May the token or the answers be logged? | No log line is needed; answer text is never logged | NFR-004 |

## Questions for the human

### Q1 [rules] — blocking

- **Question:** Does the confirmation compare what the page shows, or every change of the records
  behind it?
- **Why it matters:** BRD BR-029 and epic D22 say a change of the week's Contributions; epic D32 says
  a relevant change; D-08-05 says the week as the page shows it. Three cases depend on it: an edit of
  only a Contribution's note; edits that cancel out (30 + 30 minutes become one of 60, same Goal and
  day); a change that is undone before Finalize. It decides between a value derived from the review
  and a stored counter that every writer of the week raises.
- **Recommended:** what the page shows (D-08-05): all three cases finalize, since the user locks
  exactly the figures they saw. No migration and no change in the writers. Cost, to be accepted with
  the answer: AC-1 and AC-3 then mean a change of Goal, date or duration, and in AC-2 the old
  confirmation is refused only while the week still differs from it. The answers are the exception:
  every save counts, through their `version` (BR-029 "draft revision").

### Q2 [rules] — blocking

- **Question:** Does a new name or state (completed, archived) of a Goal or Project in the review,
  made after the user read it, refuse the finalization?
- **Why it matters:** BR-029, D32 and the approved conflict banner name only Contributions, progress,
  plan and answers. The page does show names and states, and US-08-10-api keeps them for good
  (D-08-02). The answer also settles the same question of US-08-10-api.
- **Recommended:** yes, it counts: otherwise a name or state the user never saw is kept forever, and
  the rule stays one sentence, "what the page shows". Cost: completing a Goal in another tab asks for
  one more confirmation, and the banner text of US-08-10-web should mention Goals and Projects. The
  week lock does not cover these writes and need not: a change that commits after the comparison has
  read the Goal counts as made after the finalization, provided US-08-10-api keeps the very values
  that were compared.
- **If no:** the names and states are left out of the comparison, and US-08-10-api keeps those of the
  moment of finalization, possibly unseen.

### Q3 [validation]

- **Question:** Is the confirmation required in every call, a repeat included?
- **Why it matters:** US-08-08-api accepts a call without a body and finalizes whatever is stored.
- **Recommended:** yes. A missing or malformed confirmation is `400 validation_failed`, also for a
  finalized week; a well-formed one that does not match is the `409`. Otherwise a caller could lock
  a week without a review.

## Needs an ADR

None.

## Drift

- Epic D21 and ADR-014 say that finalizing stores the Reflection; D-08-16 reads this as the untouched
  answers row, and nothing in this story changes it.
