---
artifact_type: implementation_plan
story: US-03-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T19:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
---

# US-03-06-web — Plan

## Approach

Edit Goal is Edit Project applied to Goals (spec Summary). Each new file mirrors its `projects` twin (BFF route, `lib/api` call, request, outcome mapper, form hook, gate, form, fallback). Three existing pieces are generalized, not copied: `GoalFields` (a `project` prop picks the Create Select + Progress or the Edit text), `goalResolver` (takes the schema) and the stale-edit hook (moved to `src/hooks`, used by two features, pattern 08). `Goal` gains `version`; the gate redirects when `!isGoalEditable`. The origin is two fixed destinations (list from the filter schema, else Details). No new library, ADR, token or query: Details and the List are server reads (ADR-019). Paths below are under `apps/web/src/`; `F/` = `features/goals/`.

## Changes

Order: types → schemas/utils → request → hooks → components → route → BFF. Each row: file, what, AC.

1. `lib/api/get-goal.ts` (modify): `Goal.version: number`; `isGoalBody` checks integer ≥ 1; `getGoal` copies it. AC-3
2. `lib/api/list-goals.ts` (modify): `toGoal` copies `version`. AC-3
3. `lib/api/update-goal.ts` (create, `server-only`): `updateGoal(id: string, data: UpdateGoalRequestDto): Promise<Result<{ id: string }>>`; codes and field mapping per spec "Components"; twin of `update-project.ts`. AC-2–4
4. `F/constants.ts`, `F/types.ts` (modify): `UPDATE_GOAL_FIELDS`, `GOAL_VERSION_MAX`; `UpdateGoalField`, `UpdateGoalFormInput`, `UpdateGoalValues`, `UpdateGoalFieldErrors`, `UpdateGoalOutcome`, `EditGoalReturnTarget` (spec "Components", last row).
5. `F/schemas/update-goal-schema.ts` (create): `updateGoalSchema`, `updateGoalRequestSchema`. AC-2
6. `F/schemas/edit-goal-return-schema.ts` (create): `editGoalReturnSchema`, `from` enum `list`, `.catch(undefined)`. AC-2, AC-5
7. `F/utils/edit-goal-return-target.ts` (create): `editGoalReturnTarget(locale, goalId, query): EditGoalReturnTarget`. AC-2
8. `F/utils/edit-goal-href.ts` (create): `editGoalHref(locale, id, filters: GoalListFilters): string`, built on `goalListHref` plus `from=list`; no second key list. AC-1
9. `F/utils/goal-view-state.ts` (modify): `isGoalEditable(goal: Goal): boolean`. AC-1, AC-4
10. `F/utils/goal-resolver.ts` (modify): `createGoalResolver` → `goalResolver(schema, readDeadline)`; `use-create-goal-form.ts` passes `createGoalSchema` (one line). AC-2
11. `F/utils/parse-update-goal-body.ts` (create): `parseUpdateGoalBody(json)`, twin of `parse-update-project-body.ts`. AC-2
12. `F/utils/to-update-goal-outcome.ts` (create): `toUpdateGoalOutcome(error: BffError): UpdateGoalOutcome`. AC-2–4
13. `F/requests/patch-update-goal.ts` (create): `patchUpdateGoal(id, values & { version }, redirectIfEnded): Promise<UpdateGoalOutcome>`. AC-2–4
14. `hooks/use-stale-edit.ts` + spec (create = move of `features/projects/hooks/use-edit-project.ts` + spec): `useEditProject` → `useStaleEdit(version?)`, behavior and cases unchanged; old files deleted. AC-3
15. `features/projects/components/edit-project.tsx` (modify): import `useStaleEdit` only.
16. `F/hooks/use-edit-goal-form.ts` (create): `useEditGoalForm({ goal, returnHref, isStale, onStale, onSubmitStart })`, twin of `use-edit-project-form.ts` with `goalResolver(updateGoalSchema, readDeadline)` and the Deadline ref of `use-create-goal-form.ts`. AC-2–5
17. `F/components/goal-fields.tsx` (modify): prop `project: { kind: 'select'; projects; error? } | { kind: 'text'; name }`; `text` renders `GoalProjectText`, registers no `projectId`, no Progress. AC-1
18. `F/components/create-goal-form.tsx` (modify): passes the `select` kind; nothing else.
19. `F/components/goal-project-text.tsx` (create): `GoalProjectText({ name })`, mockup 13. AC-1
20. `F/components/edit-goal-form.tsx` (create): `EditGoalForm` props as the hook; twin of `edit-project-form.tsx`. AC-1, AC-2, AC-5
21. `F/components/edit-goal.tsx` (create): `EditGoal({ goal, returnTo })`; banner, card, `<EditGoalForm key={goal.version}>`, `useStaleEdit`. AC-3, AC-6
22. `F/components/edit-goal-fallback.tsx` (create): skeleton, twin of `edit-project-fallback.tsx`. AC-6
23. `F/components/edit-goal-gate.tsx` (create): `EditGoalGate({ params, searchParams })` per spec. AC-4, AC-6
24. `F/components/goal-edit-link.tsx` (create): `GoalEditLink({ locale, id })`, twin of `project-edit-link.tsx`. AC-1
25. `F/components/goal-details.tsx` (modify): `PageHeader` `actions` = `GoalEditLink` when `isGoalEditable`. AC-1
26. `F/components/goal-table.tsx`, `goal-list-gate.tsx` (modify): prop `filters: GoalListFilters`; editable row gets a `ghost` `icon` `ButtonLink` (`Pencil`, `aria-label` `goals.list.edit`) to `editGoalHref`, visible at every width. AC-1
27. `features/i18n/messages/en.json`, `uk.json` (modify): spec "Strings" keys. Errors reuse `errors.calendar_date`, `errors.goal_name_taken` (review F2); no `goals.form` error keys. AC-2, 4, 6
28. `F/index.ts`, `F/server.ts` (modify): `EditGoalFallback`, `EditGoalGate`; `parseUpdateGoalBody`.
29. `app/[locale]/(protected)/goals/[id]/edit/page.tsx` (create): twin of `projects/[id]/edit/page.tsx` (not async, metadata, `Suspense`). AC-6
30. `app/api/goals/[id]/route.ts` (create): `PATCH = withSameOrigin(...)`, `200 { id }`, twin of `app/api/projects/[id]/route.ts`. AC-2–4

