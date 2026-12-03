---
artifact_type: specification_review
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:24:54Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-04-api — Specification review

## Verdict

PASS. Every story AC, clarification decision (D-03-20, C1, D-03-21, D-03-22, A1) and Spec-checklist item is covered, the AC is testable and the design follows ADR-011/013/018 and patterns 07, 08 and 10. The findings below are non-blocking: the plan should take them in.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Boundaries | Application, ports and contract → `summariesOf` | The spec calls the foreign-ID handling "consistent with `summaryOf`", but it is not. `summaryOf` loads by ID and then runs `assertWorkspaceResource`, so a foreign Project gives `403` plus a `warn` log. Pattern 08's last bullet expects that for the read beside a child. `summariesOf` filters `workspace_id` in SQL, so a foreign ID gives a plain `Error`, which is `500`. The behavior is right for a list (ADR-011 Lists and searches: never `403`; a foreign Project under a Workspace-scoped Goal is an invariant breach, A1). Only the stated reason is wrong. | Drop the "consistent with `summaryOf`" claim. State the deviation and its reason: ADR-011 Lists, invariant breach, so `500`. Then neither plan nor review "fixes" it back to `assertWorkspaceResource`. |
| F2 | non-blocking | Boundaries | Open points → module map | "The plan lists it as a change" puts `docs/architecture/module-map.md` into implementation. That file is outside `apps/api`, and its header says it is updated at the story's `HUMAN_ACCEPTANCE`. An implementor edit would be a stray change. | Make the `summariesOf` line in the module map's `projects` entry a review → Promote item for `HUMAN_ACCEPTANCE`, not a plan change. |
| F3 | non-blocking | Testability | Required tests → int | Goal names are unique only per Project (`(project_id, name_key)`), so two Goals in one Workspace can share a byte-identical name and priority. That is the only case where `id` decides (ADR-018 "Equality is not ordering"). The int tests name "equal priority" but not identical names. | Add a keyset-across-pages int case with two Goals of different Projects that have the same priority and a byte-identical name. Assert the `id` order and that no row is skipped or repeated. |
| F4 | non-blocking | Testability | AC-4, AC-6 | "Never a SQL join to `app.projects`" (AC-4) and "no query runs" (AC-6) cannot be observed by a test as worded. | Restate them as unit assertions: exactly one `summariesOf` call with the page's unique `projectId`s, and the repository fake not called on a `400`. Leave the absence of a join to REVIEW. |
| F5 | non-blocking | Size/quality | Request DTO → note on value sets | "Reuse of the existing status type": no status constant exists. `'active' \| 'completed'` is written inline in `GoalView` and `GoalResponseDto`, and `goals/domain/` holds only `errors.ts`. | The plan creates `GOAL_STATUSES` (and `GOAL_VIEWS`) in `goals/domain/`, and the DTO, port and tests use them. |
| F6 | non-blocking | Size/quality | Request DTO → `limit` row | The `limit` row has no `@IsOptional`, but the param can be absent (default 100 in the controller, as in `ListProjectsQueryDto`). | Add `@IsOptional` to the `limit` rule. |
| F7 | non-blocking | Boundaries | Request DTO → `digitsToNumber` | Copying the helper into `goals` is allowed, because only `contracts/` crosses modules. But `apps/api/AGENTS.md` allows a `common/` abstraction once it has two concrete uses, and this is the second. | The plan decides between copying the helper and moving it to `src/common/` (a localized change to `list-projects.query.dto.ts`). Either is acceptable. Record the choice. |

## Checked

- **Coverage:** OK. Story AC-1–5 map to spec AC-1–7. D-03-20 → AC-6, C1 → AC-4 + contract, D-03-21 → AC-1, D-03-22 → AC-4, A1 → `500` row. Every Spec-checklist item is present.
- **Testability:** OK except F3 and F4. Error and edge cases have their own ACs (AC-5, AC-6, AC-7).
- **Context:** OK. I opened these sources to verify quotes: BRD FR-017 and D14, epic §3.1 (parameters, approved behavior, D14 paragraph), ADR-011 (Lists and searches, A single resource by ID, References in a request, Logging, Tests) and `decisions.md` D-03-20, D-03-21 and D-03-22. The quotes match their sources, and no binding rule is missing from the packet. BR-009, NFR-010 and ADR-006 are named Out of scope with a reason.
- **Faithfulness:** OK. The wire names `view` (epic §3.1) and priority `P1`–`P3` (as in `GoalResponseDto`, D-03-15) are the spec's choice, as the story Notes and the clarification allow. Neither contradicts a quoted rule.
- **Boundaries:** OK except F1, F2 and F7. Only `contracts/` crosses modules, the direction stays `goals` → `projects`, there is no join to `app.projects` (D-02-02), no Prisma types in DTOs, `$queryRaw` lives in `goals/infrastructure/`, and only the `app` schema is used.
- **Security:** OK. `SessionGuard` gives `401`. The Workspace comes from `CallerWorkspace` inside the Unit of Work, every query filters `workspace_id`, foreign data gives an empty page with no `403`, and nothing is logged.
- **Contract:** OK. No web form mirrors these rules. The web sends only normalized values (D-03-20), so no ADR-004 vector set is needed. The OpenAPI `listGoals` and the regenerated client are required.
- **Design (web):** N/A (api story).
- **Ops (ops):** N/A (api story).
- **Conventions:** OK. Only Accepted ADRs are used (005, 008, 011, 012, 013, 018), plus pattern-10 precedent. Nothing new is invented.
- **Size and quality:** OK except F5 and F6. Still one small read across two modules, with no speculative options. The open point letting `summariesOf` return a Map or an array is harmless.
- **Risk:** OK. The story's `normal` is raised to `high` per C1 (it spans `goals` and the `projects` contract), which matches the invocation's `risk: high`.
