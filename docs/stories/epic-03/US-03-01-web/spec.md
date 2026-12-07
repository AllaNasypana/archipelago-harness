---
artifact_type: specification
story: US-03-01-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T13:50:18Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-03T13:08:01Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-03T13:49:52Z, from: TEST_FIRST, key: specification_gap }
---

# US-03-01-web — Create Goal page

## Summary

A signed-in user opens `/goals/create` and creates a Goal through a new BFF route over `POST /api/v1/goals`. The form takes an optional `onCreated` for the wizard (D-01-09). Form pieces shared with `projects` move to shared homes (R2).

## Acceptance criteria

- **AC-1** Given `/goals/create`, then the form shows in Tab order Name, Project (native select of my Active Projects, none selected, placeholder option), Priority (the Project form's cards, none checked), Description with its counter, Deadline (native date input) and a read-only Progress `0%` with `ProgressBar` and a hint; the back link and Cancel lead to `/<locale>/goals`. Options are in API order, labelled by the stored name. _(GOAL-AC-05, GOAL-AC-06, GOAL-AC-07, GOAL-AC-10 manual half, §6.1 corr. 2, R3, R10, R11, ADR-018)_
- **AC-2** Given an invalid form, when I submit, then nothing is sent, each failing field shows its error under it (Name and Description by the shared vectors; Project not chosen `is_uuid`; Priority not chosen `is_in`), values stay, Submit stays enabled and the first failing field in tab order takes focus. An empty Deadline is no deadline; a partly typed one (`validity.badInput`) shows `calendar_date` under Deadline and nothing is sent. Editing a field clears its error. _(GOAL-AC-02, GOAL-AC-04, GOAL-AC-11, BR-007 D29, BR-008, D-03-06, D-03-16, D-03-19, C1, ADR-004, ADR-015)_
- **AC-3** Given a valid form, when the create succeeds (`201`), then `router.replace` opens `/<locale>/goals/<id>` with no toast. `409 goal_name_taken` shows its text under Name, focuses Name, keeps values, no toast. Any other failure (`400` without usable `fieldErrors`, `403`, `404`, `409 project_archived`, `5xx`, timeout, network) keeps values, focuses Name, then shows one error toast and is never retried by the app. A session end redirects to Session Expired. _(GOAL-AC-03, GOAL-AC-08, GOAL-AC-41, FR-049, ADR-015 web form, ADR-016 §6, R6, R7, R8, R14)_
- **AC-4** Given values differ from the empty opening ones, when I leave by a link, browser Back, the language toggle or Log out, then the Unsaved Changes dialog asks first; Cancel leaves without a question; an unchanged or just-saved form asks nothing. Enter in a single-line field or the Priority group moves to the next field (the native Project select keeps Enter), after Deadline to Submit, and never submits; Ctrl/Cmd+Enter submits; a double submit sends one request. _(FR-050, FR-051, NFR-005, D-03-01 item 3, R13, R14)_
- **AC-5** Given reuse by the wizard, then `CreateGoalForm` takes `onCreated?: (goal: CreatedGoal) => void`; with it the form, after `leave()`, calls it and does not navigate; it renders no `.card`, the page does. _(D-01-09, R9)_
- **AC-6** Given the Projects are loading, then the page header shows at once and the form card shows skeleton rows with a screen-reader `common.loading`; given the read fails, then a `StateBlock` with Try again replaces the form card under the same header. In each state (loading, load error, form) the page has exactly one `h1` and one back link. No horizontal scroll at 320 px; every string has `en` and `uk`. _(GOAL-AC-42, NFR-006, BR-032, R1, C2)_
- **AC-7** Given a browser `POST /api/goals`, then the BFF accepts same-origin calls only, rebuilds the body from the five known keys with a Zod schema that mirrors the api (`""` deadline rejected, unknown keys stripped), calls the `lib/api` adapter and answers `201 { id, projectId, name }`, a mapped `BffError` or a session failure. _(GOAL-AC-11, FR-016 server half, R15, patterns 07, 11)_

## Out of scope

- `?projectId` preselection, an unusable `projectId`, the "No active project" block, an error under Project for `project_archived` and removing its option: US-03-03-web (R4, R6; FR-016 UI half).
- Goals List and any link to `/goals/create`: US-03-04-web (R5). Onboarding wizard: EPIC-06; only the `onCreated` seam is built.
- Api rules (BR-009, D-03-14, D-03-15, GOAL-AC-40): US-03-01-api. D-03-10 to D-03-12 delivered. D-03-18, ADR-020: Progress is `formatPercent` text plus `ProgressBar`; no date is formatted (ADR-006: Deadline is a `YYYY-MM-DD` string).

## Design — web

### Route

- `app/[locale]/(protected)/goals/create/page.tsx`, beside `[id]`; reuses `goals/layout.tsx`. No dynamic segment, so the page may `await resolveLocale(params)` (pattern 06, as `projects/create`).
- Page composes only: `PageHeader` (`backHref=/<locale>/goals`, `backLabel=appShell.nav.goals`, `goals.create.heading`/`subtitle`) outside Suspense, then `<Suspense fallback={<CreateGoalFallback />}><CreateGoalGate params /></Suspense>` (R1). It is C2's header and back link. `generateMetadata` returns `goals.create.pageTitle`. Next docs: `04-functions/generate-metadata.md`, `03-file-conventions/page.md`.
- `CreateGoalGate` (async Server Component): `requireActiveProjects(locale)`; `null` renders `CreateGoalLoadError`; else `<div className="card form-card"><CreateGoalForm projects /></div>`. A session end redirects through `redirectIfSessionEnded`.
- Success navigation: `router.replace` from the hook (pattern 13).

### Components (`features/goals/`, §8)

- `create-goal-fallback.tsx`: only the card, `cn('card form-card', 'flex flex-col gap-6')`, with `aria-busy="true"`, skeleton rows and a `role="status"` `sr-only` `common.loading`; no `h1`, no back link. `create-goal-load-error.tsx`: only the `StateBlock` with Try again (`useRetryLoad`); no `PageHeader`. Both are Edit Project's templates without their headers.
- `components/create-goal-form.tsx` (client): `<form noValidate onKeyDown={handleFormEnterKeyDown} className="flex flex-col gap-6">`, `GoalFields`, `.form-actions` (Cancel `ButtonLink` outline, then Submit with the arrow icon, as `create-project-form.tsx`). Props `{ projects: { id: string; name: string }[]; onCreated? }`.
- `components/goal-fields.tsx`: Name `Input`, Project `Select`, `PriorityField`, `DescriptionField`, Deadline `Input type="date"` with `sm:max-w-56`, Progress block; `register()` in tab order.
- `hooks/use-create-goal-form.ts`: mirror of `use-create-project-form.ts` minus the query invalidation, plus `onCreated`.
- `requests/post-create-goal.ts` (one `fetch`, never rejects); `utils/to-create-goal-outcome.ts`; `utils/parse-create-goal-body.ts` (exported from `server.ts`); `utils/deadline-value.ts`; `utils/require-active-projects.ts` (`server-only`, `cache` → `listProjects('active')`, `{ id, name }[] | null`, `redirectIfSessionEnded`, as `require-projects.ts`); `schemas/create-goal-schema.ts`; `constants.ts` (`CREATE_GOAL_FIELDS = ['name','projectId','priority','description','deadline']`); `types.ts`; `server.ts`; `index.ts` adds `CreateGoalForm`, `CreateGoalGate`, `CreateGoalFallback`.
- Outcomes: `created { goal }`, `field_errors`, `project_archived`, `session_ended`, `unexpected`. `CreatedGoal = { id; projectId; name }` in `src/types/goal.ts` (`lib/api` cannot import a feature).

**Moved shared pieces (R2; pattern 08 "Shared code").** `projects` repoints its imports, behavior unchanged; its specs move with the files and change only imports (and the counter key, see Strings):

- `PriorityField` (+ spec) → `components/ui/priority-field.tsx` (keeps the D-03-12 ring classes).
- The Description textarea + counter block of `ProjectFields` → `components/ui/description-field.tsx` `DescriptionField` (props: label, placeholder, registration, error, length); it renders the counter itself from `fields.descriptionCounter`.
- `nameField`, `descriptionField`, `priorityField` and `PRIORITIES` (+ spec) → `lib/utils/form-fields.ts`; `normalizeName` → `lib/utils/normalize-name.ts`; `descriptionLength` and `DESCRIPTION_MAX` → `lib/utils/description-length.ts` (+ specs). No new `lib` folder.

New `components/ui/select.tsx`: native `<select>` with `fieldSurface`, `h-10 cursor-pointer appearance-none pr-9`, decorative `ChevronDown`, muted while the placeholder option (`value=""`, `disabled hidden`) shows (`goals.js` `select()`); used in `Field` like `Input` (pattern 10a).

### Form

Zod messages are api codes (pattern 10a); lengths use `.refine` in UTF-16 units (ADR-004).

- `name`: shared `nameField` (`is_string`, NFC + space runs + trim, `min_length` 2, `max_length` 100, `control_characters`). Vectors: `storedNameVectors` accept (asserts `stored`) and reject.
- `projectId`: select, default `""`; `z.uuid({ error: 'is_uuid' })` (C1), matching the api's `@IsUUID()` (validator 13.15.35 `all`: version 1–8, variant 8–b, nil, max). No shared set; spec cases: v4, v7, uppercase accepted; `""`, malformed, version 0, variant c rejected.
- `priority`: shared `priorityField`, `is_in`; an unchecked group reads `null`; no default (§6.1 corr. 2).
- `description`: shared `descriptionField` (trim, `max_length` 1000, `control_characters` except tab/LF/CR, blank → `null`). Vectors: `descriptionVectors` accept (`stored`) and reject.
- `deadline`: raw string in the form; `deadlineValue({ value, badInput })` maps `""` without `badInput` → `null`, `badInput` → not ok; a non-empty value must be a `YYYY-MM-DD` real date (`calendar_date`). Vectors: the `deadlineVectors` accept set.
- **Partly typed Deadline (D-03-19):** jsdom cannot set `badInput`. The hook reads `{ value, badInput }` from the registered Deadline input at submit and calls `deadlineValue`; not ok becomes `calendar_date` on `deadline`, merged with the other errors of that submit so focus goes to the first failing field in tab order. jsdom tests drive `deadlineValue` and the hook with a stubbed input.
- **Request schema** (`createGoalRequestSchema`, BFF), mirrors the api DTO: `projectId` as above; shared name, priority, description fields (absent or `null` description is blank); `deadline` absent or `null` → `null`, else the strict calendar-date check (its spec iterates all of `deadlineVectors`; `""` fails). Unknown keys stripped; a failure is `400 validation_failed` with `fieldErrors` for known keys only.
- **Submit:** `useForm({ resolver, defaultValues: { name: '', projectId: '', description: '', deadline: '' }, reValidateMode: 'onSubmit' })`; `isLoading = isSubmitting || mutation.data?.kind === 'created'`; never disabled by validity (README → Create and Edit). `hasChanges` = any field value non-empty (R13) → `useUnsavedChangesGuard` (partial Deadline: Open points). Cancel: `handleCancel` awaits `leave()`, then `router.push('/<locale>/goals')`; modified clicks pass through (`isModifiedClick`).

### UI states

- **Default:** empty fields, Project placeholder, no Priority, counter `0 / 1000`, Progress `0%`. **Loading / load error:** `CreateGoalFallback` / `CreateGoalLoadError` in place of the form card, under the one page header.
- **Validation:** text under fields, `aria-invalid`, first failing field focused, values kept. **Duplicate name:** under Name, Name focused, no toast.
- **Submitting:** Submit `isLoading`, `Creating…`, until the route changes after success. **Other failures:** Name focused, one toast (`errors.unexpected`; `errors.project_archived` for `409 project_archived`), values kept, Submit usable again.
- **No Active Project:** the select holds only the placeholder; submit shows `is_uuid` (R4; the block is US-03-03-web).

### Design

- Mockup `epic-03-goals/06-create-goal.html` (all six states), `goals.js` `form()` / `errorText`; sibling `02-create-project.html`. README: Foundations (Page header, Templates, Messages), EPIC-02 Actions row, EPIC-03 Create and Edit; corrections §6.1 1 (orange, tokens only) and 2 (no preselected Priority).
- Progress block: a `<p>` label (not a form field), `formatPercent(locale, 0)` text, `ProgressBar` in a `w-32` wrapper, muted hint. App shell from `general/` (BRD D17).
- New `.form-card` (`styles/components.css`, after `.card`): `@apply w-full max-w-3xl p-6 sm:p-8` (pattern 09); used as `card form-card`, never `@apply card` (Tailwind 4.3.5 `@apply` takes utilities only). Projects files untouched. No other new class except `Select`'s.

### Strings (`en` / `uk`, both message files, same keys)

- `goals.create.pageTitle`: Create Goal · Archipelago / Створити ціль · Archipelago
- `goals.create.heading`: Create Goal / Створити ціль
- `goals.create.subtitle`: Add a concrete outcome to one of your projects. / Додайте конкретний результат до одного зі своїх проєктів.
- `goals.create.loadError.title`: Couldn't load your projects / Не вдалося завантажити ваші проєкти
- `goals.create.loadError.text`: Check your connection and try again. / Перевірте з'єднання і спробуйте ще раз.
- `goals.create.loadError.retry`: Try again / Спробувати ще раз
- `goals.form.name`: Goal name / Назва цілі
- `goals.form.namePlaceholder`: e.g. Launch the portfolio site / напр., Запустити сайт-портфоліо
- `goals.form.project`: Project / Проєкт
- `goals.form.projectPlaceholder`: Select a project / Оберіть проєкт
- `goals.form.priority`: Priority / Пріоритет
- `goals.form.description`: Description (optional) / Опис (необов'язково)
- `goals.form.descriptionPlaceholder`: What outcome do you want to reach? / Якого результату ви хочете досягти?
- `goals.form.deadline`: Deadline (optional) / Дедлайн (необов'язково)
- `goals.form.progress`: Progress / Прогрес
- `goals.form.progressHint`: A new goal starts at {percent}. / Нова ціль починається з {percent}.
- `goals.form.cancel`: Cancel / Скасувати
- `goals.form.submit`: Create Goal / Створити ціль
- `goals.form.submitting`: Creating… / Створення…
- `fields.descriptionCounter`: {count} / {max} (both), used by `DescriptionField`; `projects.form.descriptionCounter` is removed.
- `errors.goal_name_taken`: A goal with this name already exists in this project. Archived goals count too. / Ціль із такою назвою вже існує в цьому проєкті. Архівні цілі теж враховуються.
- `errors.is_uuid` (C1): Choose a project. / Оберіть проєкт.
- `errors.calendar_date` (D-03-19): Enter a complete date. / Введіть повну дату.
- `errors.project_archived`: This project was archived. Choose another project. / Цей проєкт заархівували. Оберіть інший проєкт.

Reused: `errors.{is_in,min_length,max_length,control_characters,unexpected}`, `priorityOptions.*`, `appShell.nav.goals`, `common.loading`, `unsavedChanges.*`; texts via `errorText(messages, code)`.

### BFF and data

- **Route** `app/api/goals/route.ts`: `POST = withSameOrigin(...)`: `parseCreateGoalBody(body)` → `400` on failure; `createGoal(parsed.data)`; `201 { id, projectId, name }`; else `sessionFailureResponse(result)`; `catch` → `bffErrorResponse(unexpectedFailure)` (as `app/api/projects/route.ts`).
- **Adapter** `lib/api/create-goal.ts` (`server-only`): `createGoal(CreateGoalRequestDto): Promise<Result<CreatedGoal>>`, `POST /api/v1/goals` (`satisfies CreateGoalData['url']`), `getLiveAccessToken`, `AbortSignal.timeout(API_TIMEOUT_MS)`, no retry, never throws or logs; body from the five keys; the `201` body is shape-checked.
- **`expected`:** `400 validation_failed`, `401 session_invalid` / `session_expired`, `409 goal_name_taken` / `project_archived`; `fields` = the five keys. `403`, `404`, `5xx` and other codes become `unexpected` (R6). `goal_name_taken` carries the api's `fieldErrors.name` (the adapter adds it if absent, as `create-project.ts`).
- **Browser** `postCreateGoal(values, redirectIfEnded)`: `201` → `created`; `401` → `session_ended` via `redirectIfEnded`; else `toCreateGoalOutcome` by `code` (`validation_failed` / `goal_name_taken` with usable `fieldErrors` → `field_errors`; `project_archived`; else `unexpected`).
- No cookie change, query or invalidation (R8); `useMutation` holds only the pending state.

### Accessibility

- Labels from `Field`; Priority is a `fieldset` + `legend`; Tab order = visual order (NFR-005). Errors are text plus `aria-invalid`, never color alone; the toast never takes focus; `ProgressBar` is `aria-hidden`, the text carries the value.
- 320 px: one column, `grid-cols-1` Priority cards, `.form-actions` stacks Cancel above Submit, `min-w-0` keeps the date input in the card (NFR-006).

## Open points

- **Manual check (D-03-19):** in Chrome, Firefox and Safari, type only a month and submit: "Enter a complete date." under Deadline, nothing sent; clear it and submit: no deadline; with only that partial date, leave by a link: no dialog. 320 px without horizontal scroll.
- **Accepted limit (FR-050):** a partly typed Deadline alone does not arm the leave guard: the input reads `""` and no date is entered yet.
- **R5:** nothing links to `/goals/create` until US-03-04-web; the human opens the URL at acceptance.

## Feedback addressed

- **(1) F1:** Route: gate class `card form-card`; no literal set.
- **(2) F1:** Components: fallback `cn('card form-card', 'flex flex-col gap-6')`; Design names `.form-card`; Projects untouched.
- **(3) F1:** two classes: Tailwind 4.3.5 `@apply` rejects a components-layer class (`dist/lib.js`). `.form-card` follows `.card`, so `p-6` beats `p-5`.
