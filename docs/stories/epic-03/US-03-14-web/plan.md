---
artifact_type: implementation_plan
story: US-03-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-05T21:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/spec-review.md, version: 1 }
---

# US-03-14-web — Plan

## Approach

The lock is derived, not stored: `useCreateGoalForm` returns `lockedProject` (the Project of
`initialProjectId` found in `projects`, `undefined` once that id is in `refusedProjectIds`).
`CreateGoalForm` passes `project: { kind: 'text', name }` while it is set, else the existing select.
`GoalFields` stops tying Progress 0% to the select kind (new boolean `showProgress`), so a locked
Create still shows it. The id stays in `defaultValues.projectId`, so RHF (`shouldUnregister: false`)
keeps it in the submitted values with no registered control. On `project_archived` the existing flow
runs; the select then mounts (placeholder selected, no `initialId`) and a hook effect focuses it,
because `setError({shouldFocus})` cannot focus a control not yet mounted. Gate, schemas, BFF, origin
helpers and strings are untouched.

## Changes

| #   | File (create / modify)                                                 | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                | AC                |
| --- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | `apps/web/src/features/goals/hooks/use-create-goal-form.ts` (modify)   | Return `lockedProject: ProjectOption \| undefined` = `projects.find(id === initialProjectId)` unless `refusedProjectIds` includes it. Add `useEffect` keyed on "initial id is refused" that calls `form.setFocus('projectId')` (runs after the unlock render, when the select is registered). Keep `setError(..., { shouldFocus: true })` (still serves the open-select case). Nothing else changes (`hasChanges`, guard, `offeredProjects`, `cancelHref`). | AC-1, 2, 4        |
| 2   | `apps/web/src/features/goals/components/goal-fields.tsx` (modify)      | Add required prop `showProgress: boolean`; render the Progress block by it instead of `project.kind === 'select'`. Remove the now-dead `initialId` from the select variant (only #4 used it; the select's `defaultValue` becomes `''`). Fix the prop comment. `GoalProjectText` reused as is, no new prop (C1).                                                                                                                                             | AC-1              |
| 3   | `apps/web/src/features/goals/components/edit-goal-form.tsx` (modify)   | Pass `showProgress={false}` (behavior unchanged).                                                                                                                                                                                                                                                                                                                                                                                                           | AC-1 (no regress) |
| 4   | `apps/web/src/features/goals/components/create-goal-form.tsx` (modify) | Read `lockedProject` from the hook; `project` = `{ kind: 'text', name: lockedProject.name }` when set, else the select without `initialId` (a usable id is always locked, so the select never preselects). Pass `showProgress`. No new prop; a form given no `initialProjectId` (wizard, D-01-09) never locks.                                                                                                                                              | AC-1, 2, 3, 4     |

## Impact

- Untouched on purpose: `create-goal-gate.tsx` (its spec stubs `CreateGoalForm`, so it still passes
  as is; spec-review F1), `create-goal-origin.ts`, both schemas, `to-create-goal-outcome.ts`,
  `post-create-goal.ts`, `/api/goals`, `createGoalHref`, i18n messages (no new key; parity test stays).
- The locked state has no Project error slot; only `project_archived` unlocks it (spec-review F3).
  No `field_errors` for `projectId` can occur with a gate-matched UUID.
- Wizard (`onCreated`, no `initialProjectId`) and the manual select behave as before.
- `GoalFields` has two callers (`create-goal-form`, `edit-goal-form`); both are changed (#3, #4).
- Existing tests needing only setup: `create-goal-form.spec.tsx` "Cancel goes to the return target"
  (uses `ORIGIN`; if it queries the select it moves to the locked text, else unchanged),
  "opens the created Goal, not the Project" in the hook spec (no Project control; check only).
- Manual-select tests (tab order, Enter Name → Project, refusal without `initialProjectId`,
  none-left, resubmit) stay unchanged and green.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                             |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler       | No `useMemo`/`useCallback`; the lock is derived each render, the one `useEffect` only moves focus after the unlock render (#1). |
| 06  | Suspense             | Gate and its Server read unchanged; no new data fetch (#4).                                                                     |
| 07  | BFF errors           | `project_archived` stays mapped by code only; no toast, no BFF edit (#1).                                                       |
| 08  | File roles           | Lock logic in the hook, markup in components, no new file or type (`ProjectOption` already in `types.ts`): #1, #2, #4.          |
| 09  | Styles               | No new class set; `GoalProjectText` keeps `wrap-anywhere` for 320 px: #2, #4.                                                   |
| 09a | Interactive elements | The locked text has no focusable element (not a Tab stop); the select is the existing `Select` in `Field`: #2, #4.              |
| 10  | Localization         | No new string; reused keys exist in `en`/`uk`; BR-032: the name is rendered as text: #4.                                        |
| 10a | Form primitives      | `Field`, `Select`, `PriorityField` reused; error/focus via `Field` `aria-invalid` + description: #2, #4.                        |
| 12  | Tests                | Role/name queries; hook tests for the RHF default-value claim and focus; tests changed on purpose are `update` rows below.      |
| 13  | Browser navigation   | Leave guard, Cancel exemption and `hasChanges` unchanged; tests assert them on the locked form (#1).                            |

## Migration

None (no Prisma, no BFF schema).

## Decisions

- Focus after unlock: hook `useEffect` + `form.setFocus('projectId')`, not a ref in `GoalFields`
  (spec Open points 1). It keeps focus logic with the other RHF focus calls in the hook and adds no
  prop. `showProgress` is a required boolean on `GoalFields`, not optional, so no caller hides
  Progress by omission.
- No Next.js API, file convention or config flag is used or changed (no doc to cite). No new library;
  no ADR needed.

## AC → test matrix

TEST_FIRST changes the `update` rows on purpose (D-03-36; spec "Tests changed on purpose") and
records their hash. Spec-review F1/F2 applied: the gate spec is not changed; its BR-032 check for the
back link stays, and the locked-text BR-032 check goes into the form spec.

| AC         | Test level | Test file                                                                            | Cases                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | ---------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1       | component  | update `apps/web/src/features/goals/components/goal-fields.spec.tsx`                 | Progress by `showProgress` (text kind with `true` shows label/0%/hint/bar; select kind with `false` hides it; Edit-like text + `false` none); the select-kind Progress and 7-control tests pass `showProgress`; registration order tests unchanged                                                                                                                           |
| AC-1, AC-5 | component  | update `components/create-goal-form.spec.tsx` ("opens with the Project selected…")   | locked: group "Project" with name + hint `goals.edit.projectHint`, no combobox, Progress 0% shown; Project name `<b>Plan</b>` shown as text (BR-032); `uk` hint; back link/Cancel target unchanged (`returnHref`); text group has no tabbable element                                                                                                                        |
| AC-1, AC-2 | component  | update `create-goal-form.spec.tsx` (keyboard, locked)                                | new: Tab goes Name → Priority (no Project stop); Enter in Name focuses the Priority group and sends nothing (NFR-005)                                                                                                                                                                                                                                                        |
| AC-2       | component  | update `create-goal-form.spec.tsx` ("sends the preselected Project…", Cancel, leave) | one request carries the locked id with the other values, `/en/goals/<id>` opens, no toast; Ctrl/Cmd+Enter submits; the lock alone asks nothing, a changed Name asks (replaces "once another Project is chosen"); Cancel never asks                                                                                                                                           |
| AC-2       | unit       | update `hooks/use-create-goal-form.spec.tsx` (preselection group)                    | `lockedProject` equals the Project of `initialProjectId`; id sent with no registered `projectId` control (proves RHF keeps the default); "does not arm for the lock alone" without a Project change; arms for another changed field and disarms when changed back                                                                                                            |
| AC-3       | component  | `create-goal-form.spec.tsx` (manual select cases) + `create-goal-gate.spec.tsx`      | unchanged and green: no `initialProjectId` → select, placeholder; unusable ids, banner, no-project block, load error (gate stub still receives `initial`/`return`/`projects`); hook: no `initialProjectId` → `lockedProject` undefined                                                                                                                                       |
| AC-4       | unit       | update `hooks/use-create-goal-form.spec.tsx` ("refuses a preselected Project…")      | locked + 409 → `lockedProject` undefined, `offeredProjects` omits the refused id in order, `projectId` error `errors.project_archived` (`en`/`uk`), select ref focused (attach before submit), no toast, values kept; none left → `offeredProjects` `[]`, error stays; next submit with no Project → "Choose a project.", one request; with a chosen Project → created there |
| AC-4       | component  | update `create-goal-form.spec.tsx` ("refuses a preselected Project the same way")    | text replaced by the required select, placeholder selected, error under it, select focused, Name/Priority/Description/Deadline kept, no toast; back link/Cancel still the origin; none left → only the placeholder, error stays; resubmit empty refused locally, with a chosen Project creates the Goal; leaving the changed form asks                                       |
| AC-5       | component  | `goal-project-text.spec.tsx` (unchanged) + the form cases above                      | `wrap-anywhere` on the long locked name; unlocked/unusable states render only existing `en`/`uk` keys (parity test `i18n` stays green); 320 px stays a class/markup check (one column, `wrap-anywhere`), real viewport is covered by US-03-15-ops                                                                                                                            |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web typecheck`,
  `lint`, `test` (features/goals specs), and `pnpm format:check` on the changed files.
- `grep -rn "initialId" apps/web/src` returns nothing after #2/#4 (no dead prop left).
- Manual (human at HUMAN_ACCEPTANCE, non-blocking since tests cover the ACs): open Create Goal from a
  Project Details button, confirm the text Project, Tab Name → Priority, create; archive the Project in
  another tab, submit, confirm select, error and focus (evidence: screenshot).
