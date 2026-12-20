---
artifact_type: context
story: US-06-26-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T21:21:39Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: e0fa2661c228 }
---

# US-06-26-api — Context

## Story in one line

BRD D46 removes the limit of five Focus Goals: a plan write (confirm `POST`, save `PUT /focus/plans/{week}`) and the Expected Attention read accept 1–100 distinct Goals, the upper bound following from the total ≤ 100; the domain constant, both DTOs, OpenAPI, the generated client and the shared vectors follow, with error codes unchanged (BR-019, D-06-37).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-019

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### D46

> - **Decision:** D46 — A weekly plan contains at least 1 unique Focus Goal. The limit of 5 is removed; the upper limit follows from the total ≤100 with at least 1 per Goal: at most 100 Goals. The server keeps checking it. Supersedes A5 (C8). Affects SC-1, BR-019, FR-007, FR-028, EPIC-06.

#### FR-028

> - **Acceptance criteria:** Given at least 1 eligible Goal with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.

#### FR-031

> - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-04

> - **WF-AC-04:** A confirmed plan must contain at least 1 unique Focus Goal; the total ≤100% allows at most 100, and there is no other limit on their number.

#### WF-AC-07

> - **WF-AC-07:** Total Planned Attention cannot exceed 100%.

#### WF-AC-33

> - **WF-AC-33:** Expected Attention uses current Project and Goal Priorities, with 40%/60% weighting, normalized to 100% across selected Focus Goals.

#### §3 Focus Goal

> | Focus Goal | A Goal in a confirmed plan; minimum one, and at most 100, which follows from the total ≤100% (BRD BR-019, D46). |

#### §4.1 selection

> - Allow selection of at least 1 unique Goal (at most 100: each takes at least 1% of a total ≤100%), each Active in an Active Project when newly selected.

#### §4.1 server

> - Validate all business rules on the server regardless of client UI state.

#### §9 0 selected Goals

> | 0 selected Goals | Cannot confirm; require at least 1. |

#### §9 More than 100 selected Goals

> | More than 100 selected Goals | Cannot be reached with valid values: each Goal takes at least 1% of a total ≤100%; the server refuses such a plan. |

### docs/stories/epic-06/decisions.md

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

#### D-06-15

> - **Decision:** Expected (BR-023) is read by `GET /focus/expected-attention?goalId=<a>&goalId=<b>…`
>   with 1–5 Goal IDs in the plan's order, answering `200 { items: [{ goalId, expectedAttention }] }`
>   in request order, `Cache-Control: no-store`. It counts every selected Goal of the caller's
>   Workspace whatever its state (Completed, archived, of an archived Project), with its current
>   priorities; the read refuses no Goal for its lifecycle. 0 Goals, more than 5, a repeated Goal
>   (compared lower-cased) or a malformed ID answer `400 validation_failed` with the `fieldErrors`
>   codes of the confirm DTO (D-06-10); an unknown or foreign Goal `404 goal_not_found` /
>   `403 forbidden` (ADR-011). This settles the read D-06-07 left to US-06-05-api.

#### D-06-34

> - **Decision:** One api story, US-06-25-api: the limits of a plan (1–5 Goals, total Planned
>   Attention ≤ 100; BR-019) are checked by one function in `focus/domain`, called by
>   `ConfirmFirstPlan` and `SavePlanChanges`. The request DTO checks stay the first line
>   (D-06-10, D-06-22); the API behaviour and its error texts do not change. Follows
>   `apps/api/AGENTS.md` → Data access and concurrency ("An invariant has one home in `domain/`").

#### D-06-37

> - **Decision:** BR-019 as changed by BRD D46 (v1.11, Q47): a weekly plan has at least 1 distinct
>   Focus Goal; the limit of 5 is removed and the upper limit follows from the total ≤ 100 with at
>   least 1 per Goal: at most 100. The server keeps checking it; the shared vectors have a sharp
>   bound (100 accepted, 101 refused). Delivered by US-06-26-api (domain constant, the plan-write
>   and Expected Attention DTOs, OpenAPI, vectors) and US-06-26-web (plan form limit and hint, BFF
>   Expected Attention query, `en`/`uk` texts); no `DONE` story is reopened, US-06-16-ops verifies
>   the rule in real browsers. D46 replaces the "1–5" of D-06-34; its one-function rule stands.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).
>   An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the
>   api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).
> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

## Existing code

