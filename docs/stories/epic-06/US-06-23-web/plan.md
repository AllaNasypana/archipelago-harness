---
artifact_type: implementation_plan
story: US-06-23-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T14:33:04Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
---

# US-06-23-web — Plan

## Approach

`getGoal` already rebuilds the read body field by field: it gains the required boolean
`archivedWithProject` (AC-4). `bannerKind` takes the new field and returns a fourth kind,
`archived-with-project`, which `GoalBanner` renders with the existing warning `Banner` and
`projectLink` and one new text key. `GoalStateActions` drops Restore Goal for that Goal, so the header
wrapper is empty (`empty:hidden`, delivered); the hook gets `hasRestore` so the focus goes to the
title when a re-read removes Restore. The Goals List needs a test only (spec R1). No new file, route,
class or request.

## Changes

| #   | File (modify)                                   | What and why                                                                                                                                                                                                                         | AC       |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| 1   | `src/lib/api/get-goal.ts`                       | `GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue' \| 'archivedWithProject'>`; `isGoalReadBody` also needs `typeof archivedWithProject === 'boolean'`; `getGoal` copies the field into `data`. `Goal` / `isGoalBody` unchanged   | AC-4     |
| 2   | `src/features/goals/types.ts`                   | `BannerKind` gains `'archived-with-project'`                                                                                                                                                                                         | AC-1     |
| 3   | `src/features/goals/utils/goal-view-state.ts`   | `bannerKind(goal: Pick<GoalRead, 'archived' \| 'archivedWithProject' \| 'project'>): BannerKind \| null`, rows per spec "readings"; import `GoalRead` type. Other helpers keep `Goal`                                                | AC-1, 2  |
| 4   | `.../goal-details-gate/goal-banner.tsx`         | prop `goal` typed as the same Pick; new kind renders `Banner tone="warning"` with `projectArchivedTitle` (`{project}`), `archivedWithProjectText`, `action={projectLink}`, no `id`; `both-archived` and `project-archived` unchanged | AC-1, 2  |
| 5   | `.../goal-details-gate/goal-state-actions.tsx`  | prop `archivedWithProject: boolean`; `hasRestore = archived && !archivedWithProject` gates the Restore Goal button (disabled/described as delivered) and is passed to `useGoalState`                                                 | AC-1, 2  |
| 6   | `src/features/goals/hooks/use-goal-state.ts`    | args gain `hasRestore: boolean`; `stillOffered` is `hasRestore` for `restore` (was `archived`); `hasRestore` joins the effect deps. Archive / Complete branches untouched                                                            | UI state |
| 7   | `.../goal-details-gate/goal-details.tsx`        | pass `archivedWithProject={goal.archivedWithProject}` to `GoalStateActions`; `GoalBanner` already receives `goal`                                                                                                                    | AC-1     |
| 8   | `src/features/i18n/messages/en.json`, `uk.json` | add `goals.details.archivedWithProjectText` (texts in spec "Strings"), next to `projectArchivedText`; reuse `projectArchivedTitle`, `goToProject`                                                                                    | AC-1     |

Order: 1 → 2 → 3 → 4/5/6 → 7 → 8.

## Impact

- Required field on `GoalRead` breaks typecheck of fixtures typed `GoalRead`; each gains
  `archivedWithProject: false` (setup only, no expectation changes): `goal-details.spec.tsx` (`active`),
  `goal-details-can-update.spec.tsx`, `edit-goal-gate/index.spec.tsx`,
  `contributions/.../goal-contributions-gate.spec.tsx`, `contributions/utils/to-goal-contribution-form.spec.ts`,
  `contributions/utils/goal-add-state.spec.ts`. Bodies that pass through `isGoalReadBody` need it too (a
  body without it is now `unexpected`): `lib/api/get-goal.spec.ts` (base body),
  `features/goals/utils/require-goal.spec.ts`, `goal-details-gate/index.spec.tsx`,
  `app/api/goals/[id]/route.int-spec.ts` (line ~52). TEST_FIRST checks each (typed or not) and adds the field.
- `goal-banner.spec.tsx` (`goal`) and `goal-view-state.spec.ts` (`base`/`make`) retype to `GoalRead` and carry the field
  (excess-property error otherwise). `goal-state-actions.spec.tsx` `View` gains optional `archivedWithProject`
  (default false) and passes it. `hooks/use-goal-state.spec.tsx` `Props` gain `hasRestore`, which
  `renderState`/`show` derive from `archived` unless given (spec-review F1).
- Edit gate and Contributions adapters use `GoalRead` but ignore the field: no behavior change (C2).
- Behavior kept: `both-archived` banner id, disabled Restore Goal, `project-archived` kind, Goals List code.

