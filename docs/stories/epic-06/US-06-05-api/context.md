---
artifact_type: context
story: US-06-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T19:23:35Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: e174ed16e969 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 54463d5df395 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: 6a676eeca699 }
---

# US-06-05-api — Context

## Story in one line

A protected read in `focus` that takes the Goals of a draft or plan in their order and answers
the Expected Attention of each: BR-023 weights from the **current** Project and Goal priorities,
whole percents by largest remainder summing to 100, ties to the earlier Goal. It stores nothing,
and no saved version changes when a priority changes. The web asks for it and never computes it
(D-06-07).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Expected Attention

> | Expected Attention | Advisory recommendation computed from priorities (40% Project / 60% Goal), normalized over selected Focus Goals; never auto-fills | Planned Attention | S6 D10, D31 |

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-023

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.
> - **Example:** Goal A (Project P1, Goal P1) → 0.4·3+0.6·3 = 3.0; Goal B (P2, P3) → 0.4·2+0.6·1 = 1.4; Goal C (P3, P2) → 0.4·1+0.6·2 = 1.6; Σ = 6.0 → 50.0 / 23.33 / 26.67 → 50 / 23 / 27.

#### BR-021 — carried draft

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

#### FR-014

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### FR-031

> - **Acceptance criteria:**
>   - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.
>   - Given a priority changes after confirmation, then recommendations update and saved versions do not.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2 decision 10

> 10. Expected Attention percentages are recommendations only; they never auto-fill the plan.

#### §2 decision 25

> 25. Expected Attention recommendations are computed from current Project and Goal priorities; changing priorities does not rewrite saved Planned Attention.

#### §2 decision 31

> 31. Normalize Expected Attention recommendations to total 100% **among selected Focus Goals**.

#### §3 Order of Focus Goals

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §3 Expected Attention

> | Expected Attention | Dynamic recommendation based on priority weighting; not an authoritative plan. |

#### §3 Priority recommendation baseline

> **Priority recommendation baseline:** Project Priority contributes 40% and Goal Priority contributes 60% to the recommendation score. Convert the agreed priority ordering to weights consistently, then normalize scores across the currently selected Focus Goals to sum to 100%. **Approved mapping (D3):** PriorityWeight P1 = 3, P2 = 2, P3 = 1; Weight(i) = 0.4 × ProjectWeight(i) + 0.6 × GoalWeight(i); Expected(i) = Weight(i) / ΣWeight × 100%, rounded to integers with the largest-remainder method so the total is exactly 100; ties are broken by Goal order in the plan. Example: weights 3.0 / 1.4 / 1.6 → 50 / 23 / 27. Expected Attention can change when priorities change, while versioned Planned Attention must not.

#### §4.1 selection

> - Allow selection of 1–5 unique Goals, each Active in an Active Project when newly selected.

#### §4.5 first bullet

> - Compute Expected Attention from current Project/Goal priorities using the approved 40%/60% weighting and normalize across selected Focus Goals to 100%; display recommendations without applying them to input values.

#### §8 EPIC-02 — priority

> - Priority changes affect live recommendations only.

#### §8 Technical recommendations — business rules, mapping

> - Keep all business rules authoritative in NestJS; Next.js BFF remains thin and holds no business authority.
> - Define and test priority score mapping, rounding, timezone conversion, and snapshot serialization before implementation.

#### §9 Priority changed after confirmation

> | Priority changed after confirmation | Update recommendation only, never stored plan snapshot. |

#### WF-AC-33…35

> - **WF-AC-33:** Expected Attention uses current Project and Goal Priorities, with 40%/60% weighting, normalized to 100% across selected Focus Goals.
> - **WF-AC-34:** Recommendations never automatically populate Planned Attention.
> - **WF-AC-35:** Priority changes do not modify saved plan snapshots.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-019

> | PRJ-BR-019 | Changing Project Priority affects current attention recommendations, but does not rewrite saved Weekly Plan versions. |

#### PRJ-AC-021

> - **PRJ-AC-021:** Priority changes update current recommendations without rewriting stored Weekly Plan versions.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.4 Weekly Focus — priority

> - Goal Priority updates can affect current recommendations but must not rewrite saved Weekly Focus plan versions.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §7 EPIC-06

> | EPIC-06 — Weekly Focus Planning | Progress may inform goal-completion analytics, but does not change focus selection, Expected Attention or saved Weekly Plan versions. |

### docs/stories/epic-02/decisions.md

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-07

