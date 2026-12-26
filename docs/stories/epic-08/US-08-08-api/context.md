---
artifact_type: context
story: US-08-08-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T10:58:33Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: ae7bcf7b86ce }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 7edde32158c0 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 650002e5a359 }
---

# US-08-08-api — Context

## Story in one line

A user closes a past week for good: in one transaction the week is checked, locked exclusively and
marked finalized with its time, whatever it lacks (plan, time, answers, older weeks still pending);
a repeat answers the first status and time and changes nothing, a failure changes nothing. It is
the first code that sets `weeks.finalized_at` and the workflow `week-finalization`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |
> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.
> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### FR-043

> - **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### BRD decision D30 (not the epic's D30)

> - **Decision:** D30 — No duplicate Contribution on a repeated save; a repeated Archive / Restore / Complete / Reopen / Finalize succeeds without further effect; no automatic repeat of a change. Mechanism: ADR-016. Affects NFR-003, BR-029, EPIC-02…EPIC-08.

### docs/product/Archipelago_PRD_v1.2.md

#### §11 — finalizing changes no other data

> - Finalizing a week derives its progress review from historical events, never from current goal progress, and never changes goals, contributions or plans.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §3 decisions

> | D01 | Reflection and finalization are available only after the calendar week has ended; the current week cannot be finalized. |

> | D08 | All three reflection answers are optional; finalization is allowed with blank answers. |

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |
> | D11 | A week without a confirmed Weekly Plan can still be finalized; show **No Confirmed Plan**. |
> | D12 | A week without Contributions can still be finalized; show **No Actual Data**. |

> | D21 | Finalization uses one atomic server transaction that checks week state, persists Reflection, marks the week Finalized, and enforces subsequent write restrictions. |

> | D23 | Repeated finalization requests are idempotent; no duplicate side effects. |
> | D24 | A failed finalization leaves the week Pending and preserves its saved Draft; allow retry. |

> | D27 | Finalized weeks cannot be reopened in the MVP. |
> | D28 | Past weeks may be finalized in any order; no prerequisite to finalize older pending weeks first. |

#### §4 — status, order, weeks outside Reflection, invalid week

> - A past week is **Pending Reflection** until explicitly finalized, then **Finalized**. The current week is not eligible for finalization.
> - Pending weeks can be revisited, edited where permitted by the owning epic, and finalized in arbitrary chronological order.
> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - **Invalid `week` value** (BRD D60): the current week, a future week, a week before the first week of use, a date that is not a Monday, or anything unparsable. The api answers `400 validation_failed`, as the lists do (D-03-20, D-04-25); the web normalizes the URL — drops the parameter — and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday.

#### §6 — blank answers, read-only after

> - Finalization is allowed with all answers blank, provided there are no unsaved changes.
> - Once finalized, all three answers are read-only.

#### §7.1 — a missing plan or time is no blocker

> A missing confirmed Weekly Plan or missing Contributions is **not** a blocker.

#### §7.2 — Concurrency and atomicity

> - The server revalidates the selected week, authorization, Draft revision, and a coherent version/snapshot of all Reflection-relevant data (Contributions, historical Progress/Plan state, week status) when executing finalization.
> - The check and state transition must be atomic relative to competing writes. All endpoints that mutate week-owned historical data must enforce the finalized state and coordinate with the finalization transaction; a UI-only lock is insufficient.

> - An idempotent repeat request must not create duplicate finalized records, notifications, or other side effects.
> - On a definitive transaction failure, leave the week Pending and preserve the Draft. On an ambiguous network failure, retry safely and resolve authoritative server status rather than assuming failure or success.

> - Finalized weeks cannot be reopened in MVP; all relevant historical records and answers remain read-only.

#### Flows WR-09, 10, 11, 14

> | WR-09 | Finalize Week | Confirm locking, revalidate, atomically finalize, show the Finalized page state (no notification, BRD FR-049). |
> | WR-10 | Finalize Without Plan | Show No Confirmed Plan; still permit finalization. |
> | WR-11 | Finalize Without Activity | Show No Actual Data; still permit finalization. |

> | WR-14 | Finalize Weeks Out of Order | Select and finalize any eligible pending past week. |

#### Acceptance criteria

> | WR-AC-03 | The current week cannot be finalized. |

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

> | WR-AC-20 | All three answers are optional. |

