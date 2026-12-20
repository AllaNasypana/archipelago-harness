---
artifact_type: test_report
story: US-06-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T13:49:58Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-22-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
---

# US-06-22-web — Tests

Paths are under `apps/web/`. One row per file; cases are in the plan's AC → test matrix.

## Tests

| AC | Test file | Test name (group) | Level |
| --- | --- | --- | --- |
| AC-1, AC-2 | src/features/projects/utils/project-archive-impact-lines.spec.ts | Goals / weeks lines, en + uk, 0/1/2/3/5, `null` for 0 | unit |
| AC-1..AC-5 | src/features/projects/components/project-details-gate/archive-project-dialog.spec.tsx | content, loading, read failure + Try again, actions, busy (read answered first) | component, update |
| AC-1, AC-4 | src/features/projects/requests/get-project-archive-impact.spec.ts | URL encoded, 200 shapes, bad `goalCount`/weeks, 401 handler, 403/404/500, throw | unit |
| AC-1, AC-4 | src/features/projects/hooks/use-project-archive-impact.spec.tsx | loading → ready, both lines, closed, retry, key per Project | hook |
| AC-3, AC-4, AC-7 | src/hooks/use-impact-read.spec.tsx | states, session_ended, reopen, retry + focus, `meta.pageReread`, re-read triggers in ready / failed / loading | hook |
| AC-7 | src/components/layout/page-reread-listener/use-page-reread.spec.tsx | invalidate call with predicate (2 existing cases updated); opt-out query unfetched, unmarked | unit, update |
| AC-7 | src/components/layout/page-reread-listener/mark-active-queries.spec.ts | `isPageRereadQuery` true / true / true / false | unit |
| AC-5, AC-6, AC-7 | src/features/projects/components/project-details-gate/project-state-actions.spec.tsx | URL-routed `fetch`; read lines, archive POST by URL, failure keeps lines, no re-read after failed Archive, focus re-read while ready / failed, Restore sends no read | component, update |
| AC-7 | src/features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx | page re-read while ready / failed (2 new cases, listener mounted) | component, update |
| AC-7 | src/features/goals/components/goal-details-gate/complete-goal-dialog.spec.tsx | same, Mark as Completed | component, update |
| Strings | src/features/i18n/utils/messages.spec.ts | `common.impact.*` moved; `weeklyFocus`, `keepsStatuses`, `goals.details.impact` gone; `goals` / `weeks` plurals en + uk | unit, update |
| BFF | src/lib/api/get-project-archive-impact.spec.ts | path, Bearer, no-store, timeout, codes kept, bad body → unexpected | unit |
| BFF | src/app/api/focus/impact/project-archive/[projectId]/route.spec.ts | 200 + no-store, failures, throw → 500, params id | route |
| AC-3, AC-4 | src/components/ui/impact-loading-line/index.spec.tsx, src/components/ui/impact-error/index.spec.tsx | status text en/uk; Banner, Try again, loading keeps focus, click | component |
| (fixture) | src/test/fixtures/project-archive-impact.ts | expected lines from the spec's Strings tables, not from `en.json` | fixture |

Not changed, pass on the shared code (plan Impact): `use-goal-impact.spec.tsx` (no text read from the moved keys, so no setup change), `use-project-state.spec.tsx` (the hook mounts no dialog and reads nothing; its Archive cases need no read), `goal-state-actions.spec.tsx`, `goal-table`, `project-goals-gate.spec.tsx`, `intl-scan.spec.ts`.

## Stubs

Each exports the planned signature and throws `not implemented` (a `void` per parameter keeps lint quiet):

- `src/types/impact-read.ts` (types only, real), `src/hooks/use-impact-read.ts`
- `src/features/projects/requests/get-project-archive-impact.ts`, `.../utils/project-archive-impact-lines.ts`, `.../hooks/use-project-archive-impact.ts`
- `src/components/ui/impact-loading-line/index.tsx`, `src/components/ui/impact-error/index.tsx`
- `src/lib/api/get-project-archive-impact.ts` (`server-only`), `src/app/api/focus/impact/project-archive/[projectId]/route.ts`
- `isPageRereadQuery` added to `src/components/layout/page-reread-listener/mark-active-queries.ts` (not yet used by `markActiveQueries`)
- `ProjectArchiveImpact` type added to `src/features/projects/types.ts` (real)

`ArchiveProjectDialog` is not stubbed: its specs pass `projectId`, which the dialog ignores until implemented.

## Red run

`pnpm exec vitest run` (apps/web, whole suite, after `prisma:generate`): exit 1, 182 failed, 13153 passed, 15 files failing, all of them listed here; `component-folders.spec.ts` and `server-entries.spec.ts` stay green with the stubs.

