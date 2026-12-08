---
artifact_type: review
story: US-04-16-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T22:39:31Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-16-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/implementation.md, version: 2 }
verdict: PASS
---

# US-04-16-api — Review

## Verdict

PASS: every check passes, every AC has a passing test, the three test repairs are technical only,
and the diff follows spec Domain rules steps 1–5 and the plan; no finding blocks.

## Checks

Diff: `git diff 28a663e -- apps packages infra .github` (17 files, no untracked files).

| Command                                          | Exit | Result                                                                                                       |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                     | 0    | Postgres + Mailpit up                                                                                        |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                    |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                                 |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (build included); api lint 0 warnings, 0 errors; api unit 115 files / 2508 tests; web 426 / 7539 |
| `pnpm --filter @archipelago/api test:int`        | 0    | 63 files, 629 passed                                                                                         |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 37 files, 802 passed (incl. `openapi` drift check)                                                           |
| plan Checks: `openapi:generate`                  | —    | not re-run (would write the tree); drift covered by `test/openapi.e2e-spec.ts` in the e2e run                |

Test file hashes: 5 of 8 match `tests.md`. The 3 that differ are exactly the `implementation.md`
→ Test repairs: reverting each listed edit in a copy (and running the repo's Prettier on it)
reproduces the `tests.md` SHA-256 byte for byte, so nothing else changed and no expectation moved.

## AC coverage

| AC       | Test                                                                                                                                                                                                                               | Passing |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1     | e2e `contributions-create` "AC-1: answers 200 … current version and no requestId", "AC-1: two simultaneous first requests …"; int race (d); repository int taken key → `null`, tx usable; unit reload path                         | yes     |
| AC-2     | e2e "AC-2: other values or another Goal … unchanged", "AC-2: another requestId with the same values is 201 and a second row"                                                                                                       | yes     |
| AC-3     | e2e "AC-3: the same requestId in another Workspace …"; repository int `findByRequestId` other-Workspace key → `null`                                                                                                               | yes     |
| AC-4     | e2e "AC-4: a repeat is not refused …" (finalized week, Goal archived / Completed, Project archived, future date, unknown / foreign `goalId`, no `app.weeks` row, `400`, `401`); int race (d) finalized week; unit "no gate/create" | yes     |
| AC-5     | unit + int `goal-references` `refOf` (archived / Completed / archived Project, answers under another tx's `FOR UPDATE`, `404` / `403`)                                                                                             | yes     |
| contract | e2e `openapi` `createContribution` `200` → `ContributionResponseDto`; `openapi.json`, `types.gen.ts` regenerated, not hand-edited                                                                                                  | yes     |

## Findings

Previous round (v1, all non-blocking): N1 resolved (comparators added, lint 0 warnings); N2
resolved (`ownedGoal` shared, `lock` keeps `findById` → `assertWorkspaceResource` → `lockOfChild`
→ `findForShare`); N3 kept by the human's decision; N4 unchanged (below).

| #   | Severity     | Part        | File:line                                    | Finding                                                                                                                                                                                                      | Fix         |
| --- | ------------ | ----------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| N4  | non-blocking | Correctness | `…/create-contribution.race.int-spec.ts:223` | The simultaneous case may take the lookup path rather than `ON CONFLICT`; the conflict path is still proven deterministically by the repository int (taken key → `null`, tx usable) and the unit reload case | None needed |

Boundaries and security hold: `contributions` reaches `goals` only via `goals/contracts`
(`GoalReferences.refOf`), raw SQL stays in `infrastructure/` on `app` only; lookup, gate, insert
and reload share one `UnitOfWork.run` with no retry (pattern 01); `DO NOTHING` avoids the `P2010`
catch of pattern 06 so the tx is never aborted. The lookup is scoped by the `workspaceId` from
`CallerWorkspace.of`, `refOf` runs `assertWorkspaceResource` (pattern 08, NFR-002, ADR-011).
`requestId` is never returned or logged; no log call added; no secret. Controller: per-call
`201`/`200` via `@Res({ passthrough: true })`, `toApiError` unchanged (pattern 07); `express`
types are a declared dependency (`@types/express`) and already imported elsewhere in `src`.

## Promote

- **P1** `apps/api/docs/patterns/01-unit-of-work.md`, new bullet after the "payload-free state transition" bullet:
  > A create keyed by a client `requestId` (ADR-016 §3) first looks the row up by `(workspace_id, request_id)` in its Unit of Work; found → `200` with the stored row before any refusal, nothing compared (D-04-24). Otherwise it runs its checks and inserts with `ON CONFLICT (workspace_id, request_id) DO NOTHING RETURNING …`; no row back means a concurrent first request won: re-read in the same `tx` and answer `200`, a miss throws. No `P2010` catch, no retry. The controller sets `201`/`200` per call with `@Res({ passthrough: true })` (US-04-16-api).
- **P2** `apps/api/docs/api-patterns.md` §4: remove the "Repeated mutations" row (all three parts now delivered: target-state success, `requestId` column and index, repeat of a create) and add to the Decided list: `repeated mutations ([ADR-016](../../../docs/adr/ADR-016-idempotent-mutations.md), §1)`.
- **P3** `docs/architecture/module-map.md` line 22, the full `contributions` row:
  `| \`contributions\` | Contributions (delivered: Create \`POST /contributions\` with a stored \`requestId\` and its repeat — the row found by \`(workspace_id, request_id)\` before any refusal answers \`200\`, ADR-016 §3, D-04-24; \`ContributionGate\` in \`application/\`, the lock-check-write step — future date, \`weeks\` \`assertOpen\`, \`goals\` \`lockForNew\`/\`lockForExisting\`, then the caller's write in one transaction — that Edit and Delete reuse, D-04-12; List, Edit, Delete: later EPIC-04 stories) | delivered | EPIC-04 | ADR-011, ADR-012, ADR-014, ADR-016, D-04-12, D-04-24 |`
- **P4** `docs/architecture/module-map.md` line 33, the `GoalReferences` bullet: before its closing period append
  `; \`refOf\` returns a stored Contribution's Goal \`{ goalId, projectId }\` with no lock and no lifecycle or date check, still through \`assertWorkspaceResource\` (US-04-16-api)`.

## For the human

- No manual checks in `tests.md`; nothing to do before accepting.
- Look at: `create-contribution.ts` (lookup → gate → insert → reload) and the `ON CONFLICT` insert in `prisma-contribution-repository.ts`.
- Residual risk accepted by the spec (Open points): a concurrent second request passes the gate before its insert conflicts; a week finalized in that window still gives it a refusal; no retry (ADR-016 §6).
- Follow-up: ADR-016 §3 "Deleted meanwhile" is untested until Delete (US-04-08-api), which should add the e2e case. Web stories calling Create (US-04-04-web, US-04-12-web) treat `200` like `201` (D-04-24).