> | WR-AC-29 | Server finalization is atomic with eligibility and concurrency checks. |
> | WR-AC-30 | Repeated finalization requests are idempotent. |

> | WR-AC-32 | A failed finalization does not mark the week Finalized. |
> | WR-AC-33 | The saved Draft survives finalization failure. |

> | WR-AC-35 | Reopen Week is not supported in MVP. |
> | WR-AC-36 | Past weeks can be finalized in any order. |
> | WR-AC-37 | Finalization is allowed without a confirmed Weekly Plan. |
> | WR-AC-38 | Finalization is allowed without Contributions. |

> | WR-AC-47 | A `week` value that is the current week, a future week, a week before the first week of use, not a Monday, or unparsable is answered by the api with `400 validation_failed`; the web drops the parameter from the URL and shows the overview. A non-Monday date is not rounded to its Monday (BRD D60). |
> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

#### §12 — finalization guidance

> - Ensure idempotency across retries, including ambiguous network outcomes, and return the authoritative finalization status.

> - Draft revisions use the project-wide `version` (ADR-012). Finalization follows ADR-016 §4: a repeat on an already finalized week returns the finalized status with no further effect (D23, WR-AC-30); the web never retries it automatically and re-reads the week status after an unclear failure before offering **Retry Finalization** (§7.2, §7.3).

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-33

> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-31

> - **WF-AC-31:** Reflection may finalize a past week without a confirmed plan.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, Clock

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-007-logging-format.md

#### Decision — never logged

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session
>   identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens,
>   email addresses, names, email bodies, Reflection text, request bodies. Errors from external
>   systems (SMTP, Prisma) are logged by class and code, not by their raw message, because messages
>   can echo input.

### docs/adr/ADR-008-api-error-format.md

#### Decision — validation, mapping

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.
> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — transitions take no version

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
> NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-014-weeks-module.md

#### Decision → Contract

> | mark a week finalized                       | Only the finalization workflow of EPIC-08                                            |

#### Decision → Finalized state and the lock

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.
> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

#### Decision → Finalization

> EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
> stores the finalized Reflection through the `reflections` contract and marks the week finalized
> through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

### docs/adr/ADR-016-idempotent-mutations.md

#### 4. State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.
> - The adapter still writes conditionally (`WHERE … AND archived_at IS NULL`); zero rows leads to a
>   re-read that decides between the two cases above.
> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
>   it carries is out of date; on a week that is still open, a stale confirmation is refused as
>   EPIC-08 describes (D32).

### docs/stories/epic-06/decisions.md

#### D-06-02

> WF-AC-31 (Reflection may finalize a past week without a confirmed plan) is an EPIC-08 behaviour: nothing in this epic blocks it, and it is delivered and tested there.

### docs/stories/epic-08/decisions.md

#### D-08-01 — item 2

>   2. Finalizing is four api stories: the transaction with its eligibility (US-08-08-api), the refusal
>      of a changed week with the races (US-08-09-api), the review kept as it was (US-08-10-api), the
>      proof in the other modules (US-08-11-api). No web story calls the endpoint before the refusal
>      exists.

#### D-08-02 (boundary: later stories)

> Finalizing therefore stores what the review shows and could still change; US-08-10-api does it.

#### D-08-05 (boundary: later stories)

> The version the finalization is checked against covers all of it, whichever read brought it: the attention of both plan versions, the Goals' progress, the time by Goal and day, the answers and the status of the week.

#### D-08-05 — who settles it

> US-08-09-api settles which response carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-06 — items 2 to 4

>   2. D-04-10, D-05-03 (Finalize racing a Contribution change and a progress update, CON-AC-41,
>      PRG-AC-33): US-08-09-api; the locks after a real finalization: US-08-11-api.
>   3. D-02-04, D-03-05 (PRJ-BR-020, PRJ-AC-028, 034, 041, GOAL-AC-36): US-08-10-api.
>   4. D-06-02 (WF-AC-31): US-08-08-api; the plan versions of a really finalized week: US-08-11-api.

#### D-08-10

