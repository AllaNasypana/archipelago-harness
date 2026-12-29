---
artifact_type: implementation_plan
story: US-08-09-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T18:36:13Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-09-api/spec-review.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
---

# US-08-09-api — Implementation plan

## Approach

The calculation of the review moves out of `GetWeekReview` into one service, `WeekReview`, that takes
the caller's `tx`. The read endpoint returns its result with a SHA-256 of it; Finalize, once it holds
the exclusive week lock, computes the same review again and compares the hash and the answers'
`version` with what the user confirmed. A difference throws out of the Unit of Work, so nothing stays.
There is no stored counter, no migration and no change in any writer of the week. This is the simplest
way because the version comes from the very values the page shows: what they cover needs no list.

## Changes

Paths are under `apps/api/` unless they start with `packages/`; **R** = `src/modules/reflections`,
**W** = `src/workflows/week-finalization`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `R/domain/errors.ts` (modify) | `WeekReviewChangedError` with `readonly code = 'week_review_changed'`, a plain class as `WeekNotReviewableError`; carries no version | 1 |
| 2 | `R/application/week-review.ts` (create) | `WeekReview(attention: WeekAttention, goals: GoalReferences, calendar: WeekCalendar)`, `of(input: { caller: Caller; week: PastWeek; finalizedAt: Date \| null }, tx: TransactionContext): Promise<WeekReviewRead>`. The read types, `progressOf`, `activeGoals` and the pure helpers move here from `get-week-review.ts` unchanged. `bounds` stays out of the result | 1, 6 |
| 3 | `R/application/review-fingerprint.ts` (create) | `reviewFingerprintOf(read: WeekReviewRead): string`: SHA-256, lower-case hex, of `JSON.stringify(read)`; and `REVIEW_VERSION_PATTERN: RegExp`, the form of that value | 1, 6, 7 |
| 4 | `R/application/week-confirmation.ts` (create) | `WeekConfirmation(weekReview: WeekReview, answers: ReflectionAnswersRepository)`, `assertCurrent(input: { caller: Caller; week: PastWeek; confirmation: ReviewConfirmation }, tx): Promise<void>`, and the type `ReviewConfirmation = { reviewVersion: string; answersVersion: number }`. Compares the review with `finalizedAt: null` and the stored answers' `version`, `0` without a row. Doc comment: only for an open week, under its exclusive lock | 1–6 |
| 5 | `R/application/get-week-review.ts` (modify) | Constructor `(unitOfWork, callerWorkspace, reviewableWeek, weekStatus, weekReview)`; `execute` gives `WeekReviewRead & { reviewVersion: string }`. The status is still read before `WeekReview.of`; its comment stays | 1, 2 |
| 6 | `R/presentation/week-review.response.dto.ts` (modify) | `reviewVersion` (spec → Response DTO), `pattern` from #3; `from` takes the type of #5; the read types come from #2 | 2, 7 |
| 7 | `R/contracts/index.ts` (modify) | Adds `WeekConfirmation`, the type `ReviewConfirmation`, `WeekReviewChangedError`, `REVIEW_VERSION_PATTERN` | 1, 7 |
| 8 | `R/reflections.module.ts` (modify) | Provides `WeekReview` and `WeekConfirmation`, new parts of `GetWeekReview`; exports `WeekConfirmation` beside `ReviewableWeek`. `WeekReview` and the answers repository stay private | 1 |
| 9 | `W/finalize-week.request.dto.ts` (create) | `FinalizeWeekRequestDto`: `reviewVersion`, `answersVersion` (spec → Request DTO) | 7 |
| 10 | `W/finalize-week.ts` (modify) | Constructor gains `weekConfirmation` last; the command gains `confirmation: ReviewConfirmation`. Keeps the whole `PastWeek` for #4, still builds the returned item field by field. A stored time is returned with nothing compared; otherwise `assertCurrent`, then `mark`. A comment says why the comparison follows the lock | 1–7 |
| 11 | `W/week-finalization.controller.ts` (modify) | `@Body() body: FinalizeWeekRequestDto`; `WeekReviewChangedError` → `409`; `@ApiConflictResponse`; the description names the confirmation | 1, 7 |
| 12 | `W/week-finalization.module.ts` (modify) | `WeekConfirmation` in the parts of `FinalizeWeek` | 1 |
| 13 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `pnpm --filter @archipelago/api openapi:generate` | 7 |

