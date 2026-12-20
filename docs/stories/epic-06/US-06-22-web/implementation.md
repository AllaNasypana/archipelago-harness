---
artifact_type: implementation_report
story: US-06-22-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T14:03:51Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-22-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-20T14:00:31Z, from: REVIEW, key: implementation_issues }
---

# US-06-22-web — Implementation

Paths under `apps/web/src/`. Plan # = plan.md → Changes.

## Changes

| File | Change | AC | Plan # |
| --- | --- | --- | --- |
| `hooks/use-impact-read.ts` | stub replaced: shared read hook (query, retry, focus to Cancel), `meta.pageReread: false`, `refetchOnReconnect: false` | 3, 4, 7 | 7 |
| `types/impact-read.ts`, `features/goals/types.ts` | `GoalImpactOutcome` / `UseGoalImpact.state` use the shared types | 7 | 1, 2 |
| `features/goals/hooks/use-goal-impact.ts` | thin wrapper over `useImpactRead` + `goalImpactLines` | 7 | 8 |
| `components/ui/impact-loading-line`, `impact-error` | stubs replaced (moved loading line and error Banner, `common.impact.*`) | 3, 4 | 11, 12 |
| `features/goals/components/goal-details-gate/` (`goal-impact-lines`, `archive-goal-dialog`, `complete-goal-dialog`; `goal-impact-error` deleted) | use the shared parts | 7 | 13 |
| `features/i18n/messages/en.json`, `uk.json` | `archiveDialog.goals` / `.weeks` plurals; `keepsStatuses`, `weeklyFocus` removed; `goals.details.impact` → `common.impact` | 1–4 | 5 |
| `features/projects/constants.ts`, `types.ts` | `PROJECT_ARCHIVE_IMPACT_QUERY_KEY`; `UseProjectArchiveImpact` moved here from the hook stub (§8) | 1, 5 | 3, 4 |
| `features/projects/utils/project-archive-impact-lines.ts` | stub replaced | 1, 2 | 6 |
| `features/projects/requests/get-project-archive-impact.ts` | stub replaced (`goalCount` non-negative integer, weeks via `parseAffectedWeeks`) | 1, 4 | 9 |
| `lib/utils/parse-affected-weeks.ts` + `.spec.ts` | browser `AffectedWeek` + `parseAffectedWeeks` (moved from `lib/api/affected-weeks.ts`, body unchanged); spec reuses its vectors | 1, 4 | — |
| `lib/api/affected-weeks.ts` | `server-only` + re-export of the two names; its adapters and spec unchanged | — | — |
| `features/goals/requests/get-goal-impact.ts` | week loop replaced by `parseAffectedWeeks` | 7 | — |
| `features/projects/hooks/use-project-archive-impact.ts` | stub replaced | 1–4, 7 | 10 |
| `features/projects/components/project-details-gate/archive-project-dialog.tsx`, `project-state-actions.tsx` | `projectId`, read lines, loading, error + Try again, confirm `aria-disabled` until ready | 1–5 | 14, 15 |
| `components/layout/page-reread-listener/mark-active-queries.ts`, `use-page-reread.ts` | `isPageRereadQuery`; marks and invalidation skip `meta.pageReread === false` | 7 | 16, 17 |
| `lib/api/get-project-archive-impact.ts`, `app/api/focus/impact/project-archive/[projectId]/route.ts` | stubs replaced: adapter and GET route (no `withSameOrigin`, `no-store`) | 1, 4 | 18, 19 |

No stub is left (`rg "not implemented"` over the story files: none). AC-6: Archive/Restore code untouched; the Restore specs pass.

## Deviations from the plan

- F1 (REVIEW): `parseAffectedWeeks` moved to `lib/utils`, `lib/api/affected-weeks.ts` (US-06-21-web) reduced to a re-export; not in the plan.
- `UseProjectArchiveImpact` lives in `features/projects/types.ts`, not in the hook file the stub put it in: `pattern-check` (§8, types in `types.ts`) flagged it. No behavior change.

## Green run

| Command | Result |
| --- | --- |
| `pnpm exec vitest run` on `lib/utils/parse-affected-weeks`, `lib/api`, `features/goals`, `features/projects` | exit 0; 205 files, 5202 passed |
| `node scripts/pattern-check.mjs` and `--gate` | nothing found; 0 lines to fix |
| `pnpm exec prettier --write` on the 6 changed files | exit 0 |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` (final) | exit 0; 5 tasks successful; 712 files, 13348 passed; lint 0 errors, 3 warnings, none in a story file (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |

The run before the final one exited 1; its output was cut before the failing name, the rerun with no edit in between passed (likely a timing-sensitive test under load).

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `components/layout/page-reread-listener/mark-active-queries.spec.ts` | the `queryWith` helper types its key as `readonly unknown[]` (a local `const queryKey`) | `tsc` rejected `Query<…, string[]>` as an `isPageRereadQuery(query: Query)` argument; same query, same expectations |

## Notes for review

- D-06-33: the opt-out is the query `meta`; `refetchOnReconnect: false` closes TanStack's own `online` refetch (spec UI states). `useImpactRead` stays mounted with `enabled: isOpen`, `gcTime: 0`, so each opening reads again (AC-3).
- The impact key `['project-archive-impact', id]` is outside `['projects']` and the Goals List key, so a failed Archive does not re-read it (spec Query key).
- Next.js docs for the route handler: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`, `dynamic-routes.md`; the route mirrors `goal-archive/[goalId]/route.ts`.
- Deferred manual check (AC-4 keyboard / 320 px): left to the epic's pass, per `tests.md`.
- Promotion candidate at HUMAN_ACCEPTANCE: `meta: { pageReread: false }` into pattern 13; `module-map.md` rows naming `useGoalImpact`.

## Feedback addressed

| Finding | What changed |
| --- | --- |
| F1 | One browser util `lib/utils/parse-affected-weeks.ts` (`AffectedWeek`, `parseAffectedWeeks`, moved from `lib/api/affected-weeks.ts` so the loop exists once; that file keeps `server-only` and re-exports). Both `get-project-archive-impact.ts` and `get-goal-impact.ts` call it; their own checks (`goalCount`; `kind`/`staysInCurrentWeek`) stay. New spec `parse-affected-weeks.spec.ts`; existing specs unchanged and passing. |
| F2 | `goalsLine` is `formatPlural(locale, goals, goalCount)` directly; the outer `formatMessage` is gone. |
