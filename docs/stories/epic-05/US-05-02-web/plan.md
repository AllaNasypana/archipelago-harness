---
artifact_type: implementation_plan
story: US-05-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T17:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-02-web — Plan

Paths are under `apps/web/src/`. `gate/` = `features/goals/components/goal-details-gate/`. Fields, strings, markup and the save sequence are in spec.md (Design); rows point to it.

## Approach

One local `FormDialog` owner (`UpdateProgressDialog`) wraps `GoalProgress` and `GoalProgressHistory` in `GoalDetails`, so both triggers open one dialog and the form mounts per opening (as `GoalContributionDialog`). All state is in `useUpdateProgressForm`, reusing `useUnsavedChangesGuard`, `useLeaveGuard`, `useSessionEndedRedirect` and `useFormDialogValue` (`openerRef`, `forgetOpener`). The save uses a BFF route and `lib/api` adapter copied from the `updateGoal` pair; only `401 session_*` is expected, everything else is `unexpected` (spec C1). The mutation's `onSettled` returns the invalidations, so `mutateAsync` resolves after the history refetch and the empty-history opener is forgotten before `close()` (focus to `main h1`, C2). The slider is a native range input: no library.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/utils/description-length.ts` (modify) | Add `NOTE_MAX = 500` beside `DESCRIPTION_MAX` (two features: pattern 08). | AC-2 |
| 2 | `features/contributions/constants.ts` (modify) | Remove `NOTE_MAX`. | AC-2 |
| 3 | `features/contributions/` `schemas/contribution-form-schema.ts`, `components/contribution-form-view/index.tsx`, `hooks/use-contribution-form.ts`, `hooks/use-edit-contribution-form.ts` (modify) | Import `NOTE_MAX` from `@/lib/utils/description-length`. | AC-2 |
| 4 | `features/goals/types.ts` (modify) | `UpdateGoalProgressBody { progress: number \| string; note: string \| null; version: number }`; `UpdateGoalProgressOutcome` (`updated`, `session_ended`, `unexpected`); `UpdateProgressGoal { id; name; projectName; progress; version }`. | AC-3, 4, 6 |
| 5 | `features/goals/utils/goal-view-state.ts` (modify) | `canUpdateGoalProgress(goal: Goal): boolean` = Active and `isGoalEditable`. | AC-1 |
| 6 | `features/goals/utils/parse-progress-text.ts` (create) | `parseProgressText(text: string): number \| null` per spec (`^\d{1,3}$`, ≤ 100). | AC-2, 5 |
| 7 | `features/goals/schemas/update-goal-progress-schema.ts` (create) | `updateGoalProgressRequestSchema` per spec; `version` uses `GOAL_VERSION_MAX`. | AC-6 |
| 8 | `features/goals/utils/parse-update-goal-progress-body.ts` (create) | `parseUpdateGoalProgressBody(json: unknown)` → `{ ok: true; data: { progress: number; note: string \| null; version: number } } \| { ok: false; error: BffError }`; error always `{ code: 'validation_failed' }`, no `fieldErrors`. | AC-6 |
| 9 | `features/goals/server.ts` (modify) | Export `parseUpdateGoalProgressBody` (route imports through `server.ts`). | AC-6 |
| 10 | `features/goals/requests/patch-update-goal-progress.ts` (create) | `patchUpdateGoalProgress(id: string, body: UpdateGoalProgressBody, redirectIfEnded: (body: unknown) => boolean): Promise<UpdateGoalProgressOutcome>`; as `patch-update-goal.ts`: `200` → `updated`, accepted `401` → `session_ended`, else `unexpected`; never rejects. | AC-3, 4 |
| 11 | `features/i18n/messages/en.json`, `uk.json` (modify) | Keys `goals.details.updateProgress`, `goals.details.progressDialog.*` (spec Strings), both files. | AC-1–5 |
| 12 | `features/goals/hooks/use-update-progress-form.ts` (create) | `useUpdateProgressForm(goal: UpdateProgressGoal)` → the object in spec Hooks. `useForm` (`progress` text, `note`), no resolver; opening `id`/`progress`/`version` in `useState` initializers (R9). `sliderValue` is state, set by `register('progress', { onChange })` when the text parses and by `handleSliderChange`. `onSettled` skips `session_ended`, else `startTransition(router.refresh)` and returns both invalidations (events key of the Goal, `GOAL_LIST_QUERY_KEY`). `hasChanges`, ref lock, `updated` / `unexpected` / `session_ended` branches, `handleCancel`, `handleDismiss = () => request(close)` per spec Form and save. | AC-2–5 |
| 13 | `gate/update-progress-form.tsx` (create, client) | `UpdateProgressForm({ goal }: { goal: UpdateProgressGoal })`: UI only, one hook call, markup of spec Components (Goal group, range + `Input` + `%`, `DescriptionField`, destructive `Banner`, `.form-actions`). | AC-2–5 |
| 14 | `gate/update-progress-dialog.tsx` (create, client) | `UpdateProgressDialog({ goal, children }: { goal: UpdateProgressGoal; children: ReactNode })`: `FormDialog` around `children`, then a part reading `useFormDialog().isOpen` that mounts the form per opening. | AC-2 |
| 15 | `gate/update-progress-trigger.tsx` (create, client) | `UpdateProgressTrigger({ isEmptyHistory }: { isEmptyHistory?: boolean })`: `FormDialogTrigger asChild` + `Button`; section `outline` `w-full xs:w-auto`; empty history `default` + `data-empty-history`. | AC-1 |
| 16 | `styles/components.css` (modify) | `.section-heading-row` (`flex flex-wrap items-center justify-between gap-3`), one use (#17). | AC-1 |
| 17 | `gate/goal-progress.tsx` (modify, server) | Heading row `.section-heading-row` with the h2 and optional `action?: ReactNode`. | AC-1 |
| 18 | `gate/goal-progress-history.tsx` (modify) | Optional `emptyAction?: ReactNode` → `StateBlock` `action` in the `none` view. | AC-1 |
| 19 | `gate/goal-details.tsx` (modify) | Wrap both sections in `UpdateProgressDialog`; when `canUpdateGoalProgress(goal)` pass `<UpdateProgressTrigger />` as `action` and `<UpdateProgressTrigger isEmptyHistory />` as `emptyAction`; otherwise none. | AC-1 |
| 20 | `lib/api/update-goal-progress.ts` (create, server-only) | `updateGoalProgress(id: string, dto: UpdateGoalProgressRequestDto): Promise<Result<{ id: string }>>`; template `update-goal.ts`; `expected` only `401 session_invalid` / `session_expired`, `fields: []`; `200` checked with `isGoalBody`. | AC-6 |
| 21 | `app/api/goals/[id]/progress/route.ts` (create) | `PATCH = withSameOrigin(…)` as `app/api/goals/[id]/route.ts`: parse (#8) → `400` with no NestJS call; `updateGoalProgress`; `200 { id }`; else `sessionFailureResponse`; throw → `bffErrorResponse(unexpectedFailure)`. | AC-6 |

Work order: 1–3, 4–10, 11, 12, 13–15, 16–19, 20–21. Reused unchanged: `FormDialog*`, `Button`, `Input`, `DescriptionField`, `Banner`, `ProgressBar`.

## Impact

- **Existing tests, expectation changes** (matrix `update` rows): three cases of `gate/goal-details.spec.tsx` named in spec Tests, which now also find Update Progress.
- **Setup only:** `goal-details.spec.tsx` needs `next/navigation` `useRouter` mocked for the new hook if it is not (see `use-goal-state.spec.tsx`); a `QueryClientProvider` is there already (history query). `goal-progress.spec.tsx` and `goal-progress-history.spec.tsx` render without the new optional props and stay valid.
- **Unchanged:** `useGoalState` and the lifecycle flows, the history query key, the generated client (`UpdateGoalProgressRequestDto` exists), hints, banners, lock lines.
- **Open point carried:** a retry after a commit that went unseen gets `409` → banner while the page shows the saved value, until US-05-03-web (spec Open points).
- Spec-review: no findings. Not planned: validation messages and Save disabled (US-05-06-web), `409`/`422` states (US-05-03-web), `requestId`.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No `useMemo`/`useCallback`/`memo`; refs only in handlers, `sliderValue` is state: #12, #13 |
| 3 | Dialogs | Local-state `FormDialog`, one owner above both triggers, no route, form mounts per opening: #14, #15, #19 |
| 6 | Suspense | No new read; Goal re-read by `router.refresh()` in `startTransition`: #12 |
| 7 | BFF errors | NestJS mapped once in `lib/api`; client maps every non-2xx but a session end to `unexpected`: #10, #20, #21 |
| 8 | File roles | types → utils/schemas → requests → hook → UI → BFF; UI files only render; route via `server.ts`; shared `NOTE_MAX` in `lib/utils`: #1–#3, #9, #12–#15, #21 |
| 9 | Styles | One new class, used once (`.section-heading-row`); slider classes in the form only; `readonly-field`, `field-group`, `form-actions`, `numeric` reused: #13, #16 |
| 9a | Interactive | `Button` variants, `focus-ring` on the range, `keepFocus`, `aria-busy` while saving: #13, #15 |
| 10 | Localization | All strings `en` + `uk`; `formatPercent` only (ADR-020): #11, #13 |
| 10a | Form primitives | `Input`/`DescriptionField` compose `Field`; sync submit lock; Cancel via `leave()`, dismiss via `request(close)`: #12, #13 |
| 11 | BFF session | `withSameOrigin`; `session_*` ends the session through `sessionFailureResponse`: #21 |
| 12 | Tests | Dialog spec: initial focus, Tab wrap, outside inert, focus return (button, page title); `fetch` mocked in `lib/api`: matrix |
| 13 | Browser navigation | `useRouter().refresh()` only; redirects through `useSessionEndedRedirect`: #12 |

## Migration

None (no Prisma, no `bff` change).

## Decisions

- **Slider:** native `input type="range"` (README → Update Progress dialog); no library.
- **Order of close and focus:** `onSettled` returns the invalidations, so `mutateAsync` waits for the history refetch; then `forgetOpener()` (opener has `data-empty-history`) and `close()` (C2).
- **Next.js:** route `PATCH` with `params` as a promise: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`; `router.refresh()`: `…/04-functions/use-router.md`.
- No ADR needed: ADR-004, -012, -016 §6, -019, -020 are Accepted and followed; `progressVectors` exists in `@archipelago/shared/validation-vectors`.

## AC → test matrix

Specs sit beside their file; `gate/` as above.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | unit | `features/goals/utils/goal-view-state.spec.ts` | Active true; Completed, archived, Project archived, both false |
| AC-1 | component | `gate/update-progress-trigger.spec.tsx` | section: `outline`, full-width class; empty history: primary, `data-empty-history` |
| AC-1 | component | `gate/goal-progress.spec.tsx`, `gate/goal-progress-history.spec.tsx` | `action` in the heading row, absent → none; `emptyAction` only in the empty state, not with rows |
| AC-1 | component | `gate/goal-details.spec.tsx` | Active: button, no Complete below 100; at 100 both, Mark as Completed the one primary; Completed, archived, Project archived, both archived: none; empty history primary one; `en` and `uk` |
| AC-1 | component | `update` `gate/goal-details.spec.tsx` | the three named cases expect the extra Update Progress button; other buttons and order unchanged |
| AC-2 | unit | `features/goals/utils/parse-progress-text.spec.ts` | `progressVectors.progress` accept → value, reject → `null` (on `String(value)`); `''`, `1.5`, `-1`, `1e2`, ` 5`, `0x10`, `101` → `null`; `040` → 40; `0`, `100` |
| AC-2 | component | `gate/update-progress-dialog.spec.tsx` | opens, URL unchanged; title, Goal with Project, current %; slider/field start at current; typed `70` moves slider; `abc`, `101` keep last valid; slider moves text; counter `0 / 500`; first focus the slider; Tab wraps; outside inert; `en` and `uk` |
| AC-2 | unit | `features/i18n/messages/progress-dialog-strings.spec.ts` | every new key present in `en` and `uk` with the spec text |
| AC-3 | component | `gate/update-progress-dialog.spec.tsx` | higher, lower, to 100, from 100: one request `{ progress, note, version }`, no confirm, dialog closes, no toast; empty Note → `null`, text untrimmed; focus to section button; from empty history focus on `main h1`; Ctrl/Cmd+Enter saves; double press → one call |
| AC-3 | hook | `features/goals/hooks/use-update-progress-form.spec.tsx` | success invalidates events and goal-list keys, calls `router.refresh`; close waits for the invalidation; `forgetOpener` only for `data-empty-history` |
| AC-3 | unit | `features/goals/requests/patch-update-goal-progress.spec.ts`| URL with encoded id, body; `200` → `updated` |
| AC-4 | component | `gate/update-progress-dialog.spec.tsx` | 500, network, 400, 403, 404, 409, 422 → open dialog, `role="alert"` banner, values kept, Save enabled and focused, no toast; next press sends same `version`; no repeat on its own; `session_*` → redirect, no banner |
| AC-4 | unit | `features/goals/requests/patch-update-goal-progress.spec.ts`| non-2xx → `unexpected`; accepted `401` → `session_ended`; unaccepted `401`, fetch throw, bad JSON → `unexpected` |
| AC-5 | component | `gate/update-progress-dialog.spec.tsx` | changed number, invalid text, Note: Esc, outside click, close control each ask; Stay keeps values; Discard closes; unchanged, moved back, `040` vs 40: no question; Cancel no question; saving: Cancel, close, Esc, outside inert; Enter slider → field → Note never saves, newline in Note |
| AC-5 | hook | `features/goals/hooks/use-update-progress-form.spec.tsx` | `hasChanges` cases above; page-leave guard asks only when changed |
| AC-6 | unit | `features/goals/schemas/update-goal-progress-schema.spec.ts`| `progressVectors.progress` accept/reject with valid `version` (ADR-004); `version` 0, 1, 2147483647, 2147483648, 1.5; `note` absent → `null`, string, `null`, number rejected; unknown keys stripped; `progress` string rejected |
| AC-6 | unit | `features/goals/utils/parse-update-goal-progress-body.spec.ts` | valid → rebuilt body; non-object, no `progress`, no `version` → `validation_failed`, no `fieldErrors` |
| AC-6 | unit | `lib/api/update-goal-progress.spec.ts` | URL, method, bearer, body keys; `200` Goal → `{ id }`; bad `200` body, api `400`, `403`, `404`, `409`, `422`, timeout, throw → `unexpected`; `401 session_*` kept; no token → its failure |
| AC-6 | route | `app/api/goals/[id]/progress/route.spec.ts` | foreign `Origin` → `403 origin_not_allowed`; `1.5`, `101`, `"5"`, `note: 5`, `version: 0` → `400`, adapter not called; valid → rebuilt body, `200 { id }`; absent `note` → `null`; failure status and `BffError`; `session_*` ends session; throw → `unexpected` |
| AC-6 | int | `app/api/goals/[id]/progress/route.int-spec.ts` | seeded session, stubbed `fetch`: `200` path; `401 session_expired` clears the session; no token in the response |
| AC-1–5 | manual | row in `tests.md` | Chrome at acceptance (D-05-06): visible focus on slider and field, real Tab and Enter path, 320 px dialog and button without horizontal scroll; evidence: owner's observations |

## Checks

Beyond `pnpm turbo run lint typecheck test --filter=@archipelago/web` (after `pnpm --filter @archipelago/web prisma:generate`):

- `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`, `apps/web/.env`), also with `API_BASE_URL=http://localhost:3999`.
- `pnpm format:check`, `pnpm build`, `node scripts/pattern-check.mjs --width`.
- `grep -rn NOTE_MAX apps/web/src` shows no import of the removed `contributions/constants` export.