| What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Where                                                                                                                                                | Use                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MIN_FOCUS_GOALS` (1), `MAX_FOCUS_GOALS` (5), `MAX_TOTAL_PLANNED_ATTENTION`, `planLimitsRefusalOf`, `planTotalsOf`; doc comment "1 to 5 Goals"                                                                                                                                                                                                                                                                                                                                                                                                                   | `apps/api/src/modules/focus/domain/weekly-plan.ts`                                                                                                   | the one constant to change (5 → 100) and its comment; `planLimitsRefusalOf` reads it (US-06-25-api spec, Design → Domain rules)                          |
| `WeeklyPlanGoalsRequestDto` (`ArrayMinSize`/`ArrayMaxSize` from the constants, `ArrayUnique(goalIdOf)`, `MaxPlannedAttentionTotal`, nested-array `Transform` of D-06-22), `ConfirmWeeklyPlanRequestDto`                                                                                                                                                                                                                                                                                                                                                          | `focus/presentation/confirm-weekly-plan.request.dto.ts`                                                                                              | Swagger `minItems`/`maxItems` read the constants: no literal to edit                                                                                     |
| `SaveWeeklyPlanRequestDto` extends `WeeklyPlanGoalsRequestDto`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `focus/presentation/save-weekly-plan.request.dto.ts`                                                                                                 | inherits the bound                                                                                                                                       |
| `ExpectedAttentionQueryDto` (`goalId` array, same constants, `ArrayUnique` lower-cased)                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `focus/presentation/expected-attention.query.dto.ts`                                                                                                 | inherits the bound                                                                                                                                       |
| OpenAPI: `maxItems: 5` / `minItems: 1` in `ConfirmWeeklyPlanRequestDto.goals` (l. 233), `SaveWeeklyPlanRequestDto.goals` (l. 1341) and the `goalId` query parameter of `GET /api/v1/focus/expected-attention` (l. 3313)                                                                                                                                                                                                                                                                                                                                          | `packages/api-client/openapi.json`, `src/generated`                                                                                                  | regenerate with `pnpm --filter @archipelago/api openapi:generate` (07-http-errors); never edit by hand                                                   |
| `weeklyPlanVectors` (`plannedAttention`, `goals` with "five Goals, the upper bound" / "six Goals, one over", `total`); header comment "1 to 5 distinct Goals"                                                                                                                                                                                                                                                                                                                                                                                                    | `packages/shared/src/validation-vectors/weekly-plan.ts`                                                                                              | the `goals` set changes (AC-5); `total` keeps its entries (none has more than 5 Goals)                                                                   |
| Per-Goal `refOf` loop (one query per Goal)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `focus/application/confirm-first-plan.ts:53`, `save-plan-changes.ts:58`, `get-expected-attention.ts:25`                                              | Q1                                                                                                                                                       |
| `GoalReferences.lockForPlan`: one `ProjectReferences.lockOfChild` (`findForShare`) per distinct Project, then one `GoalRepository.findForShare` per Goal, ascending ID, `FOR SHARE`                                                                                                                                                                                                                                                                                                                                                                              | `goals/application/goal-references.ts:77–106`, `projects/application/project-references.ts:60`, `goals/infrastructure/prisma-goal-repository.ts:536` | Q1; lock order Projects then Goals, ascending ID (module map, D-06-14)                                                                                   |
| `refOf` → `ownedGoal`: `findById` + `assertWorkspaceResource` (404/403, ADR-011)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `goals/application/goal-references.ts:109`                                                                                                           | Q1: the refusal of the first unknown/foreign Goal in request order                                                                                       |
| One-statement reads: `summariesOf`, `prioritiesOf` (Goals, then Projects), plan read `findVersions`, `createMany` for version and position rows                                                                                                                                                                                                                                                                                                                                                                                                                  | `goals/application/goal-references.ts`, `focus/infrastructure/prisma-weekly-plan-repository.ts`                                                      | already fixed in queries: no change                                                                                                                      |
| Tests whose five/six cases become wrong (replace, never delete): `weekly-plan.spec.ts` (l. 12 "1 to 5", l. 45 "6 Goals", l. 48, l. 52), `confirm-first-plan.spec.ts:490` and `save-plan-changes.spec.ts:675` ("six Goals" → `PlanLimitsBrokenError`, US-06-25-api), both request DTO specs (vector runs, l. 131/129), `expected-attention.query.dto.spec.ts`, `test/focus-plans.e2e-spec.ts:175` ("six Goals"), `test/focus-expected-attention.e2e-spec.ts:272` ("6 Goals"), `test/openapi.e2e-spec.ts:1402–1430` (Expected query `maxItems: 5`, title "1 to 5") | `apps/api`                                                                                                                                           | PLANNING lists each; the two use-case specs and `openapi.e2e-spec.ts` are not in the story's Notes                                                       |
| Dependency contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `docs/stories/epic-06/US-06-25-api/spec.md`                                                                                                          | `planLimitsRefusalOf` (`goal_count` / `total_above_max`), `PlanLimitsBrokenError` (no HTTP mapping), the check before `unitOfWork.run` in both use cases |

## Answered by the repository

| #   | Question                                                      | Answer                                                                                                                                                                                                                                                                                | Source                                                                                      |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| R1  | A migration?                                                  | No: the database caps no row count of a plan (only `position >= 1`, `planned_attention BETWEEN 1 AND 100`)                                                                                                                                                                            | story Notes                                                                                 |
| R2  | Error codes for 0 / 101 Goals?                                | Unchanged: `400 validation_failed`, `fieldErrors.goals` `array_min_size` / `array_max_size` (plan write), `fieldErrors.goalId` (Expected); repeated Goal `array_unique`                                                                                                               | D-06-10, D-06-15, `focus-plans.e2e-spec.ts:172`, `focus-expected-attention.e2e-spec.ts:272` |
| R3  | Is 101 Goals with a valid total reachable?                    | No: 101 Goals at ≥ 1 each total ≥ 101; the request is refused by `ArrayMaxSize` and by `MaxPlannedAttentionTotal` both, so a 101 test asserts `array_max_size` among the codes; in the domain `goal_count` wins (US-06-25-api AC-1)                                                   | BR-019, D46                                                                                 |
| R4  | How many places carry the bound in OpenAPI?                   | Three, all from the constants; `openapi.e2e-spec.ts` asserts only the Expected query's `maxItems`                                                                                                                                                                                     | `openapi.json` l. 233, 1341, 3313                                                           |
| R5  | Does the vector change turn a web test red?                   | No: the web reads `weeklyPlanVectors.plannedAttention`, `total` (`plan-form/index.spec.tsx:871, 886`, at most 5 Goals per entry) and only the empty entry of `goals.reject` (`plan-allocation.spec.ts:71`). Keep `[]` in `goals.reject` and add no `total` entry of more than 5 Goals | story Notes, the files named                                                                |
| R6  | How are 100 repeated `goalId` keys parsed?                    | The app sets no `query parser` (none in `apps/api/src`); Express 5.3.0 is installed, whose default is the simple parser (Node `querystring`). Not verified at runtime: the AC-3 e2e with 100 IDs (about 4 KB of query string) proves they reach the DTO as a 100-item array           | `node_modules/.pnpm/express@5.3.0`                                                          |
| R7  | Body size of a 100-Goal plan?                                 | About 7 KB of JSON; no `bodyParser` limit is configured in `apps/api/src`, the default applies (Express 5 / body-parser 2.4: 100 KB)                                                                                                                                                  | `node_modules/.pnpm/body-parser@2.4.0`                                                      |
| R8  | Authorization, Workspace scoping, concurrency, refusal order? | Unchanged (NFR-002, NFR-003, D-06-14): only the count bound moves, unless Q1 batches the reads                                                                                                                                                                                        | module map `focus` row                                                                      |
| R9  | Does Planned Attention per Goal or the total change?          | No: 1–100 each, total ≤ 100; `plannedAttention` and `total` vector sets keep their entries                                                                                                                                                                                            | BR-019, D-06-37, story AC-5                                                                 |

## Questions for the human

### Q1 [nfr] — blocking

- **Question:** With up to 100 Goals, the confirm and the save run one `refOf` query per Goal, then `lockForPlan` runs one `FOR SHARE` query per Project and one per Goal — about 200–300 sequential queries in a transaction that already holds the week lock; Expected Attention runs one `refOf` per Goal (about 100). Batch them in this story?
- **Why it matters:** `apps/api/AGENTS.md` → Data access ("none per item of a list") and root §5.2 → Performance; the story Notes ask SPECIFICATION for it. Batching changes the `goals` and `projects` application contracts (`GoalReferences`, `ProjectReferences`, two repositories), so the story is no longer "module `focus`" only; Contributions also call `lockForNew`/`lockForExisting` (single Goal, not touched).
- **Options:** (a) batch in this story: a `refsOf` for many Goals (one read, then the 404/403 of the first unknown or foreign Goal in request order, ADR-011, as today), and `lockForPlan` locking the distinct Projects in one `… WHERE id = ANY(…) ORDER BY id FOR SHARE`, then the Goals in one such statement (same order: Projects before Goals, ascending ID), with the existing race int-specs as proof; (b) a separate api story before US-06-26-web; (c) keep per-Goal queries (bounded at 100).
- **Recommended:** (a) — the story itself raises the bound twentyfold, and the lock order and refusal order stay as they are; the risk stays `normal` (no migration, no authorization change), but the PLANNING Changes list names the `goals` and `projects` files.

### Q2 [acceptance] — non-blocking

- **Question:** AC-2 and AC-3 ask for "6 or 100" Goals over HTTP. Seed 100 Goals in one e2e per endpoint (confirm, save, Expected), or prove 100 once per endpoint and leave 6 to the DTO unit tests?
- **Why it matters:** root §5.2 → Tests: each case once, at the lowest level; 100 Goals need 100 seeded rows per e2e.
- **Recommended:** 100 over HTTP for confirm, save and Expected (it proves R6, the query string, and the query count of Q1 end to end); 6 and 101 only in the DTO and domain unit tests through the vectors and `planLimitsRefusalOf`; 0 stays where it is.

## Needs an ADR

None.

## Drift

- `D-06-10` ("1–5 Goals") and `D-06-15` ("1–5 Goal IDs", "more than 5") predate D46; BR-019 (D46) and D-06-37 win: 1–100. Their codes and fieldErrors placement still bind.
- `D-06-34` ("1–5 Goals"): D-06-37 replaces the count; its one-function rule stands.