## Patterns

| §   | Topic                | How the plan follows it                                                                                           |
| --- | -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler       | no memo / callback added; `hasRestore` is a plain derived value: #5, #6                                           |
| 07  | BFF errors           | no route, mapping or refusal code; `project_archived` toasts as delivered (D-06-28): none                         |
| 08  | File roles           | type → `types.ts`, rule → `utils/goal-view-state.ts`, view → component, focus rule → hook; no new file: #2–#7     |
| 09  | Styles               | reuse `Banner tone="warning"` and `icon-link` link as the sibling kinds; no new class set: #4                     |
| 09a | Interactive elements | Restore button removed, not hidden; focus goes to the page title via `focusPageTitle` when removed by re-read: #6 |
| 10  | Localization         | one key in `en` and `uk`, parity test; Project name via `formatMessage`, not translated: #4, #8                   |
| 12  | Tests                | Testing Library by role/name; existing fixtures changed for setup only; no copied spec text beyond strings        |

## Migration

None (no Prisma, no `bff` schema, no regeneration: `archivedWithProject` is already in `packages/api-client`).

## Decisions

- No new library, Next.js API, file convention or flag: Server/Client split unchanged
  (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`).
- `archivedWithProject` stays off `Goal`/`isGoalBody` and is not pair-checked against `archived` (spec C2).
- Spec-review F2: keep `hasRestore` and its test (the focus target of a rare path is stated, one arg).

## AC → test matrix

| AC       | Test level | Test file                                                                               | Cases (incl. boundaries)                                                                                                                                                                                               |
| -------- | ---------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1     | component  | `features/goals/components/goal-details-gate/goal-banner.spec.tsx`                      | en/uk: one `alert`, `h2` with Project name, C1 text, link to `/<locale>/projects/p-7`, no `status`, no button; no `GOAL_BANNER_ID` element                                                                             |
| AC-1     | unit       | `features/goals/utils/goal-view-state.spec.ts`                                          | `bannerKind` per readings row: (T,T,T) with-project, (T,T,F) both, (T,F,T/F) archived, (F,T,*) project-archived, (F,F) null; Active, Completed                                                                         |
| AC-1     | component  | `.../goal-details-gate/goal-state-actions.spec.tsx`                                     | archived + projectArchived + archivedWithProject: no button at all                                                                                                                                                     |
| AC-1     | component  | `.../goal-details-gate/goal-details.spec.tsx`                                           | en/uk: no button, no Edit link, empty `empty:hidden` wrapper, C1 text, both Archived badges                                                                                                                            |
| UI state | component  | `.../goal-details-gate/goal-state-actions.spec.tsx`                                     | Archive / Complete / Reopen answered 409 `project_archived`, re-read to AC-1 view: no dialog, no button, title focused, delivered toast; Restore `500`, re-read to AC-1 view: title focused, `errors.unexpected` toast |
| UI state | hook       | `features/goals/hooks/use-goal-state.spec.tsx`                                          | Restore `unexpected`, `archived` stays true, `hasRestore` goes false: title focused; existing Restore cases pass with `hasRestore` = `archived`                                                                        |
| AC-2     | component  | existing `goal-details.spec.tsx`, `goal-state-actions.spec.tsx`, `goal-banner.spec.tsx` | both-archived cases pass with `archivedWithProject: false`: banner id, disabled focusable Restore Goal described by it, press makes no call (no `update`: expectations unchanged)                                      |
| AC-3     | component  | `features/goals/components/goal-table/index.spec.tsx`                                   | `view: 'archived'`, archived Goal of an archived Project, en/uk: `badge-neutral` "Archived"/"Архівний" in the Project cell, no Edit link                                                                               |
| AC-4     | unit       | `lib/api/get-goal.spec.ts`                                                              | `isGoalReadBody`: missing, null, `'true'`, `1` rejected; `true`/`false` accepted; `getGoal` returns the field from a 200 body, `unexpected` without it                                                                 |
| Strings  | unit       | existing `features/i18n/utils/messages.spec.ts`                                         | en/uk key parity with the new key (no `update`)                                                                                                                                                                        |

No `update` rows: no existing expectation changes, only fixtures (Impact). No deferred manual checks.

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then `pnpm turbo run lint typecheck test --filter=@archipelago/web`
- `pnpm --filter @archipelago/web test:int -- "src/app/api/goals/\[id\]"` (needs DB and `apps/web/.env`) for the fixture edit.
- `pnpm format:check`; `node scripts/pattern-check.mjs --gate`.