> - **Decision:** The Reflection read models name the status of a past week `pending` (Pending
>   Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
>   `not_finalized` / `finalized` / `outside_reflection`.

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

## Existing code

Paths are under `apps/api/`; `modules` and `workflows` are in `src/`.

| What | Where | Use |
| --- | --- | --- |
| `ReviewableWeek.of({ workspaceId, week }, tx)`: the `PastWeek` (Monday, Sunday, zone, bounds) or `WeekNotReviewableError` | `modules/reflections/application/reviewable-week.ts`, `domain/errors.ts` | the one eligibility check; reads no week row, takes no lock |
| `reflections/contracts/` holds only `.gitkeep`; `ReflectionsModule` exports nothing | `modules/reflections/` | the workflow may import `contracts/` only, so what it needs is published and exported there |
| `PastWeekItem`, `PastWeekResponseDto` (`weekStart`, `weekEnd`, `timeZone`, `status`, `finalizedAt`), `reflectionStatusOf` | `modules/reflections/application/list-past-weeks.ts`, `presentation/past-week.response.dto.ts`, `domain/reflection-status.ts` | the status of a past week as the overview gives it (Q2) |
| `WeekReviewParamsDto`: `week` with `calendar_date` and `monday` | `modules/reflections/presentation/week-review.params.dto.ts` | the path parameter |
| `toApiError`: `WeekNotReviewableError` → `400` with `fieldErrors.week` | private function in `modules/reflections/presentation/reflections.controller.ts` | the same answer from the workflow's controller |
| `app.reflection_answers`, `ReflectionAnswersRepository` (`find`, `insertFirst`, `update`) | `modules/reflections/` (US-08-06-api) | the draft; `SaveWeekAnswers` holds the shared week lock while it writes |
| `WeekLock.assertOpen`: creates the row, `FOR SHARE`, throws `WeekFinalizedError` | `modules/weeks/application/week-lock.ts` | for mutations; not for the finalizer (R3) |
| `WeekRepository` (`lockShared`, `finalizedAmong`), `PrismaWeekRepository` | `modules/weeks/application/week-repository.ts`, `infrastructure/` | gains the exclusive lock and the mark; raw SQL (pattern 06) |
| Classes that extend `WeekRepository`: `week-lock.spec.ts`, `week-status.spec.ts`, `save-week-answers.spec.ts`, `test/support/week-use-case-fakes.ts` | `modules/weeks`, `modules/reflections`, `test/support` | a new abstract method breaks their typecheck |
| `app.weeks`: `finalized_at timestamptz(3)` null, unique `(workspace_id, week_start)`, revision trigger; no `version` | `prisma/schema.prisma` → `WeekRecord` | the column exists: marking a week needs no migration |
| `WeekStatus.finalizedAtOf` | `modules/weeks/application/week-status.ts` | how every read already shows the finalized status and time |
| `Clock`, `UnitOfWork`, `CallerWorkspace` | `src/common/`, `modules/workspaces/contracts/` | reuse; `WeeksModule` provides `Clock` for itself |
| `project-archiving`: controller, use case, module, integration test | `workflows/project-archiving/` | the shape of a workflow that is an idempotent transition; registered in `src/app.module.ts` |
| Callers of `assertOpen`: `ContributionGate`, `UpdateGoalProgress`, `ConfirmFirstPlan`, `SavePlanChanges`, `SaveWeekAnswers` | their modules | unchanged by this story |
| `insertWeek`, `finalizeWeek`, `weekRowsOf`; `insertAnswers`, `answersRowsOf`; `weekCaller`; `waitsForLock` | `test/support/` (`week-fixtures`, `reflection-answers-fixtures`, `week-e2e`, `goal-status-race`) | seeds, and the way a race is held open (`save-week-answers.race.int-spec.ts`) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Route, method, status, owner? | `POST /api/v1/reflections/weeks/{week}/finalize`, `200` for the first call and a repeat, `SessionGuard`; the controller is in `workflows/week-finalization/` | patterns 01, 08; ADR-014; ADR-016 §4 |
| R2 | What is refused, and how? | `400 validation_failed` with `fieldErrors.week`: `calendar_date`, `monday` or `week_not_reviewable`. No `403` or `404`: a week is a date in the caller's own Workspace. No `409` in this story: a finalized week is a success | D-08-12, ADR-011, ADR-016 §4 |
| R3 | How is the week locked? | Create the row if missing, then lock it `FOR UPDATE` in one step. Taking `assertOpen` first and upgrading would let two finalizers, each holding `FOR SHARE`, deadlock | ADR-014; `PrismaWeekRepository.lockShared` |
| R4 | Order of the steps? | Workspace, `ReviewableWeek`, exclusive lock, state, mark. The eligibility check comes before a week row is created, so a refusal stores nothing; a finalized row of a week before the first week of use answers `400`, not `200` | `SaveWeekAnswers`; US-08-06-api spec → Tests, Precedence |
| R5 | Which time is stored? | `Clock`, read after the lock is held, so it is not earlier than the changes the finalization waited for; never the database `now()` | ADR-006; `ProjectLifecycle` in the module map |
| R6 | What does a repeat do? | Reads the stored time under the lock and writes nothing. An `UPDATE` that sets the same value would still raise the Workspace revision. Of two calls at once the second waits, then answers the first one's time | ADR-016 §4; pattern 06 |
| R7 | Does it raise the Workspace revision? | Yes, once, by the existing trigger of `weeks`; other tabs re-read | pattern 06 |
| R8 | Outbox event or log line? | None: no source asks for one, and no other transition logs | D23; `project-archiving` |
| R9 | Is a missing plan, time or draft checked or reported? | No. Finalizing reads none of them in this story and refuses none | D08, D11, D12, WF-AC-31 |
| R10 | How is "any step fails" tested? | Integration, with the failure injected into the real adapter: the error is rethrown, the week is open (no row left when there was none), the answers row and its `version` are unchanged | pattern 03; WR-AC-32, 33 |
| R11 | Which races belong here? | Two finalizations at once. Finalize against a Contribution, progress or answers change comes with US-08-09-api, the other modules on a really finalized week with US-08-11-api | D-08-01, D-08-06 |
| R12 | What else changes with the endpoint? | `openapi.json` and the generated client are regenerated and committed; `test/openapi.e2e-spec.ts` covers the operation. No shared vector: no new validation rule | pattern 07; ADR-004 |
| R13 | Does the local command (`move-test-account-back.ts`) change? | No: no new table, week column or time column; it already moves the week rows | pattern 06 |

## Questions for the human

### Q1 [data] — blocking

- **Question:** AC-1 and ADR-014 say the finalization *stores the Reflection*; D-08-15 says the saved
  answers row already is the Reflection's answers and is not copied. What does `reflections` do in the
  transaction, above all for a week with no answers row?
- **Why it matters:** it fixes the `reflections` contract, what AC-1 and AC-5 can assert, and what the
  answers read gives after a finalization without answers (`version` 0 or 1).
- **Recommended:** it writes nothing. Its contract gives the workflow the eligibility check, and the
  saved row, untouched, is the stored Reflection once the week is finalized. With no row none is
  created: the read keeps giving three blank answers at `version` 0, which already means "no answers"
  (D-08-14). The one write is the mark on the week. US-08-09-api then reads the draft `version`, and
  US-08-10-api adds the kept review to the same transaction. The alternative, creating a blank row,
  makes "stored" literal but adds a write no reader needs.

### Q2 [response]

- **Question:** What does the `200` carry?
- **Why it matters:** the response DTO, the published contract, and whether US-08-09-web must read
  again after a success.
- **Recommended:** the week as the overview gives it: `weekStart`, `weekEnd`, `timeZone`,
  `status: "finalized"`, `finalizedAt` (`PastWeekResponseDto`). AC-1 asks for the finalized status
  only; the review and the answers keep their own reads (D-08-11, D-08-14).

### Q3 [scope]

- **Question:** Does the request carry anything before US-08-09-api, for example the draft `version`?
- **Why it matters:** until then a call finalizes, for good, whatever is stored at that moment.
- **Recommended:** no body. US-08-09-api settles the form of the confirmation as a whole (D-08-05) and
  adds it as a required part; no web story calls the endpoint before that (D-08-01), so a part of it
  here would only be replaced.

## Needs an ADR

None. ADR-014 and ADR-016 decide the workflow, the lock and the repeat.

## Drift

- ADR-014 → Finalization and epic D21 ("stores the finalized Reflection", "persists Reflection") were
  written before D-08-15, which keeps one answers row that is not copied. D-08-15 is the later owner
  decision; Q1 settles what is left of the wording.
- The `week-finalization` row of the module map ("The finalized Reflection … and the finalized state")
  and the ADR-014 row of `api-patterns.md` §4 ("mark finalized: EPIC-08") are updated at acceptance.

## Mockups (web)

None: api story.
