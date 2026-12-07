---
artifact_type: implementation_plan
story: US-03-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T13:56:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
---

# US-03-01-web — Plan

Paths are under `apps/web/src/` unless they start with `docs/`. Fields, strings and errors are in spec "Design — web"; rows point to it. A row marked `+spec` gets `<name>.spec.ts(x)` beside it.

## Approach

Mirror Create Project file for file in `features/goals` (hook, request, outcome mapper, body parser, schema, form, BFF route, `lib/api` adapter, page). The Projects for the select are read once on the server in a gate inside `<Suspense>` (ADR-019, R1); the page header stays outside it (C2). Pieces `goals` shares with `projects` move first to `components/ui` and `lib/utils` (R2, pattern 08 "Shared code"); `projects` only repoints imports, so its specs stay green. Only the Deadline differs: `deadlineValue` and a resolver wrapper add the `badInput` error (D-03-19) to the Zod errors of the same submit.

## Changes

| # | File (create / modify) | What and why | AC |
|---|---|---|---|
| 1 | `lib/utils/normalize-name.ts` (+spec), `lib/utils/description-length.ts` (+spec) — moved from `features/projects/utils` | Content unchanged. `description-length.ts` also exports `DESCRIPTION_MAX = 1000` (leaves `projects/constants.ts`). | R2 |
| 2 | `lib/utils/form-fields.ts` + spec (create) | Moved from `create-project-schema.ts`: `PRIORITIES`, `nameField`, `descriptionField`, `priorityField`. | R2, AC-2 |
| 3 | `features/projects/constants.ts`, `schemas/create-project-schema.ts`, `schemas/update-project-schema.ts`, `hooks/use-create-project-form.ts`, `hooks/use-edit-project-form.ts` (modify) | Drop the moved code; import from `lib/utils`. No behavior change. | R2 |
| 4 | `components/ui/priority-field.tsx` (+spec) — moved from `features/projects/components` | `PriorityField({ legend, error, registration })` unchanged, keeps D-03-12 ring classes. | AC-1 |
| 5 | `components/ui/description-field.tsx` + spec (create) | `DescriptionField({ label, placeholder, registration, error, length, isOverLimit })`: `Field` + `Textarea` + counter `<p>` (`fields.descriptionCounter`), lifted from `project-fields.tsx`. | AC-1, AC-2 |
| 6 | `components/ui/select.tsx` + spec (create) | `Select(props: ComponentProps<'select'>)`: native, `fieldSurface`, `ChevronDown`, muted while `value=""` (spec "Components"). | AC-1 |
| 7 | `features/projects/components/project-fields.tsx`, `create-project-form.spec.tsx`, `edit-project-form.spec.tsx`, `project-fields.spec.tsx` (modify) | Use `DescriptionField` and the moved `PriorityField`; specs change imports only. | R2 |
| 7a | `styles/components.css` (modify) | Add `.form-card { @apply w-full max-w-3xl p-6 sm:p-8; }` right after `.card` (spec "Design"; pattern 09; used as `card form-card`, never `@apply card`). Projects files untouched (spec-review F7: leave their copies). | AC-6 |
| 8 | `features/i18n/messages/en.json`, `uk.json` (modify) | Add `fields.descriptionCounter`, drop `projects.form.descriptionCounter`; add `goals.create.*`, `goals.form.*`, `errors.{goal_name_taken,is_uuid,calendar_date,project_archived}` (spec "Strings"). | AC-1…6 |
| 9 | `types/goal.ts` (create) | `CreatedGoal = { id: string; projectId: string; name: string }`. | AC-5, AC-7 |
| 10 | `features/goals/constants.ts` (create) | `CREATE_GOAL_FIELDS` (spec "Components"). | AC-3, AC-7 |
| 11 | `features/goals/utils/is-calendar-date.ts` + spec (create) | `isCalendarDate(value: string): boolean`: real `YYYY-MM-DD`, year 0001–9999 (D-03-16). | AC-2, AC-7 |
| 12 | `features/goals/utils/deadline-value.ts` + spec (create) | `deadlineValue(input: { value: string; badInput: boolean }): { ok: true; value: string \| null } \| { ok: false }`. | AC-2 |
| 13 | `features/goals/schemas/create-goal-schema.ts` + spec (create) | `createGoalSchema` (form) and `createGoalRequestSchema` (BFF) as spec "Form". | AC-2, AC-7 |
| 14 | `features/goals/types.ts` (modify) | `CreateGoalFormInput`, `CreateGoalValues`, `CreateGoalField`, `CreateGoalFieldErrors`, `CreateGoalOutcome` (`created`, `field_errors`, `project_archived`, `session_ended`, `unexpected`), `ProjectOption = { id; name }`. | AC-3 |
| 15 | `features/goals/utils/to-create-goal-outcome.ts` + spec (create) | `toCreateGoalOutcome(body: unknown): CreateGoalOutcome`, by `code` (spec "BFF and data"). | AC-3 |
| 16 | `features/goals/requests/post-create-goal.ts` + spec (create) | `postCreateGoal(values: CreateGoalValues, redirectIfEnded: (body: unknown) => boolean): Promise<CreateGoalOutcome>`; never rejects. | AC-3 |
| 17 | `features/goals/utils/goal-resolver.ts` + spec (create) | `createGoalResolver(readDeadline: () => { value: string; badInput: boolean }): Resolver<CreateGoalFormInput, unknown, CreateGoalValues>`: `zodResolver(createGoalSchema)` plus `calendar_date` on `deadline` in the same errors object. | AC-2 |
| 18 | `features/goals/hooks/use-create-goal-form.ts` + spec (create) | `useCreateGoalForm(onCreated?: (goal: CreatedGoal) => void)`: mirror of `use-create-project-form.ts` minus invalidation; sync lock, `clearErrors` on edit, Activity reset, `hasChanges` = any raw value non-empty, focus-then-toast, Cancel via `leave()` to `/<locale>/goals`, Deadline read from the input (`validity.badInput`). | AC-2…5 |
| 19 | `features/goals/components/goal-fields.tsx` + spec (create) | `GoalFields({ register, fieldErrors, projects, descriptionLength, isDescriptionOverLimit })`: Name, Project `Select`, `PriorityField`, `DescriptionField`, Deadline `Input type="date"`, Progress block. | AC-1 |
| 20 | `features/goals/components/create-goal-form.tsx` + spec (create) | `CreateGoalForm({ projects, onCreated }: CreateGoalFormProps)`; `handleFormEnterKeyDown`, `.form-actions`, no `.card`. | AC-1, AC-4, AC-5 |
| 21 | `features/goals/components/create-goal-fallback.tsx`, `create-goal-load-error.tsx` + specs (create) | Card `cn('card form-card', 'flex flex-col gap-6')`, `aria-busy`, skeleton rows and `sr-only` `common.loading`; `StateBlock` + Try again (`useRetryLoad`). Neither has a `PageHeader`. | AC-6 |
| 22 | `features/goals/utils/require-active-projects.ts` + spec (create) | `requireActiveProjects(locale: Locale): Promise<ProjectOption[] \| null>`; `server-only`, `cache(listProjects)`, `redirectIfSessionEnded`. | AC-6 |
| 23 | `features/goals/components/create-goal-gate.tsx` + spec (create) | `CreateGoalGate({ params })`, async: list → `<div className="card form-card">` + `CreateGoalForm`; `null` → `CreateGoalLoadError`. | AC-5, AC-6 |
| 24 | `features/goals/utils/parse-create-goal-body.ts` + spec (create) | `parseCreateGoalBody(json: unknown): { ok: true; data: CreateGoalValues } \| { ok: false; error: BffError }`. | AC-7 |
| 25 | `features/goals/server.ts` (create), `index.ts` (modify) | `server.ts` exports `parseCreateGoalBody`; `index.ts` adds `CreateGoalForm`, `CreateGoalGate`, `CreateGoalFallback`. | AC-5, AC-7 |
| 26 | `lib/api/create-goal.ts` + spec (create) | `createGoal(dto: CreateGoalRequestDto): Promise<Result<CreatedGoal>>`, `expected` and `fieldErrors.name` per spec "BFF and data". | AC-7 |
| 27 | `app/api/goals/route.ts` + spec (create) | `POST = withSameOrigin(...)` as `app/api/projects/route.ts`; `201 { id, projectId, name }`. | AC-7 |
| 28 | `app/[locale]/(protected)/goals/create/page.tsx` + spec (create) | `generateMetadata`; `PageHeader` outside `<Suspense fallback={<CreateGoalFallback />}>` around `CreateGoalGate`. | AC-1, AC-6 |

