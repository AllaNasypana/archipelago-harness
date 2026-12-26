---
artifact_type: review
story: US-08-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T11:50:47Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-08-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-08-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-08-api — Review

## Verdict

PASS — all checks pass, every AC has a passing test, and the review found one non-blocking point.

## Checks

Run from the repository root, one after the other.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up`; `prisma:generate` (api, web) | 0 | database up, both clients generated |
| `pnpm format:check` | 0 | all matched files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (8 from the cache); api 3993 tests, web 14318 tests; api lint 0 warnings |
| `pnpm --filter @archipelago/api test:int` | 0 | 108 files, 1121 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 64 files, 1496 tests passed |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | hashes of `openapi.json` and `src/generated` unchanged |
| `grep -rn "workflows/" apps/api/src/modules` | 1 | no match, as expected |
| `node scripts/pattern-check.mjs 650002e` | 0 | 0 lines to fix |
| SHA-256 of the 10 files in `tests.md` | — | all equal; no test repair, none recorded |

Web lint prints warnings in files this story does not touch.

## AC coverage

INT = `week-finalization.int-spec.ts`, E2E = `reflections-week-finalize.e2e-spec.ts`, OAPI = `openapi.e2e-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | E2E: overview item, no other row changed, body not read, only the caller's week, `401` first; INT: time read under the lock; OAPI: contract | yes |
| AC-2 | E2E: five refused weeks, and a finalized week before the first one; `reviewable-week.spec.ts` | yes |
| AC-3 | E2E: bare week with an older one pending, then the older one | yes |
| AC-4 | E2E: repeat; INT: two at once, with and without a week row; OAPI: exact set of writing operations | yes |
| AC-5 | INT: failure after the real mark, with and without a week row, then a successful call; E2E: `500` stores nothing | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/workflows/week-finalization/week-finalization.int-spec.ts:21-22, 26` | `ReviewableWeek`, `WeekFinalization` and `CallerWorkspace` are imported from `application/`, though `contracts/` publishes them. Pattern 01's contracts-only rule is read as governing the workflow module; int specs wire real adapters by hand, and accepted ones import the same way (`save-week-answers.race.int-spec.ts`) | Optional: import them from `contracts/` when US-08-09-api edits the file |

What the code answers for the one write:

| Question | Answer in the code |
| --- | --- |
| Two calls at once | The insert or `FOR UPDATE` makes the second wait. The `SELECT` is a separate statement, so under `READ COMMITTED` it sees the committed time and `mark` is skipped |
| Retry | `lock` gives the stored time; no row is written, so the revision stays |
| Against a mutation of the week | It holds `FOR SHARE` on the same row, so one waits for the other. The finalizer explicitly locks one row, so no lock cycle was found |
| Another Workspace | Not addressable; both statements filter by the `workspaceId` from `CallerWorkspace` |
| A state the UI never sends | `ReviewableWeek` runs before the lock, so a refusal creates no row |
| Failure halfway | One Unit of Work; a created week row and the mark roll back together |

## Promote

No new pattern. Rows to change at acceptance:

**P1** — `docs/architecture/module-map.md`, Workflows, replace the `week-finalization` row:

```markdown
| `week-finalization` | Finalize a past week (`POST /reflections/weeks/{week}/finalize`): in one Unit of Work `ReviewableWeek.of` (`reflections` contract, before any week row is created), then `WeekFinalization.lock` and, only for an open week, `WeekFinalization.mark` (`weeks` contract); the only writer of the finalized state; `reflections` writes nothing, the saved answers row is the finalized Reflection; a repeat or a concurrent second call answers the first time and writes nothing; the workflow reads no clock (US-08-08-api) | delivered | EPIC-08 | BR-028, BR-029, ADR-014, ADR-016, D-08-15, D-08-16 |
```

**P2** — same file, `weeks` row, replace `EPIC-08 adds "mark finalized")` with:

```markdown
`WeekFinalization.lock` / `mark` in the contract, used only by `week-finalization`: `lock` creates a missing week row, locks it `FOR UPDATE` and gives the stored time or `null`; `mark`, only after `null` in the same `tx`, reads `Clock` under that lock, stores the time and returns it; nothing clears it (US-08-08-api))
```

**P3** — same file, backend `reflections` row, replace `exports nothing; depends on` with:

```markdown
`contracts/` publishes `ReviewableWeek`, `WeekNotReviewableError`, `WeekReviewParamsDto`, `PastWeekResponseDto` and `PastWeekItem` for `week-finalization`, US-08-08-api; depends on
```

and `finalization comes with later EPIC-08 stories)` with:

```markdown
finalizing is the workflow `week-finalization`, and this module writes nothing in it (D-08-16))
```

**P4** — `apps/api/docs/api-patterns.md` §4, ADR-014 row, replace `mark finalized: EPIC-08` with:

```markdown
mark finalized (`WeekFinalization`, only for the workflow `week-finalization`): done (US-08-08-api)
```

## For the human

- **Look at:** `finalize-week.ts` (order of the steps) and `prisma-week-repository.ts` (the two
  statements of the lock, and the insert now shared with `lockShared`).
- **Residual risk:** until US-08-09-api, a call finalizes for good whatever is stored, without a check
  that the user reviewed it. This is decided (C2, D-08-01); no web story may call it before then.
- **Later stories:** races with Contributions, progress, plan and answers (US-08-09-api), the kept
  review (US-08-10-api), the other modules on a really finalized week (US-08-11-api).
- **Your choice:** ADR-014 → Finalization still says the workflow "stores the finalized Reflection".
  D-08-16 gives that its meaning; a dated note in the ADR would keep a later reader from adding a
  second write. ADR-014 stays in the "in part" table: "validates the review" comes with US-08-09-api.