Test support, written by TEST_FIRST:

| # | File | What and why |
| --- | --- | --- |
| T1 | `test/support/week-e2e.ts` (modify) | `confirmationOf(app, caller: WeekCaller, week: string): Promise<{ reviewVersion: string; answersVersion: number }>`, from the two reads, each `200`, asserting the 64-hex form of `reviewVersion`; and `ANY_CONFIRMATION`, well-formed and never current, for a week whose review cannot be read |
| T2 | `test/support/week-finalization-test-module.ts` (create) | `weekFinalizationOf(app: AnalyticsTestApp, options: { clock: Clock; weeks?: PrismaWeekRepository; answers?: PrismaReflectionAnswersRepository })` gives `{ finalizeWeek, confirmationOf(userId, week), saveWeekAnswers }`, wired by hand with the real adapters. One home for both int specs |
| T3 | `test/support/lock-wait.ts` (modify) | `holdAfter(target, method)`: a `vi.spyOn` of one adapter method that runs the real one once, then waits; gives `{ written: Promise<void>; proceed(): void }`. Replaces one watching subclass per writer. The existing `Watched…` classes stay |

## Impact

**Existing tests that need only setup** (TEST_FIRST; no expectation changes)

- `get-week-review.spec.ts`: `GetWeekReview` gets a `WeekReview` built from the same fakes.
- `week-finalization.int-spec.ts`: `compileAnalyticsTestModule` and T2 instead of the projects module;
  every call sends a confirmation read before it, except the second of two calls at once (Notes).
- `reflections-week-finalize.e2e-spec.ts`: every call sends T1's confirmation, and the `400` and `500`
  cases of the week `ANY_CONFIRMATION`. The `401` cases stay without a body: they prove E1 before E3.
- `openapi.e2e-spec.ts`: the drift and generated-types checks fail until #13.

**Must not change**

- The figures, order and status of the review; the answers and overview endpoints; the Dashboard.
- Every writer of the week and `WeekLock`; `WeekFinalization`.
- `apps/web`: it uses neither operation yet, so the new required field breaks no code there.

**Data access and concurrency (AGENTS.md §5.2)**

| Question | Answer |
| --- | --- |
| Statements of a call | Fixed: those of one review read plus the answers row, for one week; none per Goal. The time zone history and the week are read once, in step 2 |
| Lock | The exclusive week lock is now also held for that read. It blocks only writers of the same week of one Workspace. Nothing can move out: a comparison made before the lock proves nothing |
| Read endpoint | No statement added; one hash of a body that is built anyway |
| Change against Finalize | The week lock orders them: first → its row is seen, `409`; second → `WeekFinalizedError` |
| Goal or Project renamed, completed, archived meanwhile | Takes no week lock. Committed after the comparison read it, it counts as later (D-08-17) |
| Retry, second call | Finds the stored time: `200`, nothing compared or written |
| Fails halfway, refusal | The transaction rolls back, a week row made by the lock included |
| Another Workspace | Every read uses the resolved `workspaceId`; the confirmation is only compared |
| Same data, same hash | Both callers get the object from #2, so keys are always in the same order, and lists have a fixed order (spec → The version of the review). No canonical serializer is added |

**What could regress:** the move of #2; `get-week-review.spec.ts` and `reflections-week-review.e2e-spec.ts`
cover it. A field added to the read later joins the hash by itself: intended.