## Impact

- `projects` output and behavior do not change: moved files keep their content; its specs change imports (and the counter key) only. `edit-project-form` takes the moved pieces through `ProjectFields`.
- `projects.form.descriptionCounter` is removed (`project-fields.tsx` was its only user).
- No change to `bff` schema, cookies, proxy or `packages/api-client` (`CreateGoalData`, `CreateGoalRequestDto` exist; type-only).
- `module-map.md` is promoted at `HUMAN_ACCEPTANCE`.

## Migration

None.

## Decisions

- **Moves, not copies (R2):** a second feature uses them.
- **`DescriptionField` takes `isOverLimit`** (spec lists no such prop): the Project hooks keep their `isDescriptionOverLimit`, so they stay untouched; same markup.
- **`.form-card` (spec v3):** one class in `components.css` after `.card` so `p-6` beats `p-5`; Tailwind 4.3.5 `@apply` takes utilities only. The two existing copies in `projects` stay (F7, not needed by the story).
- **Deadline `badInput`:** read from the input at submit; the resolver wrapper merges `calendar_date` into the Zod errors, so RHF focuses the first failing field in registration order. No extra state; jsdom tests stub the input.
- **`z.uuid()` for `projectId`:** the api's `@IsUUID()` regex (spec-review F2); no shared set exists.
- **No query or invalidation (R8, ADR-019):** `useMutation` holds only pending state; success is `router.replace` (pattern 13).
- **Next.js docs** (`apps/web/node_modules/next/dist/docs/01-app/`): `generateMetadata` → `03-api-reference/04-functions/generate-metadata.md`; `page.tsx` → `03-api-reference/03-file-conventions/page.md`; Route Handler → `03-api-reference/03-file-conventions/route.md`; `router.replace`/`push` → `03-api-reference/04-functions/use-router.md`; Activity reset → `02-guides/preserving-ui-state.md`.
- No new library; no ADR needed.