> - **Decision:** Proposed placement. Expected (BR-023) is a business rule, so only the api
>   computes it (root AGENTS.md §3.2; apps/web AGENTS → Web code principles). The web asks the api
>   for the Goals of the current draft in their order whenever the selection or the order changes,
>   and shows the answer; it never computes, rounds or caches its own result. The exact read is
>   settled at the SPECIFICATION of US-06-05-api.

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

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

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — single resource

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

#### Decision — references, logging

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.
> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource
>   type and ID (ADR-007); it is a signal of a bug or of probing.

### docs/design/README.md

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint. Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it below 100%, and Edit Plan as an `outline`
>   button in the heading row; no Expected column.

## Existing code

| What                                                                                                                                                                                                                                                       | Where                                                                                                                                                                                  | Use                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `FocusController` (`getWeekPlanningState`, `getWeeklyPlan`, `listEligibleGoals`, `confirmWeeklyPlan`), `NO_STORE`, `SESSION_CODES`, `toApiError` (`WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`) | `apps/api/src/modules/focus/presentation/focus.controller.ts`                                                                                                                          | add the Expected read here; reuse the header, the session text and the `404`/`403` mapping                                                    |
| `MIN_FOCUS_GOALS` 1, `MAX_FOCUS_GOALS` 5, `planTotalsOf`                                                                                                                                                                                                   | `focus/domain/weekly-plan.ts`                                                                                                                                                          | reuse the count limits; the Expected rule is a new pure function in `focus/domain/` (no NestJS, no Prisma)                                    |
| `PlanGoalDto.goalId` (lower-cased, `@IsUUID`), `ArrayUnique(goalIdOf)`, `ArrayMinSize`/`ArrayMaxSize`                                                                                                                                                      | `focus/presentation/confirm-weekly-plan.request.dto.ts`                                                                                                                                | precedent for the 1–5 and no-duplicate checks (D-06-10); no query-array DTO exists in the repo yet                                            |
| `GoalReferences.refOf({ goalId, caller }, tx)`                                                                                                                                                                                                             | `goals/application/goal-references.ts` (exported from `goals/contracts`)                                                                                                               | ADR-011 per Goal: `404`/`403` before anything else; no lock                                                                                   |
| `GoalReferences.summariesOf` → `GoalSummary` `{ id, name, archived, completed, project { id, name, archived } }`                                                                                                                                           | same                                                                                                                                                                                   | **no priority**; a missing or foreign ID throws a plain `Error` (`500`), so it cannot take user-supplied IDs without `refOf` first            |
| `GoalReferences.eligibleForPlan`, `ProjectReferences.activeOf` (carry `priority`)                                                                                                                                                                          | `goals/…/goal-references.ts`, `projects/application/project-references.ts`                                                                                                             | carry priority but drop Completed/archived Goals and archived Projects; not a read by ID                                                      |
| `ProjectReferences.summariesOf` `{ id, name, archived }`                                                                                                                                                                                                   | `projects/application/project-references.ts`                                                                                                                                           | no priority                                                                                                                                   |
| **Gap:** no contract reads the current Goal priority and its Project's priority for given Goal IDs                                                                                                                                                         | `goals/contracts`, `projects/contracts`                                                                                                                                                | the spec names the contract method (a new one, or `priority` added to the summaries); dependency `focus` → `goals` → `projects` stays one way |
| `Priority` `P1`–`P3`, `priorityFromColumn` (stored 1/2/3, D-02-06)                                                                                                                                                                                         | `apps/api/src/common/priority.ts`                                                                                                                                                      | the BR-023 weight mapping P1=3, P2=2, P3=1 is a `focus` domain rule, not this column mapping                                                  |
| `CallerWorkspace.of`, `UnitOfWork.run`                                                                                                                                                                                                                     | used by `focus/application/get-weekly-plan.ts`                                                                                                                                         | resolve the caller's Workspace; one read transaction (ADR-011, pattern 08)                                                                    |
| `{ items }` aggregate without cursor (`GET /goals/counts`)                                                                                                                                                                                                 | pattern 10; `goals/presentation/goal-counts.response.dto.ts`                                                                                                                           | shape for a bounded, keyed answer (not an ADR-013 list)                                                                                       |
| Dependency `US-06-03-api`                                                                                                                                                                                                                                  | `GET /focus/plans/{week}` (`WeeklyPlanResponseDto`, rows without priority or Expected), `GET /focus/eligible-goals` (`EligibleGoalResponseDto` with `priority` and `project.priority`) | the plan read does not carry Expected (README Confirmed view); the web form reads Expected from this story's endpoint                         |
| Test helpers                                                                                                                                                                                                                                               | `createUserWithWorkspace`, `insertProject`, `insertGoal`, `seedGoals`, `goal-references-fakes.ts`, `weekly-plan-fixtures.ts`, `ConfirmFirstPlan`                                       | seed priorities, a confirmed plan, then change a priority (AC-3)                                                                              |