No generated file changes (`updateGoal`, `UpdateGoalRequestDto` exist in `packages/api-client`).

## Impact

- `Goal.version` breaks fixtures: add it in `get-goal`, `list-goals`, `require-goal(s)`, `require-has-any-goal`, `goal-view-state`, `goal-progress`, `goal-banner`, `goal-details`, `goal-table` specs. `GoalTable` has one consumer.
- Create Goal keeps behavior and registration order (`name`, `projectId`, `priority`, `description`, `deadline`); its specs change only for the `GoalFields` call and the resolver rename.
- Edit Project: the hook import only; the moved spec keeps its cases.
- No api, OpenAPI, ADR or shared-vector change.

## Migration (web `bff`)

None.

## Decisions

- **`GoalFields`:** one component with the discriminated `project` prop. Slots would register `projectId` after the shared fields, so Create would focus Priority before Project (RHF focuses in registration order); a split would copy the four controls. `register` is typed as the four shared fields plus optional `projectId`; no `any`.
- **Project text a11y (review F3):** `role="group"` with `aria-labelledby` (visible "Project" label) and `aria-describedby` (the hint); no ARIA name on a `<p>`. Look as mockup 13.
- **D-02-25 (review F1):** the form hook keeps `leaveFor`/`hasLeft`/sentinel as `useEditProjectForm`, so a held dialog closes and its exit is dropped; tested on `updated`, `archived`, `stale`.
- **`useStaleEdit` in `src/hooks`:** two features (pattern 08).
- **Mutation:** `useMutation(patchUpdateGoal)`, no retry, no invalidation (ADR-012, ADR-016 §6, ADR-019).
- **Next.js docs** (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`): `04-functions/redirect.md` (gate redirect, replace), `forbidden.md`, `not-found.md` (via `requireGoal`), `03-file-conventions/page.md` and `dynamic-routes.md` (non-async page, `[id]` fallback param).
- No new ADR: no project-wide convention, boundary or dependency is added.

## AC → test matrix

Format: AC · level · file: cases. Files sit next to their subject. "Hook spec" = `F/hooks/use-edit-goal-form.spec.tsx`.

- AC-1 · unit · `F/utils/goal-view-state.spec.ts`: `isGoalEditable`: active, completed, archived, project archived, both
- AC-1 · unit · `F/utils/edit-goal-href.spec.ts`: defaults → `?from=list` only; each filter; keys as `goalListHref`
- AC-1 · component · `F/components/goal-edit-link.spec.tsx`: href per locale, accessible name `en`/`uk`
- AC-1 · component · `F/components/goal-details.spec.tsx`: Edit for active, completed; none for archived, project archived, both
- AC-1 · component · `F/components/goal-table.spec.tsx`: editable row Edit named with the Goal, filtered href, not hidden at any width; none on archived rows; View unchanged
- AC-1 · component · `F/components/goal-list-gate.spec.tsx`: filters reach the table
- AC-1 · component · `F/components/goal-project-text.spec.tsx`: group named "Project", hint described, long name wraps
- AC-1 · component · `F/components/goal-fields.spec.tsx`: `text`: no select, no Progress, no `projectId`; `select` unchanged; registration order
- AC-1 · component · `F/components/edit-goal-form.spec.tsx`: four fields filled (`null` description/deadline → empty), Project text, no Progress, Tab order
- AC-2 · unit · `F/schemas/update-goal-schema.spec.ts`: `storedNameVectors`, `descriptionVectors`, `deadlineVectors` imported; request: unknown keys stripped, absent/`null` ok, `""` deadline rejected, version 0 / 2147483648 / 1.5 / `"1"`
- AC-2 · unit · `F/utils/goal-resolver.spec.ts`: `badInput` → `calendar_date` for both schemas; empty = no deadline
- AC-2 · unit · `F/utils/parse-update-goal-body.spec.ts`: valid; unknown path → no `fieldErrors`; bad `version`; known field errors
- AC-2 · unit · `F/utils/to-update-goal-outcome.spec.ts`: `validation_failed`, `goal_name_taken`; unknown field → `unexpected`; `stale_write`; archived codes + cause; unknown code
- AC-2 · unit · `F/utils/edit-goal-return-target.spec.ts`: list + filters; junk filters normalized; absent, other `from`, array → Details; no query value in a path
- AC-2 · unit · `F/schemas/edit-goal-return-schema.spec.ts`: `list`, other, array, absent
- AC-2 · unit · `F/requests/patch-update-goal.spec.ts`: 200 → `updated`; 401 session codes → `session_ended`; other 401 → `unexpected`; mapped codes; network error never rejects
- AC-2 · unit · `lib/api/update-goal.spec.ts`: 200 → `{ id }`; each expected code; name taken → `fieldErrors.name`; malformed body; timeout; one call
- AC-2 · route · `app/api/goals/[id]/route.spec.ts`: same-origin; bad body → 400; five keys forwarded; `200 { id }`; session failure; throw → unexpected
- AC-2 · route · `app/api/goals/[id]/route.int-spec.ts`: seeded session, stubbed `fetch`: bearer sent, `401` ends session, no token in response
- AC-2 · component · Hook spec: `updated` → replace to `returnHref`, no toast; errors on submit, button enabled, edit clears error; partly typed Deadline; name taken under Name; timeout/5xx/403/404 → toast, values kept, one call; unchanged Save submits
- AC-3 · unit · `lib/api/get-goal.spec.ts`, `list-goals.spec.ts`: `version` carried; missing, 0, non-integer → `unexpectedFailure`
- AC-3 · hook · `hooks/use-stale-edit.spec.tsx` (moved): existing cases
- AC-3 · component · `F/components/edit-goal.spec.tsx`: `stale`: banner above form, remount with new values and `version`, Save locked until re-read ends; same `version` → banner gone, `errors.unexpected`
- AC-3 · component · Hook spec: `stale` drops sentinel, calls `onStale`; no new version re-arms the guard; Back during re-read leaves silently (D-02-26)
- AC-4 · component · Hook spec: `goal_archived` / `project_archived` → `warning` toast with cause text, replace to Details even from a list origin
- AC-4 · component · `F/components/edit-goal-gate.spec.tsx`: archived Goal, Goal of archived Project → `redirect(Details, replace)`, no toast; editable → form
- AC-5 · component · Hook spec: changed Name/Priority/Description/Deadline → dialog; unchanged, just saved → none; Cancel, back link no question; held dialog closes and exit dropped on `updated`, `archived`, `stale` (D-02-25); session end silent (D-02-24)
- AC-5 · component · `F/components/edit-goal-form.spec.tsx`: Enter: Name → next, Priority → Description, Description adds a line, Deadline → submit button; Ctrl/Cmd+Enter submits; modified click on Cancel ignored
- AC-6 · component · `F/components/edit-goal-gate.spec.tsx`: read failure → `GoalLoadError` with Try again; unknown/malformed id → `notFound()`; other Workspace → `forbidden()`; session redirect
- AC-6 · component · `F/components/edit-goal-fallback.spec.tsx`: skeleton, heading, `sr-only` loading text
- AC-6 · unit · existing i18n messages parity spec: new keys in `en` and `uk`
- AC-2, 5, 6 · manual · `tests.md` row (steps: spec "Open points"): Real browser: partly typed Deadline → `calendar_date` on Save, no guard question on a Goal without Deadline; Enter and Ctrl/Cmd+Enter; 320 px form and list row actions. Evidence: screenshots at 320 px and of the error, notes

## Checks

Beyond the baseline (`pnpm lint`, `typecheck`, `test`, `build`, `format:check`):

- `pnpm --filter @archipelago/web prisma:generate` first; `pnpm --filter @archipelago/web test:int` (the new `route.int-spec.ts`; needs `pnpm db:up` and `apps/web/.env`).
- `src/features/server-entries.spec.ts` passes.
- Create Goal, Edit Project and Goals List specs stay green with no assertion changed (fixtures, signature and moved-import edits only).
- The manual row is a **Before accepting** item for the human if no real browser is available.