## AC → test matrix

| AC | Level | Test file | Cases |
|---|---|---|---|
| AC-1 | component | `features/goals/components/create-goal-form.spec.tsx` | Tab order Name, Project, Priority, Description, Deadline, Cancel, Submit; Project placeholder selected; no Priority checked; counter `0 / 1000`; Progress `0%` text, `aria-hidden` bar; options in API order with stored names; Cancel href `/en/goals` |
| AC-1 | component | `components/ui/select.spec.tsx`, `description-field.spec.tsx`, `priority-field.spec.tsx` (moved), `features/goals/components/goal-fields.spec.tsx` | placeholder muted, change updates value, `aria-invalid`; counter text and over-limit class; Deadline is `type="date"` with a label; Progress is not a form field; `grid-cols-1`, `min-w-0` |
| AC-1, AC-6 | page | `app/[locale]/(protected)/goals/create/page.spec.tsx` | back link `/en/goals` named Goals; `generateMetadata` en/uk; one `h1` and one back link with fallback, load error and form |
| AC-2 | unit | `features/goals/schemas/create-goal-schema.spec.ts` | form and request schema: `storedNameVectors` accept (`stored`) and reject, `descriptionVectors` accept (`stored`) and reject, `deadlineVectors` accept; request schema rejects every `deadlineVectors.reject` incl. `""`; projectId v4, v7, uppercase ok, `""`, malformed, version 0, variant c → `is_uuid`; priority missing → `is_in`; unknown key stripped |
| AC-2, AC-7 | unit | `features/goals/utils/is-calendar-date.spec.ts`, `deadline-value.spec.ts`, `goal-resolver.spec.ts` | all `deadlineVectors`; `2026-02-30`, `0000-01-01`, `9999-12-31`; `""` → null; `badInput` → not ok; Zod errors kept and `calendar_date` added beside them |
| AC-2 | hook | `features/goals/hooks/use-create-goal-form.spec.tsx` | empty submit sends nothing, five texts, values kept, first failing field focused; Name blank, 1, 101 chars; Description 1,001; `badInput` stub → text under Deadline, nothing sent; edit clears error; Submit stays enabled |
| AC-3 | hook | `features/goals/hooks/use-create-goal-form.spec.tsx` | `201` → `router.replace('/en/goals/<id>')`, no toast; `goal_name_taken` → under Name, Name focused, no toast; `403`, `404`, `409 project_archived`, `500`, network error → Name focused, one toast, values kept, one request (no retry); session end → redirect, no toast |
| AC-3 | unit | `features/goals/requests/post-create-goal.spec.ts`, `utils/to-create-goal-outcome.spec.ts` | `201` created; malformed `201`; `401` via `redirectIfEnded`; fetch rejects; each code → outcome; missing `fieldErrors` → unexpected |
| AC-4 | component | `features/goals/components/create-goal-form.spec.tsx` | changed + link, Back, locale toggle, Log out → dialog, Stay keeps, Discard leaves; Cancel, unchanged, just-saved ask nothing; armed guard handles `beforeunload` (FR-050 bullet 2, reused guard; spec-review F6); Enter Name → Project (select keeps Enter) → Priority → Description (newline) → Deadline → Submit, never submits; Ctrl/Cmd+Enter submits; double click and double Ctrl+Enter send one request |
| AC-5 | component | `features/goals/components/create-goal-form.spec.tsx` | `onCreated` called once with `{ id, projectId, name }` after `leave()`, no `router.replace`; without it replace; no `.card` in the form; Activity reset after success |
| AC-6 | component | `create-goal-fallback.spec.tsx`, `create-goal-load-error.spec.tsx`, `create-goal-gate.spec.tsx` | fallback and gate card carry `card form-card`; `aria-busy`, `common.loading` status, no `h1`; load error text, Try again; gate: list → form, `null` → load error |
| AC-6 | unit | `features/goals/utils/require-active-projects.spec.ts`, `features/i18n/utils/messages.spec.ts` (existing) | `{ id, name }` in API order; failure → `null`; session failure → redirect |
| AC-7 | route handler | `app/api/goals/route.spec.ts` | cross-origin refused; invalid body → `400` with `fieldErrors`; unknown keys never reach `createGoal`; `201 { id, projectId, name }`; session failure mapped; throw → `unexpected` |
| AC-7 | unit | `lib/api/create-goal.spec.ts`, `features/goals/utils/parse-create-goal-body.spec.ts` | body from five keys, bearer token, timeout, no retry; `201` shape-checked; `409 goal_name_taken` gets `fieldErrors.name`; `403`, `404`, `5xx` → unexpected; `deadline: ""` rejected; description absent → `null` |
| R2 | unit | `lib/utils/normalize-name.spec.ts`, `description-length.spec.ts`, `form-fields.spec.ts`; existing `projects` specs | moved specs pass unchanged; Project create and edit forms stay green |
| AC-1, 2, 4, 6 | manual | `tests.md` (spec Open points, D-03-19) | Chrome, Firefox, Safari: type only a month, submit → "Enter a complete date." under Deadline, nothing sent; clear it, submit → no deadline; only a partial date, leave by a link → no dialog (accepted limit); 320 px no horizontal scroll; open `/goals/create` by URL (R5). Evidence: screenshot per browser |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `typecheck`, `lint`, `test`, `build` for `@archipelago/web`; `pnpm format:check`.
- `pnpm --filter @archipelago/web test:int` (existing specs stay green).
- `grep -rn "features/projects" apps/web/src/features/goals apps/web/src/components apps/web/src/lib` finds nothing.