## Answered by the repository

| #   | Question                                         | Answer                                                                                                                                                        | Source                                                                                |
| --- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| R1  | Where does Expected live?                        | `focus` computes it; the web only shows the answer, never rounds or caches                                                                                    | D-06-07, D-06-03, epic §8 Technical recommendations, story Notes                      |
| R2  | Which priorities?                                | The current Project and Goal priority at the moment of the read; nothing is stored, so no version or snapshot can change                                      | BR-023, FR-014, FR-031, WF-AC-35, decision 25, D-06-03 (a version stores no priority) |
| R3  | What breaks a tie?                               | The order of the Goals as sent (the draft's order; D41: the order of the plan)                                                                                | BR-023, D41, epic §3 Order, D-06-07                                                   |
| R4  | A Goal of another Workspace, or an unknown ID?   | `403 forbidden` / `404 goal_not_found` through `GoalReferences.refOf`, as the confirm does; the `403` is logged once at `warn`                                | ADR-011 references, NFR-002, `toApiError`                                             |
| R5  | Is the read tied to a week?                      | No: priorities are current and the input is the selection, so no `week` parameter, no `weeks` call, no lock, no week row                                      | BR-023, decision 25                                                                   |
| R6  | Caching?                                         | `Cache-Control: no-store`, as every `focus` read                                                                                                              | `focus.controller.ts`                                                                 |
| R7  | Shared validation vectors?                       | None: the web never computes Expected, and the count/duplicate checks are transport rules of a read                                                           | D-06-07, ADR-004                                                                      |
| R8  | Does Progress or a Contribution change Expected? | No; only priorities and the selection do                                                                                                                      | EPIC-05 §7, BR-023                                                                    |
| R9  | Is Expected shown on the confirmed view?         | No; only in the form (Create, Carry Forward, Edit, onboarding step 3)                                                                                         | README Plan form, Confirmed view                                                      |
| R10 | Floating-point weights?                          | Not a product question: the spec states exact arithmetic (e.g. weights ×10: 4·Project + 6·Goal) so the largest remainder never mis-rounds, with a test vector | epic §8 "Define and test priority score mapping, rounding"                            |

## Questions for the human

### Q1 [rules] — blocking

- **Question:** Does Expected include a selected Goal that is now Completed, archived, or of an
  archived Project?
- **Why it matters:** BR-023 normalizes "over the currently selected Focus Goals"; a carried draft
  keeps ineligible Goals until they are removed (BR-021), and Edit may retain one (BR-022). If
  they count, the read must not refuse them, and the contract must read their priority whatever
  their state (not `eligibleForPlan`).
- **Recommended:** Include every selected Goal of the caller's Workspace whatever its state, with
  its current priorities; no lifecycle refusal on this read. The approved mockup computes Expected
  over all rows of the form, ineligible ones included (`weekly-focus.js` `planForm`).

### Q2 [validation] — blocking

- **Question:** How is "no recommendation" for no Goal, more than 5, or a repeated Goal answered?
- **Why it matters:** AC-4 says only "no recommendation is given". D-06-10 makes the same shape
  rules `400 validation_failed` for plan writes but does not name this read; the story does not
  mention a repeated Goal, while epic §4.1 selects "unique Goals".
- **Recommended:** `400 validation_failed` with `fieldErrors` on the ID list: the count (`0`,
  `6+`) and a repeat (`ArrayUnique`, IDs compared lower-cased), each ID `is_uuid` — the codes of
  the confirm DTO, so the web maps one set. A foreign or unknown Goal: R4.

### Q3 [response] — non-blocking

- **Question:** Which request shape: `GET /focus/expected-attention?goalId=<a>&goalId=<b>…`
  (ordered repeated query parameter), or a `POST` with `{ goalIds: [...] }`?
- **Why it matters:** D-06-07 leaves the exact read to this spec; the order is the tie-break, so
  the shape must keep it. The repo has no array-in-query DTO yet; a `POST` for a read is not
  cacheable and reads as a write in OpenAPI.
- **Recommended:** `GET` with the repeated `goalId` parameter (at most 5 UUIDs, order kept),
  answering `200` `{ items: [{ goalId, expectedAttention }] }` in request order (pattern 10
  aggregate), `Cache-Control: no-store`.

## Needs an ADR

None.

## Drift

None. PRD §9.1 states the same formula, rounding and tie-break as BR-023.
