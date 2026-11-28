---
artifact_type: specification
story: US-02-01-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-26T17:03:20Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-11-26T14:11:49Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-11-26T15:52:49Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'illustration, 2fr/3fr, max-w-6xl',
    }
  - {
      at: 2026-11-26T17:02:27Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'H2 (replaces H1): one column, no illustration, form in .card, max-w-3xl, numeric counter, M1 rewritten',
    }
risk: normal
---

# US-02-01-web — Create Project page

## Summary

A signed-in user creates an Active Project at `/<locale>/projects/create` via a new BFF route to `POST /api/v1/projects`; the form mirrors the api rules, shows duplicates inline and failures as a toast, and passes the Project to `onCreated` (default: Details).

## Acceptance criteria

- **AC-1** Given `/<locale>/projects/create`, then Name and Description are empty, P1, P2 and P3 are offered with none selected, Description shows the counter "n / 1000" of its trimmed length, and Cancel links to `/<locale>/projects`. _(PRJ-AC-005, PRJ-BR-011, UF-01 step 2, D-02-06, C1, C3, C5, H2)_
- **AC-2** Given a Name outside 2–100 after normalization or with a control character, a Description over 1,000 or with a control character other than tab, LF, CR, or no Priority, when I submit, then inline errors appear under those fields, the first failing field is focused and no request is sent; the schemas accept and reject exactly `storedNameVectors` and `descriptionVectors` (each accept entry yields its `stored`). Editing a field clears its error (R11). _(PRJ-AC-002/004/005/006, PRJ-BR-008/010, ADR-004, ADR-015, D-02-07/08/09/12)_
- **AC-3** Given a valid form, when I submit, then the submit cannot be repeated while pending (synchronous lock plus `isLoading`, kept until the route changes); on success the form calls `onCreated(project)` and invalidates `['projects']`; without the prop it replaces the URL with `/<locale>/projects/<id>`. _(PRJ-AC-007, PRJ-AC-008, PRJ-BR-021, FR-012, D-01-09, D-02-13, C2)_
- **AC-4** Given `409 project_name_taken`, then the Name field shows the duplicate text (mentioning archived projects) and is focused, and every entered value stays; the web never compares names. _(PRJ-AC-003, FR-012, PRJ-BR-009, ADR-015 "web form", C4, C6)_
- **AC-5** Given a server failure, timeout or unreadable answer, then toast `errors.unexpected`, values stay, no success, no retry, the button returns to idle and `['projects']` is invalidated. A `401 session_*` takes the session-ended full-page redirect instead. _(PRJ-AC-008, PRJ-AC-040, NFR-003, ADR-016 §6, D-01-20, C6)_
- **AC-6** `POST /api/projects` is `withSameOrigin`, rebuilds the body from the parsed `name`, `description`, `priority` only (`workspaceId` or any other key never reaches NestJS), calls NestJS with the live access token and a timeout, and answers `201 { id, name }` or a `BffError`. _(AGENTS.md §3.5, ADR-011, epic §8–9, §7, §11)_
- **AC-7** The client helpers shared with `auth` (Components) move to shared homes with their specs; `auth` flows behave as before (specs pass; import paths and injected `isLocale` aside). _(R17, A1, §8)_

## Out of scope

- Breadcrumb and mockup illustration (C3, H2); unsaved-changes prompt (R12); `maxLength` and grouped counter numbers (C5, §10).
- `/projects`, `/projects/[id]`: 404 until US-02-02-web / US-02-03-web (D-02-13).
- Onboarding wrapper (EPIC-06; D-01-09, C2); Edit (US-02-04-web).

## Design — web

### Route

- Page `app/[locale]/(protected)/projects/create/page.tsx`, Server Component as `account/page.tsx`: `resolveLocale`; heading block (`h1.page-title` with `tabIndex={-1}`, `p.page-subtitle`), then `<CreateProjectForm />` inside the `.card` wrapper (Design); `generateMetadata` → `projects.create.pageTitle`. No NestJS read: no Suspense gate, no `instant` export (D-02-05).
- Not in `PUBLIC_PATHS`, no `proxy.ts` change (§2).
- BFF `app/api/projects/route.ts`: `export const POST = withSameOrigin(...)` (§11).
- Next.js docs: `01-app/03-api-reference/03-file-conventions/{page,route}.md`, `.../04-functions/generate-metadata.md`.

### Components (`features/projects/`, §8)

