---
artifact_type: specification_review
story: US-06-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T20:05:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-05-api — Spec review

## Verdict

PASS. Spec v2 fixes the three blocking findings of v1, and the full checklist raises no new
blocking finding. Two non-blocking points remain for the human.

## Previous findings

- **F1 (blocking): resolved.**
  - The `undefined` → `[]` clause is gone.
  - An absent key now gives `is_array` in AC-4 and in the Errors table, as in the confirm DTO
    (`focus-plans.e2e-spec.ts:216`).
  - `[]` → `array_min_size` is a DTO-only case.
  - The DTO unit and e2e cases use `toContain`.
- **F2 (blocking): resolved.**
  - A lone string is now lower-cased.
  - A DTO unit case (one upper-case UUID → `['<lower>']`) and an e2e case (`200`, `goalId`
    lower-cased) are added.
- **F3 (blocking): resolved.** Open points now describe the Express 5 `simple` parser correctly:
  `goalId[]` and `goalId[1]` arrive as literal keys, which `whitelist_validation` refuses.
- **F4 (non-blocking): still open.** The spec keeps the separate `prioritiesOf` methods and gives
  the reason under Open points. Carried below for the human.
- **F5 (non-blocking): resolved.** The openapi row accepts `explode` true or absent, with
  `@ApiQuery` as the fallback.

## Findings

| #   | Severity     | Area       | Spec location                             | Finding                                                                                                                                      | Fix                                                                                                                                                                                                |
| --- | ------------ | ---------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | non-blocking | Boundaries | Domain rules → `goals`, `projects`        | Two new `prioritiesOf` methods (and `findPriorities`) sit beside `summariesOf` / `findSummaries`, which read the same rows without priority. | Owner's choice. Keep them narrow (the spec's choice; it leaves US-06-03-api's read untouched), or add `priority` to the summaries. Either way the dependency stays `focus` → `goals` → `projects`. |
| F6  | non-blocking | Contract   | Response `expectedAttention`; openapi e2e | The spec gives the range as "integer 1–100", but the openapi row asserts no `minimum` / `maximum`. The real minimum is 7. This is harmless.  | Optional: the plan may publish min/max. No AC needs it.                                                                                                                                            |

## Checked

- **Coverage: OK.**
  - Story AC-1…AC-4 map to spec AC-1…AC-5. AC-6 adds `401` and `no-store`.
  - Q1–Q3 (D-06-15), A1 and every Spec checklist item are in the spec.
- **Testability: OK.**
  - Each error and edge case has its own case.
  - Vectors re-checked by hand with integer weights ×10:
    - The BR-023 example gives 50/23/27, and 27/23/50 in reverse order.
    - Three equal Goals give 34/33/33.
    - (P1,P1), (P1,P1), (P3,P3) give 43/43/14.
    - Five equal Goals give 20 each.
    - The minimum entry is 7.
- **Context: OK.**
  - Every Sources quote is met or named Out of scope.
  - Quotes opened at their source and found matching:
    - BR-023, with D3/C4 beside it.
    - FR-031.
    - WF-AC-33…35.
    - D-06-15 (decisions.md l.209). It was recorded after `context.md` v1 and is carried by the
      clarification, so there is no gap.
- **Faithfulness: OK.** The spec has no lifecycle refusal, no week and no write. It adds nothing
  beyond BR-023, D-06-07 and D-06-15.
- **Boundaries: OK.**
  - The `focus` domain function is pure.
  - The weight mapping is kept apart from `priorityFromColumn`.
  - The contracts go through `goals/contracts`, and `focus` does not touch `projects`.
  - The DTOs carry no Prisma types.
  - F4 is non-blocking.
- **Security: OK.**
  - `SessionGuard` and `CallerWorkspace.of` apply (ADR-011).
  - `refOf` runs per ID before any priority is read, and `assertWorkspaceResource` logs the `403`
    once at `warn`.
  - No Workspace ID is taken from the client.
- **Contract: OK.**
  - The openapi e2e asserts the operation, the repeated `goalId` query and the `{ items }` schemas.
  - No Shared vectors are needed (R7).
- **Design (web), Ops:** N/A.
- **Conventions: OK.** The spec follows ADR-008, ADR-011 and patterns 08 and 10.
- **Size and quality: OK.** One read, two narrow contract methods, no migration.
- **Risk: OK.** `normal`.
- **Code claims verified:**
  - `stopAtFirstError: false` and `forbidNonWhitelisted` (`common/validation-pipe.ts`).
  - The confirm DTO codes.
  - `refOf` and `summariesOf`.
  - `activeOf`.
  - The fixtures `seedGoals` and `planRowsOf`.
  - The four plan table maps.
  - `class-transformer` 0.5.1.