| File | Failing | Where it fails |
| --- | --- | --- |
| src/hooks/use-impact-read.spec.tsx | 17 | stub call, `not implemented` |
| src/lib/api/get-project-archive-impact.spec.ts | 27 | stub call, `not implemented` |
| src/features/i18n/utils/messages.spec.ts | 10 | expected text/key → undefined (en.json, uk.json unchanged) |
| src/features/projects/requests/get-project-archive-impact.spec.ts | 21 | stub call, `not implemented` |
| src/features/projects/hooks/use-project-archive-impact.spec.tsx | 6 | stub call, `not implemented` |
| src/features/projects/utils/project-archive-impact-lines.spec.ts | 18 | stub call, `not implemented` |
| src/components/layout/page-reread-listener/mark-active-queries.spec.ts | 4 | stub call, `not implemented` |
| src/components/layout/page-reread-listener/use-page-reread.spec.tsx | 9 | 5 updated cases (4 triggers, 1 poll): `invalidate` called with `undefined`, not the predicate; 4 opt-out cases: opted-out query fetched |
| src/components/ui/impact-error/index.spec.tsx | 4 | stub call, `not implemented` |
| src/components/ui/impact-loading-line/index.spec.tsx | 2 | stub call, `not implemented` |
| src/features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx | 2 | AC-7: read count after window `focus`, expected 1 → received 2 |
| src/features/goals/components/goal-details-gate/complete-goal-dialog.spec.tsx | 2 | AC-7: read count after window `focus`, expected 1 → received 2 |
| src/features/projects/components/project-details-gate/archive-project-dialog.spec.tsx | 40 | old dialog: no read, four old bullets, no loading / alert / Try again |
| src/features/projects/components/project-details-gate/project-state-actions.spec.tsx | 7 | old dialog: no impact read, so the confirm / lines / reads assertions |
| src/app/api/focus/impact/project-archive/[projectId]/route.spec.ts | 13 | stub call, `not implemented` |

Updated existing tests that fail like new ones: the `invalidate` expectation of `use-page-reread.spec.tsx` ("re-reads once on %s" x4, "re-reads once, as on return"); in `project-state-actions.spec.tsx` the two "keeps the dialog open with the %s alert and a usable confirm after a failure" cases (the read lines stay); in `messages.spec.ts` "drops the Weekly Focus bullet…".

## Green on entry

Guards that describe behavior the code already has; they must stay green:

- `archive-project-dialog.spec.tsx`: "shows the Project name as stored", "renders nothing while closed", "confirms once ready: a click and Enter call onConfirm", "asks to close on Cancel", "opens with Cancel outline and the confirm the one default action, no icon", "shows no alert while the read works", the busy group (3), all unchanged in expectation.
- `project-state-actions.spec.tsx`: "sends no impact read on Restore, only the restore POST" (AC-6; passes because no read exists yet, and must keep passing); the 'opens the dialog' / 'closes on %s' cases now assert only writes.
- `use-impact-read.spec.tsx`: none (all 17 red at the stub).
- Existing Goal dialog and `use-goal-impact` cases pass unchanged (plan Impact).

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-4 | In a real browser, en then uk, at 320 px: open an Active Project, block `/api/focus/impact/project-archive/*` (devtools offline or request blocking), press Archive; Tab through the dialog | Alert with Try again below the list, visible focus ring on every control, Tab order Try again → Cancel → Archive Project (aria-disabled), no horizontal page scroll; unblock, Try again → lines show, focus on Cancel | Browser and version; pass / fail per step, en and uk |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| src/components/layout/page-reread-listener/use-page-reread.spec.tsx | 0c36705d5f12b5743742f4b864dd97c11bf13f4ba47a787305c0686a41c65ba9 |
| src/components/layout/page-reread-listener/mark-active-queries.spec.ts | e8d26a2e8dc3af3717493f055a2a5d011521ddb927381907e33624dadd166d13 |
| src/components/ui/impact-error/index.spec.tsx | 4ecf2e9b6fdfa5879c75b3bc405eac270d000ec02f84407333551ce72290a1b4 |
| src/components/ui/impact-loading-line/index.spec.tsx | 057e17417d987e1d86266cfe6c28d2aa76cb95da3d7cba64fb55bbac92a3c12f |
| src/features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx | 18403236242361979b16610ad4adda9364c9e244353d194b5416bc8bc08caa2c |
| src/features/goals/components/goal-details-gate/complete-goal-dialog.spec.tsx | 82bff6eb1b3f4c77d6d53b43b8cd4411c3d0991a10c42bd63db5ac85cf8d5aea |
| src/features/i18n/utils/messages.spec.ts | 97174ee4b55397474a5b44118f7679d7c7edb9d65b2863dc838bbe3b2c840df6 |
| src/features/projects/components/project-details-gate/archive-project-dialog.spec.tsx | afe37bc4086e5cb8ecf704f4cc190dd4209fc9ecadc86a9ccfcba062fe9f3d5d |
| src/features/projects/components/project-details-gate/project-state-actions.spec.tsx | 3fea58f1a20ed98e5f9a5ce5e98810e49fb18695110639fbfee2122aed523db3 |
| src/features/projects/hooks/use-project-archive-impact.spec.tsx | 3605d477b50d7653f9abff41bf30db195a954bf50a39b32fad32fb952f96abec |
| src/features/projects/requests/get-project-archive-impact.spec.ts | 95330a033c82985c7bf201aff836e1dec523fbcb30334072d74bcefed1ec3644 |
| src/features/projects/utils/project-archive-impact-lines.spec.ts | 3b973c1b1af145a5bdd54fbd668e607964745ba07ef9d06d5e13da1f85e79a59 |
| src/hooks/use-impact-read.spec.tsx | 1efb1909512ed62a15d0a2bb5716f80f95a4d51d10bb4686f51168ae54c0f77c |
| src/lib/api/get-project-archive-impact.spec.ts | 73678d46976f5e89831119591c2bb798bbb96af298f373c071b18d89bcf56c7a |
| src/app/api/focus/impact/project-archive/[projectId]/route.spec.ts | ca8eab4da95adfd7253df11540b811c239abbe1401e981c896e7145246595281 |
| src/test/fixtures/project-archive-impact.ts | 538eefdcfe63a9e46aee8f831c7be02624510dcc467f5dbd8e7b2d04bca608f2 |