- `index.ts`: `CreateProjectForm`. `server.ts`: `parseCreateProjectBody` only.
- Deleted (H2): `components/create-project-illustration.tsx`, its spec, its `index.ts` export.
- `types.ts`: `Priority`, `CreateProjectFormInput`, `CreateProjectValues` (`z.infer`), `CreateProjectOutcome`: `created {project}` | `field_errors {fieldErrors}` | `session_ended` | `unexpected`.
- `constants.ts`: `PRIORITIES` `['P1','P2','P3']`, `PROJECTS_QUERY_KEY` `['projects']`, `DESCRIPTION_MAX` 1000, `CREATE_PROJECT_FIELDS` `['name','priority','description']`.
- `components/create-project-form.tsx`: `<form noValidate>`, `ProjectFields`, Cancel `ButtonLink variant="outline"`, submit `Button isLoading` (`ArrowRight` `aria-hidden`). Props `{ onCreated?: (project: CreatedProject) => void }`. No `.card` inside (the page owns it, so a reuser picks its own surface, C2).
- `components/project-fields.tsx` (UI only, Edit reuses it): Name `Field required` + `Input`; `PriorityField`; Description `Field describedBy={counterId}` + `Textarea`, then the counter `<p id={counterId}>` (`useId()`, as `register-form.tsx`). Props `register`, `fieldErrors`, `descriptionLength`, `isDescriptionOverLimit`.
- `components/priority-field.tsx`: `<fieldset>` + `<legend>` (`*`); three native radios `name="priority"`, each in a `<label htmlFor>` card with label and hint; group error `<p id>` under it; radios carry `aria-invalid`, `aria-describedby`. Props `{ legend, error?, register }`.
- `hooks/use-create-project-form.ts`, as `use-register-form.ts` (RHF, `zodResolver`, `reValidateMode: 'onSubmit'`, clearing `register`, `useRef` lock, `useMutation`, session redirect, error toast) plus `useWatch` of description. Returns `register`, `fieldErrors` (texts), `descriptionLength`, `isDescriptionOverLimit` (error and length > `DESCRIPTION_MAX`), `isLoading` (pending or created), `onSubmit`.
- `requests/post-create-project.ts`: `postCreateProject(values, redirectIfEnded): Promise<CreateProjectOutcome>`, never rejects; `201` with string `id`, `name` → `created`; `401` → `session_ended` if `redirectIfEnded(body)`, else `unexpected`; else `toCreateProjectOutcome(body)`.
- `schemas/create-project-schema.ts`: `createProjectSchema` (form), `createProjectRequestSchema` (BFF).
- `utils/normalize-name.ts`: `normalizeName(value: string): string` — NFC, `/\s+/g` → one space, trim (ADR-015).
- `utils/to-create-project-outcome.ts`: by `code` (§7), `validation_failed` / `project_name_taken` with string-array `fieldErrors` of known fields → `field_errors`; else `unexpected`.
- `utils/parse-create-project-body.ts`: `parseCreateProjectBody(json): { ok: true, data } | { ok: false, error: BffError }`, as `parse-register-body.ts`.
- `utils/description-length.ts`: `descriptionLength(raw: string): number`, `raw.trim().length` (D-02-07).
- `CreatedProject = { id: string; name: string }` in `src/types/project.ts` (as `bff-error.ts`).
- New `components/ui/textarea.tsx`: `Textarea({ className, ...props }: ComponentProps<'textarea'>)`; `fieldSurface` (shared with `Input`, `components/ui/field-surface.ts`) plus `min-h-24 w-full resize-y px-3 py-2 text-sm`.
- **Deviation from R18:** the Priority card is a one-off in `priority-field.tsx`, not a `components/ui` primitive: one user (Edit reuses `ProjectFields`), §9.

Shared-helper move (AC-7; specs move along, behavior unchanged; A1 homes except `errorText`):

- `src/hooks/`: `useErrorToast`, `useSessionEndedRedirect`, importing only `lib`, `components/ui`, `@/features/i18n` (as `toaster.tsx`, §8).
- `src/lib/utils/`: `nextMacrotask`, `bffErrorCode` (unchanged); `internalReturnPath(value, isLocale)` (`isLocale` injected: `lib` imports no feature); `sessionExpiredPath`, `sessionExpiredReason` (`locale: string`, `code: SessionEndedCode`); `SessionEndedCode` from `session-ended.ts`, re-exported by `features/auth/types.ts`.
- `errorText` → `features/i18n/utils/error-text.ts`, exported from `@/features/i18n`. **Deviation from A1:** it takes `Messages`; `lib` imports no feature (§8).
- Callers: routes `api/session/clear`, `api/auth/google/start` (`isLocale` from `@/features/i18n/server`), `auth/utils/recovery-destination.ts`, `auth` hooks; `auth/server.ts` drops both re-exports.

### Form

