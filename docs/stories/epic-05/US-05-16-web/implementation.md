---
artifact_type: implementation_report
story: US-05-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T20:05:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-16-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
---

# US-05-16-web — Implementation report

Paths under `apps/web/src/`; `L/` = `components/layout/page-reread-listener/`.

## Changes

| File                                  | Change                                                                                  | AC              |
| ------------------------------------- | --------------------------------------------------------------------------------------- | --------------- |
| `lib/utils/is-revision.ts`            | stub filled: `^[0-9]+$` string check                                                    | AC-6, AC-7      |
| `L/revision-baseline.ts`              | `nextBaseline`, the Baseline table                                                      | AC-1–AC-4       |
| `L/get-revision.ts`                   | `fetch` of the BFF; every failure → `null`; no redirect, log                            | AC-7            |
| `L/network-online.ts`                 | `online`/`offline` store                                                                | AC-5            |
| `L/use-revision-poll.ts` (new)        | 5 s interval keyed on visible+online; one in flight; answer dropped when the run ended  | AC-5, AC-7      |
| `L/use-page-reread.ts`                | `startReread`, `startPoll`, baseline ref; reset on a started return trigger and `added` | AC-1–AC-5, AC-7 |
| `lib/api/get-workspace-revision.ts`   | adapter as `get-today.ts`; `isRevision` on the 200 body                                 | AC-6            |
| `app/api/workspace/revision/route.ts` | `GET` as `weeks/today`: 200 + `no-store`, else `bffErrorResponse`                       | AC-6            |

All stubs of `tests.md` are removed. No string, style or api change.

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/web exec vitest run`: exit 0, 600 files, 10824 passed, 0 failed.
- `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int`: exit 0, 21 files, 347 passed (7 of `route.int-spec.ts`).
- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: 5 of 5 tasks successful. Lint: 3 warnings, all in files this story did not touch.
- `node scripts/pattern-check.mjs --gate`: 0 lines. `pnpm format:check`: clean.
- Not run: `pnpm --filter @archipelago/web build`.
- Test file SHA-256 of every file of `tests.md` is unchanged.

## Test repairs

None.

## Notes for review

- Deferred manual checks of `tests.md` are left for US-05-20-ops.
- Open points 1 and 5 of the spec stand: the browser `fetch` has no timeout (a stalled poll keeps the in-flight guard), and the blind windows are accepted.
- A poll-started re-read never resets the baseline (AC-1); a dropped return trigger leaves it (AC-2, AC-4).
