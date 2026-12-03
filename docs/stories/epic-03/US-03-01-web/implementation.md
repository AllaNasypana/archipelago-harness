---
artifact_type: implementation_report
story: US-03-01-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T13:56:10Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/tests.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-03T13:45:37Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-03T13:56:00Z, from: IMPLEMENTATION, key: test_gap }
---

# US-03-01-web — Implementation

Paths under `apps/web/src/`. Every stub of `tests.md` → Stubs is filled; the three old homes are deleted.

## Changes

| Plan # | Files | Change | AC |
|---|---|---|---|
| 1-2 | `lib/utils/{normalize-name,description-length,form-fields}.ts` | Moved code from `projects` (`DESCRIPTION_MAX`, `PRIORITIES`, name/description/priority fields) | R2 |
| 3 | `features/projects/{constants,schemas/*,hooks/use-*-project-form}.ts` | Dropped moved code, import from `lib/utils`; no behavior change | R2 |
| 4-6 | `components/ui/{priority-field,description-field,select}.tsx` | `PriorityField` moved (deleted from `projects`); `DescriptionField` owns the counter; native `Select` with chevron, muted while `value=""` shows | AC-1 |
| 7 | `features/projects/components/project-fields.tsx` | Uses `DescriptionField` and the moved `PriorityField` | R2 |
| 8 | `features/i18n/messages/{en,uk}.json` | `fields.descriptionCounter`, `goals.create.*`, `goals.form.*`, four `errors.*`; `projects.form.descriptionCounter` removed | AC-1..6 |
| 9-10, 14 | `types/goal.ts`, `features/goals/{constants,types}.ts` | `CreatedGoal`, `CREATE_GOAL_FIELDS`, form/outcome types, `ProjectOption` | AC-3 |
| 11-13 | `goals/utils/{is-calendar-date,deadline-value}.ts`, `schemas/create-goal-schema.ts` | Calendar check (D-03-16); form schema (`""` = no Deadline) and request schema (`""` rejected, absent/null = null, `z.uuid`) | AC-2, AC-7 |
| 15-17 | `goals/utils/to-create-goal-outcome.ts`, `requests/post-create-goal.ts`, `utils/goal-resolver.ts` | Outcome by `code`; one never-rejecting `fetch`; `zodResolver` plus `calendar_date` for `badInput` in the same errors (D-03-19) | AC-2, AC-3 |
| 18 | `goals/hooks/use-create-goal-form.ts` | Mirror of the Project hook without invalidation; keeps the Deadline input from its `register` ref and reads `validity.badInput` at submit; `project_archived` toast text | AC-2..5 |
| 7a | `styles/components.css` | `.form-card { @apply w-full max-w-3xl p-6 sm:p-8 }` after `.card` | AC-6 |
| 19-21 | `goals/components/{goal-fields,create-goal-form,create-goal-fallback,create-goal-load-error}.tsx` | Fields in tab order, Progress block, form with `onCreated`, no `.card`; fallback (`cn('card form-card', ...)`) and load-error block without header; gate uses `card form-card` | AC-1, AC-4..6 |
| 22-25 | `goals/utils/{require-active-projects,parse-create-goal-body}.ts`, `components/create-goal-gate.tsx`, `server.ts`, `index.ts` | `cache(listProjects)` `'active'` → `{ id, name }[]`; gate wraps the form in the card | AC-5..7 |
| 26-27 | `lib/api/create-goal.ts`, `app/api/goals/route.ts` | Adapter (`expected` incl. `goal_name_taken` + `project_archived`, `fieldErrors.name`); `POST` → `201 { id, projectId, name }` | AC-7 |
| 28 | `app/[locale]/(protected)/goals/create/page.tsx` | Header outside `<Suspense>`, gate inside | AC-1, AC-6 |

Next.js docs used (as in plan): `generate-metadata.md`, `page.md`, `route.md`, `use-router.md`, `preserving-ui-state.md`.

## Deviations from the plan

- **Resolver wiring:** `resolver: (v, c, o) => createGoalResolver(readDeadline)(v, c, o)` instead of a direct call: a direct call fails `react-hooks/refs` (the closure reads the Deadline input ref). Same behavior; the resolver is still built per submit.
- **No Deadline input registered:** `readDeadline` returns `{ value: '', badInput: false }`; Zod still checks the form value (tests.md note allowed a form-value fallback; the result is the same).
- **Select muting:** `has-[option[value=""]:checked]:text-muted-foreground` on the select; CSS only, not asserted in jsdom (manual step 6).
- **Gate return type** `Promise<JSX.Element>` (not `ReactElement`) so the gate spec can read `element.props`.

## Green run

| Command | Result |
|---|---|
| `pnpm --filter @archipelago/web test` | exit 0; 318 files, 5043 passed, 0 failed (this round) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0; 0 errors, 2 warnings (existing: `edit-project.spec.tsx` `_project`; moved `priority-field.tsx` `aria-invalid` on radio) |
| `pnpm format:check` | exit 0 |
| `pnpm --filter @archipelago/web build` | exit 0; `/api/goals` listed |
| `grep -rn "features/projects"` in `features/goals`, `components`, `lib` | no match |

Not run: `test:int` (needs PostgreSQL + `apps/web/.env`; no int-spec added or touched).

## Test repairs

| File | Change | Why technical |
|---|---|---|
| `components/ui/select.spec.tsx` | `getByRole('option', { name: 'Select a project', hidden: true })` → `getByText('Select a project', { selector: 'option' })` | A `hidden` option has an empty accessible name in dom-testing-library, so the name never matches; the assertions after it are unchanged |
| `features/goals/components/create-goal-form.spec.tsx` | Name input kept in a const before the dialog opens and the final assertion uses it (the Project spec does the same) | The open modal makes the form inaccessible, so `getByRole` for the input fails after the dialog shows; expectation (value `A`) unchanged |
| `features/goals/components/goal-fields.spec.tsx` | Ukrainian placeholder check: `within(project()) … getByRole('option', { name, hidden })` → `within(getByRole('combobox', { name: /^Проєкт/ })).getByText('Оберіть проєкт')` | `project()` is hard-coded to the English name (`/^Project/`) and the hidden option has no accessible name; expected text unchanged |

Hashes of the other 20 test files match `tests.md`.

## Feedback addressed

| Finding | Result |
|---|---|
| F1 (form-card class set, §9) | Applied: spec v3 / plan 7a name `.form-card`; gate and fallback now use `card form-card`; tests assert it. |
| F2-F4 (non-blocking) | Not changed. |

## Notes for review

- **Git index:** I ran `git rm --cached` on `features/projects/utils/normalize-name.ts` by mistake (a Git write); the file was then deleted anyway, so the index shows `D ` for it instead of ` D`. No other index change. The orchestrator may restage as it commits.
- Moved `priority-field.tsx` keeps its pre-existing `aria-invalid` lint warning (not fixed, not in scope).
- `ProjectFields` now gets the counter from `fields.descriptionCounter`; the Project specs pass unchanged.
- Manual check (D-03-19, three browsers, 320 px, URL entry) is **not met**: no real browser available to this stage; steps are in `tests.md`.
- The Project select's muted look is CSS only and unverified until the manual check.
