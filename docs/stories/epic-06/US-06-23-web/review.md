---
artifact_type: review
story: US-06-23-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T14:44:49Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-23-web — Review

## Verdict

PASS — rerun on implementation v2: F1 and F2 are fixed, every check passes, every AC is covered, no blocking finding.

## Checks

Base `e6c8eaa`; all from the repo root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web lint: 3 warnings, all in files outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22/22 files, 379/379 tests |
| `node scripts/pattern-check.mjs e6c8eaa` | 0 | 0 lines (8 files changed) |
| Test hashes vs `tests.md` | — | 14/14 match; the one changed file outside the table (`route.int-spec.ts`) is a recorded test repair (below) |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-banner.spec.tsx` (en/uk banner, no id), `goal-view-state.spec.ts` (`bannerKind` rows), `goal-state-actions.spec.tsx` (no action; re-read cases), `goal-details.spec.tsx` (page en/uk), `use-goal-state.spec.tsx` (`hasRestore` focus) | yes |
| AC-2 | `goal-details.spec.tsx` "keeps the order banner and a disabled Restore Goal…"; existing both-archived cases | yes |
| AC-3 | `goal-table/index.spec.tsx` "shows the en / uk Archived badge beside the Project…" | yes |
| AC-4 | `lib/api/get-goal.spec.ts` (`isGoalReadBody`, `getGoal` true/false/missing/null/"true"/1) | yes (unit); int-spec read-backs green after F1 |

## Findings

Previous round:

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `app/api/goals/[id]/route.int-spec.ts`: only `nestGoal` gains `archivedWithProject: false`; listed under `implementation.md` → Test repairs; mock shape only, no expectation, case or assertion changed; `test:int` 379/379 |
| F2 | resolved | `UseGoalStateArgs` (with `hasRestore`) now in `features/goals/types.ts`, imported by the hook (§8); pattern-check clean |

New findings: none. The v2 diff touches only the two files above beyond v1; the rest of the
v1 assessment holds: `GoalRead`-only field and its body check (C2), `bannerKind` readings,
`hasRestore` gating Restore Goal and the focus check, en/uk key, reuse of `Banner tone="warning"`
and the `icon-link` link (§9), no new BFF route, request or Next.js API (Framework: nothing new to
check). Security: server-side read only, no tokens, logging or session change.

## Promote

- **P1** — `docs/architecture/module-map.md`, web row `goals`: before "; later Goals pages" insert:
  "; Goal Details reads the api's `archivedWithProject` (`GoalRead` only, a missing or non-boolean
  value is a load Error): a Goal archived with its Project gets the Project archived banner saying
  Restore Project brings it back and no header action, one archived on its own before it keeps the
  order banner and the disabled Restore Goal; the web infers neither (US-06-23-web, D43)". Status
  stays `delivered`.

No pattern topic to promote.

## For the human

- The `project-archived` kind (Goal active, Project archived) stays though D43 makes it
  unreachable (spec C3); a later cleanup can remove it with its texts and tests.
- `tests.md` skipped `test:int` on a wrong premise (F1); the implementor's repair is the only
  test change outside the hash table.
- No deferred manual checks in `tests.md`.