**Spec version 3** (owner, 2026-12-26: a Contribution's Goal is no named change; spec-review F5):

- Rows #1–#13 and T1–T3 are the same and are in the working tree already; no source file changes.
- TEST_FIRST removes one entry of `SHOWN_CHANGES` in CONF, "the Goal of a Contribution changes". The owner
  asked for it: no use case makes that change. Every other case and helper stays (`newGoal` has other uses).
- The version still covers the time by Goal: delete and create are cases of AC-1 and AC-3.
- No new red run comes from a removal; the one recorded for the other cases stands.
- spec-review F6 is done: `story.md` no longer names the Goal of a Contribution in AC-1 and AC-3.

**At acceptance, not in this diff:** the `week-finalization` and `reflections` rows of
`docs/architecture/module-map.md`.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One `run`; `tx` goes to each contract; the error leaves it unchanged (#10). The week row is the first and only lock, then reads |
| 1 | Workflow module | Owns its request DTO, controller and use case; imports `contracts/` only (#9–#12). `contracts/` publishes a service, not the repository or `GetWeekReview` (#7) |
| 1 | `409 stale_write` for a `version` | Not used: the confirmation is no resource version (ADR-012 Consequences, epic §10.1); own code (#1, #11) |
| 3 | Tests | PostgreSQL only in `*.int-spec.ts` and `test/*.e2e-spec.ts`; pauses sit in the real adapters (T2, T3) |
| 4 | ADR-014, ADR-016 | Compared under the exclusive lock (#10); a repeat is a success before any comparison (#10) |
| 7 | HTTP and errors | `class-validator` codes through the global pipe (#9); `ApiErrorException` in the controller (#11); both generated outputs committed (#13) |
| 8 | Authentication | `SessionGuard`, `@CurrentPrincipal()` and `CallerWorkspace.of` as they are (#10, #11) |

## Migration

None.

## Decisions

- No library: `createHash` of `node:crypto`, called directly (spec → Contracts and classes).
- `REVIEW_VERSION_PATTERN` is published beside what the spec lists: the request DTO of the workflow and
  the response DTO of `reflections` state the same form, and one constant keeps them equal. It is used
  as `CODE_PATTERN` is in `google-sign-in.request.dto.ts` (`@Matches` and `pattern: ….source`).
- The controller keeps its own mapping, now of two errors; `toApiError` of `reflections` stays private.

## AC → test matrix

What each case asserts is in spec → Tests, under the same name. Under `apps/api/`:
**CONF** = `test/reflections-week-finalize-confirmation.e2e-spec.ts` (new),
**RACE** = `src/workflows/week-finalization/week-finalization.race.int-spec.ts` (new),
**FIN** = `test/reflections-week-finalize.e2e-spec.ts`,
**INT** = `src/workflows/week-finalization/week-finalization.int-spec.ts`,
**REV** = `test/reflections-week-review.e2e-spec.ts`, **OAPI** = `test/openapi.e2e-spec.ts`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | e2e | CONF | each shown change, one row each: Contribution added; deleted; its date in the week; its duration; Progress Event of a shown Goal; plan version added; Goal renamed, completed, archived; Project renamed, archived |
| AC-1 | e2e | CONF | a Goal enters the review by an Event alone |
| AC-1 | e2e | CONF | answers: first save after `answersVersion` 0; later save with the same text |
| AC-1 | e2e | CONF | nothing stored: no week row before → none after, revision equal, overview `pending` |
| AC-2 | e2e | CONF | old confirmation refused again; new versions → `200` |
| AC-3 | integration | RACE | the change first: create, delete, edit of the date in the week, edit of the duration, move in, move out |
| AC-3 | integration | RACE | Finalize first: the same six |
| AC-4 | integration | RACE | the update first; Finalize first |
| AC-4 | e2e, existing | FIN | "changes no Goal, Progress Event, Contribution, plan or answers row (AC-1)" |
| AC-5 | integration | RACE | the save first; Finalize first |
| AC-6 | e2e | CONF | new note; 30 + 30 replaced by 60; duration changed and set back; Event of a Goal outside the plan: each `200` |
| AC-6 | e2e | CONF | bare week, `answersVersion` 0 → `200` |
| AC-7, E3 | e2e | CONF | no body; each field missing; `reviewVersion` of 63, of 65, upper case, a number; `answersVersion` `-1`, `1.5`, `"0"`, 2147483648; no week row |
| AC-7, E3 | e2e | **update** FIN | "does not read a JSON body that is sent (AC-1)" → a valid confirmation with an unknown field: `400` with `whitelist_validation` for it, no week row |
| E4 | e2e | CONF | an array → `400` with only the code |
| AC-7 | e2e | CONF | finalized week: no body → `400`; not current → `200`, first time, row and revision unchanged; its review has a `reviewVersion` |
| E3 before E5 | e2e | CONF | current week, malformed `reviewVersion` |
| E5 before E6 | e2e | FIN | "refuses %s and stores nothing (AC-2)", current week, with `ANY_CONFIRMATION` |
| E1 | e2e, existing | FIN | "answers 401 session_invalid before the week is validated, with %s (AC-1)", no body |
| E2, E7 | e2e, existing | FIN | "refuses %s and stores nothing (AC-2)"; "answers 500 internal_error for a Workspace without a timezone entry and stores nothing (AC-5)" |
| AC-2 (`reviewVersion`) | e2e | CONF | two reads of an unchanged week: equal, 64 lower-case hex |
| AC-2 (contract) | e2e | **update** REV | the three `toEqual` with `PENDING_PAST` (whole review; no plan or time; another Workspace): the constant gains `reviewVersion` as `expect.stringMatching` of that form |
| AC-7 (two at once) | integration, existing | INT | "gives two calls at once the first time, with %s (AC-4)" |
| AC-1, NFR-002 | e2e | CONF | a change in another Workspace, same week → `200` |
| AC-1, AC-7 (contract) | e2e | **update** OAPI | "describes finalizing a week…": required `requestBody` `FinalizeWeekRequestDto`, both fields required; exactly `200`, `400`, `401`, `409` |
| AC-2 (contract) | e2e | OAPI | `WeekReviewResponseDto` requires `reviewVersion` |

The levels are those of the spec. No unit test of the hash or of `FinalizeWeek`: it could only repeat the
algorithm or the order of calls, and each effect has a row above.

**Notes for the test writer**

- A refusal alone can pass for the wrong reason. In each AC-1 case only the named thing changes
  between the reads and the call.
- "Nothing stored": change by SQL or rename a Goal. The Contribution and answers endpoints create the
  week row themselves (`assertOpen`).
- Project archived: `POST /projects/{id}/archive` also archives its Goals, so the Goal's flag alone
  would refuse. Set `projects.archived_at` by SQL.
- Goal completed: the endpoint needs progress 100; seed the Goal with it, or set `status` by SQL.
- Plan version: `insertPlanVersion` writes no position row, and a Goal without one is not read. Keep the
  Goals, change an allocation.
- Progress Event: later than those of the week and with another value, else End stays the same.
- RACE: `compileAnalyticsTestModule({ clock })` gives the writers one clock, T2 gives Finalize and the
  review its own; AC-4 needs both (`2026-03-15T23:59…Z` and after `2026-03-16T00:00Z`, week `2026-03-09`).
- RACE holds: `app.contributions` `create` / `update` / `delete`; `app.goals.appendProgressEvent`, the last
  write of the update; `insertFirst` or `update` of the answers; `markFinalized` for "Finalize first".
  Keep `Promise.race([written, running])`, `expectWaiting` and `proceed()` in `finally`.
- Moves cross `2026-03-02` and `2026-03-09`; compare the Contributions of both weeks.
- INT, two at once: the second call sends a well-formed confirmation that is not current, so the case
  also shows that nothing is compared after a finalization.
- The red run: RACE and INT cannot resolve the new modules; in CONF and FIN, T1 fails on the missing
  `reviewVersion`, so no case that expects `200` passes by the endpoint ignoring its body.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`, one after the other:

1. `pnpm --filter @archipelago/api test:int`
2. `pnpm --filter @archipelago/api test:e2e`
3. `pnpm --filter @archipelago/api openapi:generate`: leaves no further diff in `packages/api-client`
4. `pnpm typecheck` for all packages: `apps/web` uses the regenerated types
5. `grep -rn "workflows/" apps/api/src/modules`: no import of the workflow by a module