Zod messages are api codes (§10a) shown via `errorText`; length bounds are `.refine` on UTF-16 units, not `.min` / `.max`.

- `name`: string, default `''`. `normalizeName`, then 2–100, then no `\p{Cc}`. Codes `is_string`, `min_length`, `max_length`, `control_characters`.
- `priority`: default undefined. `z.enum(PRIORITIES, { error: 'is_in' })`; missing and unknown are `is_in`.
- `description`: string, default `''`. `trim()`, `''` → `null`, ≤ 1,000 units on the trimmed text, no `\p{Cc}` except `\t\n\r`. Codes `is_string`, `max_length`, `control_characters`.
- Vectors (ADR-004, `@archipelago/shared/validation-vectors`): `storedNameVectors` → `name`, `descriptionVectors` → `description`. Accept → its `stored` (`null` for blank); reject fails, no code asserted. Code cases: name `''` → `min_length`, `a×101` → `max_length`, `"Al"`+U+0000 → `control_characters`; description `a×1001` → `max_length`; missing priority → `is_in`.
- `createProjectRequestSchema` (BFF): same `name`, `priority`; `description` also `null` or absent (→ `null`); unknown keys (`workspaceId`) stripped.
- Outcomes: `created` → `hasSucceeded = true`, `onCreated(project)` (default `router.replace('/${locale}/projects/${id}')`, as `use-sign-in-form.ts`); `field_errors` → `setError(field, { type: 'server', message: code })` in `CREATE_PROJECT_FIELDS` order, first focused; `session_ended` → return; `unexpected` → `setFocus('name')`, `await nextMacrotask()`, destructive toast `errors.unexpected`.
- `onSettled` invalidates `PROJECTS_QUERY_KEY` except on `session_ended` (C6, ADR-016 §6). No retry (none in `QueryProvider`).

### UI states

- Default: empty fields, no radio checked, counter "0 / 1000", both buttons enabled.
- Validation: error text under each failing field (Priority's under the group), first failing field focused, no request. Over 1,000 the counter is `text-destructive`; the numbers and error text say it without color.
- Duplicate: Name error `errors.project_name_taken`, values kept, Name focused.
- Loading: `Button isLoading`, "Creating…"; another click or Enter sends nothing.
- Error: destructive toast `errors.unexpected`, values kept, button idle; not orange (NFR-007).
- Success: `onCreated` (default `router.replace`).

### Design

- Mockup panel 2, content area only (D17); no breadcrumb, no illustration (C3, H2); "1,000" → "1000" (C5).
- Layout (H2), one column at every width: page `mx-auto flex w-full max-w-3xl flex-col gap-6` (48rem, centred); heading block on top, then `<div className="card p-6 sm:p-8">` with the form (`.card` from `components.css`; `p-6 sm:p-8` overrides its `p-5`). No grid, no `max-w-6xl`. No horizontal scroll at 360 px (NFR-006).
- Form `flex flex-col gap-6`. Description `Field` + counter in `flex flex-col gap-1.5`. Cards `grid grid-cols-1 gap-3 sm:grid-cols-3`. Actions `flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end`.
- Counter: `numeric text-right text-xs text-muted-foreground`, `text-destructive` when `isDescriptionOverLimit` (`cn()`).
- Priority card (`<label>`, `group`), one-off classes (§9, §9a), unchanged by H2: `rounded-md border border-input bg-card p-3 transition-colors hover:not-has-checked:bg-muted has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-aria-invalid:border-destructive`. Checked keeps `primary-soft` on hover. No pressed surface (`input`/`pressed` 2.68:1, WCAG 1.4.11). The radio (`accent-primary`) shows selection, not color alone.
- Card text (§9a `ghost` precedent): label `text-foreground`; hint `text-muted-foreground` at rest/invalid on `card`, `group-hover:text-foreground` on `muted`, `group-has-checked:text-foreground` on `primary-soft`.
- `theme.spec.ts` rows (text 4.5): `foreground`/`card`, `muted-foreground`/`card` (3 before), `muted-foreground`/`background` (subtitle), `destructive`/`background`; (non-text 3): `input`/`muted` (3.02), `destructive`/`muted`. Built; H2 adds or removes none (form text now sits on `card`, already asserted). Every other pair used (`foreground`, `primary`, `ring`, `destructive`, `border` on the card surfaces) is already asserted.
- No new token, class or string; new primitive `Textarea` only.

### Strings (en / uk in one change; parity test)

- `errors.is_in`: "Choose a priority." / «Оберіть пріоритет.»
- `errors.project_name_taken`: "A project with this name already exists. Archived projects count too." / «Проєкт із такою назвою вже існує. Архівні проєкти теж враховуються.»
- `projects.create.pageTitle`, `.heading`: "Create Project" / «Створити проєкт»; `.subtitle`: "Add a new area of focus to organize your goals." / «Додайте нову сферу фокусу, щоб упорядкувати свої цілі.»
- `projects.form.name`: "Project name" / «Назва проєкту»; `.namePlaceholder`: "e.g. Build a portfolio" / «напр., Створити портфоліо»; `.priority`: "Priority" / «Пріоритет»
- `projects.form.priorityOptions.P1|P2|P3`: `.label` "P1"…"P3" in both; `.hint` "High focus" / "Medium focus" / "Lower focus" — «Високий фокус» / «Середній фокус» / «Нижчий фокус»
- `projects.form.description`: "Description (optional)" / «Опис (необов'язково)»; `.descriptionPlaceholder`: "What is this project about?" / «Про що цей проєкт?»; `.descriptionCounter`: "{count} / {max}" in both (`formatMessage`, ungrouped, C5)
- `projects.form.cancel`: "Cancel" / «Скасувати»; `.submit`: "Create Project" / «Створити проєкт»; `.submitting`: "Creating…" / «Створення…»
- Reused: `errors.min_length`, `max_length`, `control_characters`, `unexpected`. User input is never translated (BR-032). H2 changes no string.

### BFF and data

- Adapter `lib/api/create-project.ts` (`server-only`): `createProject(values): Promise<Result<CreatedProject>>`. Path `satisfies CreateProjectData['url']`, body `satisfies CreateProjectRequestDto`; as `request-verification-email.ts` (live token, `no-store`, timeout; never throws, retries or logs); no `X-Client-Ip`. `201` shape-checked → `{ id, name }`; unreadable → `unexpectedFailure`. Else `apiFailure` with `expected: [[400,'validation_failed'],[401,'session_invalid'],[401,'session_expired'],[409,'project_name_taken']]`, `fields: ['name','description','priority']`.
- Route: `parseCreateProjectBody` (`@/features/projects/server`) on `request.json()` (unreadable → `undefined`); invalid → `400` `BffError`; ok → `Response.json({ id, name }, { status: 201 })`; failure → `sessionFailureResponse`; `catch` → `bffErrorResponse(unexpectedFailure)`. As `api/account/verification-email/route.ts`.
- UI: `400` / `409` inline (`errors.<code>`, unknown → `unexpected`); `401 session_*` → `useSessionEndedRedirect` (§7, §13, D-01-24); else toast. No NestJS body, token or Project text reaches the browser or a log (AGENTS.md §7).

### Accessibility

- Tab: Name → Priority (arrows) → Description → Cancel → Create Project; Enter in Name submits; visible focus.
- One `<label htmlFor>` per control, `<legend>` for the group; required `*` + native `required`; errors are text (WCAG 1.4.1); counter in `aria-describedby`, not a live region (C5).

### Tests (ADR-001; the plan maps them to ACs)

Schemas (sets, code cases); feature and moved lib utils (`isLocale` stubbed); hook and form with mocked `fetch` (`onCreated`, URL, invalidation, kept values, one request on double click, counter `aria-describedby` and classes incl. `numeric text-right`); `PriorityField`, `Textarea`, adapter, route; `theme.spec.ts` rows; `en`/`uk` parity. The illustration spec is deleted with its component (H2).

**M1** (manual, NFR-006, H2; no breakpoints in jsdom): `/en` and `/uk` `/projects/create` in a real browser.

- 360, 768, 1024 and 1440 px: one column (heading block above the card), no illustration, stacked Priority cards and buttons below `sm`.
- 360 px, Default and Validation (Name `A`, no Priority, 1001-char Description, submit): no horizontal scroll; `document.documentElement.scrollWidth <= innerWidth` is `true`.
- 1024 and 1440 px: the card is at most 48rem wide and centred.
- Evidence: screenshot per width and state.

## Open points

- Acceptance may promote: C2 reuse shape, `['projects']` (D-02-13), helper homes (§8), card text (§9a).

## Feedback addressed

- **H2** (acceptance comment, replaces H1): (1) illustration removed from AC-1, Route, Components (listed as deleted), UI states, Design, Accessibility, Tests; Out of scope (C3). (2) Page `max-w-3xl` column, heading block then `.card p-6 sm:p-8` around the form, placed in `page.tsx` so `CreateProjectForm` stays surface-free for reuse (C2); no grid, no `max-w-6xl`. (3) Form `gap-6`, actions `border-t border-border pt-6`. (4) Counter `numeric text-right`. (5) Priority cards unchanged. (6) M1 rewritten. No new token, component or string.
