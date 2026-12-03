---
artifact_type: specification
story: US-03-03-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-03T15:00:16Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-03T14:10:00Z, from: SPEC_REVIEW, key: stale_input }
  - { at: 2026-12-03T14:15:38Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-03T14:19:58Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-03T14:59:10Z,
      from: HUMAN_ACCEPTANCE,
      comment: "AC-5 manual check failed: at 320 px (uk locale) the app header causes horizontal scroll. Fix: at viewport width <= 359 px the header logo shows only the image, without the text 'Archipelago'; above 359 px unchanged. Add this to the spec (and its test) so the four AC-5 states have no horizontal scroll at 320 px in en and uk.",
    }
---

# US-03-03-web — Preselect the Project on Create Goal

## Summary

`/goals/create` accepts `?projectId=`: an Active Project of the Workspace is preselected (still changeable) and the back link and Cancel return to it; any other value opens an empty Project select under one neutral warning banner; no Active Project replaces the form with a "Create a project first" block. A `project_archived` refusal on submit becomes an error under the Project field instead of a toast. NestJS stays the authority (US-03-01-api AC-5, AC-6); no api or BFF change. Below 360 px the header logo shows only its mark (AC-7).

## Acceptance criteria

- **AC-1** Given `/goals/create?projectId=<id>` where `<id>` is the `id` of one of my Active Projects, when the page loads, then that Project is selected and can be changed; the back link (label = the Project's name) and Cancel go to `/<locale>/projects/<id>`; with only that preselection, leaving the page asks nothing. _(GOAL-AC-10, FR-016, GF-02 step 3, FR-050, R2, R5, R8)_
- **AC-2** Given a `projectId` that is not a UUID, empty, repeated, unknown, archived or of another Workspace, when the page loads, then nothing is selected in the Project field, one warning banner is shown above the form with the same text for every reason, back link and Cancel go to Goals, and the banner stays after I choose a Project. _(GOAL-AC-44, FR-016, GF-02 step 5, NFR-002, C3, R1, R3, R4, R9)_
- **AC-3** Given I have no Active Project, when the page loads, then the "Create a project first" block with a primary Create Project link to `/<locale>/projects/create` replaces the form, whatever `projectId` is, and no banner is shown; a failed Project read still shows today's load-error block. _(GOAL-AC-42, BR-009, C1, R10)_
- **AC-4** Given the Project I selected was archived while the form was open, when I submit and NestJS answers `project_archived`, then `errors.project_archived` is shown under the Project field with focus on it, that Project is no longer offered and the field is cleared, Name, Priority, Description and Deadline are kept, no toast is shown, and the form stays even if no Project is left (no re-read). _(GOAL-AC-40, BR-009, FR-049, C2, R7)_
- **AC-5** Given the states of AC-1 to AC-4, then none has horizontal page scroll at 320 px in `en` and `uk` (long Project names, banner and block text wrap) and every new text exists in `en` and `uk`. _(NFR-006, BR-032, R11, R12)_
- **AC-6** Given the page is entered without `projectId`, then it behaves as today: manual Project choice, back link and Cancel to Goals, unsaved-changes question when any value differs from the opening ones, success opens `/goals/[id]` (also from a Project). _(FR-016, FR-050, GOAL-AC-08, R6)_
- **AC-7** Given the app header at a viewport width <= 359 px, then its logo link shows only the mark, no visible "Archipelago", with accessible name and target unchanged; from 360 px unchanged. Other pages keep the full logo. _(NFR-006, Foundations Mobile, HUMAN_ACCEPTANCE comment 2026-12-03T14:59:10Z)_

## Out of scope

- The Create Goal button on Project Details (US-03-10-web, R14): this story only accepts the URL.
- Re-reading the Project list after a refusal (C2); no `GET /projects/:id` for the check (R1).
- Onboarding wizard (D-01-09, EPIC-06): only kept possible, `CreateGoalForm` works with `projects` and `onCreated` alone (R13).
- D-03-01, D-03-11, D-03-12: already delivered; new links and buttons use `ButtonLink` / `GuardedLink`, no own focus styles (R15).
- Other header parts (Menu button, language control, profile) and the auth/error page logos: unchanged.
- Api contract and BFF: unchanged; `409 project_archived` already passes through `lib/api/create-goal.ts` and `POST /api/goals`.

## Design — web

### Route

- Path `app/[locale]/(protected)/goals/create/page.tsx`, unchanged; `projectId` is a query parameter, no nested route (§6.1 5).
- Page is not `async`, typed `PageProps<'/[locale]/goals/create'>`, renders only `<Suspense fallback={<CreateGoalFallback />}><CreateGoalGate params searchParams /></Suspense>`; `generateMetadata` unchanged; no `PageHeader` in the page any more.
- `searchParams` is a `Promise` and a request-time API (`next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` → `searchParams`); the page passes it unawaited, the gate awaits it (pattern 06; precedent `EditProjectGate`).
- The header moves into the gate (the back link depends on the read). Gate and fallback each render `PageHeader` with the same title and subtitle; the fallback's back link is Goals.
- No redirect. Eligibility is "the value is the `id` of one of the Active Projects" from `requireActiveProjects` (Workspace-scoped, ADR-011), so the reason for an unusable value is never known (R1).

### Components (web-patterns §8; `features/goals/`)

- `components/create-goal-gate.tsx` (Server): props `{ params, searchParams }`. Branches in order: `projects === null` → Goals header + `CreateGoalLoadError`; empty list → Goals header + `CreateGoalNoProjects`; else `origin = resolveCreateGoalOrigin(locale, projects, await searchParams)` → `PageHeader` `backHref={origin.href}`, `backLabel` = `origin.project.name` when `kind === 'project'`, else `appShell.nav.goals` (as `EditProject` picks its label) + `div.form-column` holding `Banner tone="warning"` (texts from `getMessages(locale)`) when `unavailable`, then `div.card.form-card` with `CreateGoalForm projects initialProjectId={origin.project?.id} returnHref={origin.href}`. The gate only branches and renders.
- `components/create-goal-no-projects.tsx` (Server, new, prop `locale`): `StateBlock` icon `Layers`, tone `bg-primary-soft text-primary`, title, text, action `ButtonLink` + `Plus` icon to `/<locale>/projects/create` (precedent `project-list-empty.tsx`).
- `components/create-goal-form.tsx` (Client): optional props `initialProjectId?`, `returnHref?`; Cancel `href` = `returnHref ?? /<locale>/goals`; Project options = the hook's `offeredProjects`.
- `components/create-goal-fallback.tsx` (Client): adds the `PageHeader` before the unchanged skeleton.
- `hooks/use-create-goal-form.ts`: signature `useCreateGoalForm({ projects, initialProjectId, returnHref, onCreated })`; see Form.
- `schemas/create-goal-query-schema.ts` (new): `createGoalQuerySchema = z.object({ projectId: z.string().optional().catch('') })` (pattern 06, pattern 04 last bullet; precedent `edit-return-schema.ts`).
- `utils/create-goal-origin.ts` (new, pure): `resolveCreateGoalOrigin(locale: Locale, projects: ProjectOption[], query: Record<string, string | string[] | undefined>): CreateGoalOrigin`; parses `query` with `createGoalQuerySchema` and builds `href` (precedent `editReturnTarget`, which returns its `href`).
- `types.ts`: `CreateGoalOrigin = { kind: 'goals'; href: string } | { kind: 'unavailable'; href: string } | { kind: 'project'; href: string; project: ProjectOption }`.
- `styles/components.css`: new class `.form-column` = `flex w-full max-w-3xl flex-col gap-6` (page form column: an optional banner above the form card), comment like its neighbours (pattern 09: second occurrence moves to one home).
- `features/projects/components/edit-project.tsx` (changed): its column `div` uses `form-column` instead of the copied utilities; markup and behaviour otherwise unchanged (its specs assert no class, ADR-001).
- `components/layout/logo-mark.tsx` (changed): new optional prop `isCompactBelowXs?: boolean` (default `false`); when `true` the name is in a `span` with `sr-only xs:not-sr-only` (hidden below `xs` = 360 px; precedent `profile-menu.tsx`; pattern 09 `xs:`). Without the prop: as today.
- `components/layout/brand-link.tsx` (changed): renders `<LogoMark name={messages.common.appName} isCompactBelowXs />` instead of `<Logo />`; classes, ", Dashboard" suffix and href unchanged. Other `Logo`/`LogoMark` users unchanged.
- Unchanged: `goal-fields.tsx` (renders the `projects` it gets and the `projectId` error), `to-create-goal-outcome.ts`, `post-create-goal.ts`, `lib/api/create-goal.ts`, `app/api/goals/route.ts`, `index.ts` exports.

`createGoalQuerySchema` → `projectId` (R4: absent is the only "no value"; `.catch('')` never drops a present value to `undefined`):

- Key absent → `undefined`.
- A string, `''` included → that string.
- A repeated key (array) or any non-string → `''`, which is no option's `id` (ids are UUIDs).

`resolveCreateGoalOrigin` on the parsed `projectId`:

- `undefined` → `goals`, `href` `/<locale>/goals`.
- A string equal to an option's `id` (exact, case-sensitive) → `project`, `href` `/<locale>/projects/<project.id>` (the id comes from the list, never from the query).
- Any other string (`''`, non-UUID, unknown, archived, foreign, from a repeated key) → `unavailable`, `href` `/<locale>/goals` (R4).

`origin.href` is the target of the back link and Cancel (R2, R3); the label is `project.name` (escaped text) for `project`, `appShell.nav.goals` otherwise.

### Form

- Fields and Zod schema unchanged (US-03-01-api rules and vectors untouched); `projectId` stays required, so a cleared Project gives the existing required error on the next submit.
- Opening value: `defaultValues.projectId = initialProjectId ?? ''`.
- `hasChanges` compares the five raw values with the opening ones (name, description, deadline against `''`, priority against none, `projectId` against `initialProjectId ?? ''`). The preselection alone is no change; changing the Project is (R8). Cancel never asks.
- Cancel: `handleCancel` awaits `leave()`, then `router.push(returnHref ?? '/<locale>/goals')` (pattern 08), the same target as the Cancel `href` (R2, R3).
- Hook state `refusedProjectIds: string[]`; returned `offeredProjects = projects` minus those ids.
- On outcome `project_archived` (in `handleValid`): add the submitted `projectId` to `refusedProjectIds`; `form.setValue('projectId', '')`; `form.setError('projectId', { type: 'server', message: 'project_archived' }, { shouldFocus: true })`; no toast, no `nextMacrotask`. Text = `errorText(messages, 'project_archived')`, the existing `errors.project_archived` (en and uk exist). The mapping lives in the hook; the adapter and `CreateGoalOutcome` stay (R7).
- Other outcomes unchanged: `field_errors` under fields; `unexpected` → Name focus + `errors.unexpected` toast (FR-049); `session_ended` → nothing; success `router.replace('/<locale>/goals/<id>')`.
- Choosing a Project clears its error (existing `register` `onChange`). The submit button is never disabled for errors.
- Existing tests change on purpose (requirement change FR-049 + README, not tampering): the `project_archived` toast and Name-focus cases in `use-create-goal-form.spec.tsx` and `create-goal-form.spec.tsx` now expect the field error, focus on Project and no toast; `create-goal-gate.spec.tsx` (empty list rendered the form) changes with AC-3; the page header moves into the gate and the fallback (pattern 06), so `goals/create/page.spec.tsx` (asserts an `async` page rendering `[PageHeader, Suspense]`) and `create-goal-fallback.spec.tsx` (fallback gains the header) change too (AGENTS §6: a moved header, not a hidden defect).

### UI states

- Loading: header (Goals link, title, subtitle) + form-card skeleton with `role="status"` text.
- Load error: Goals header + `CreateGoalLoadError` (retry), as today.
- No Active Project: Goals header + block; no banner, no form (AC-3).
- From Project: Project-name header + form, Project selected (AC-1).
- Unusable `projectId`: Goals header + warning banner above the card + form, placeholder selected (AC-2). Rendered by the Server gate: no client state, so it stays (C3).
- No `projectId`: as today (AC-6).
- Submitting, validation and server errors, success: unchanged.
- Project archived meanwhile: AC-4; an empty select is possible.

### Design

- Mockup `docs/design/mockups/epic-03-goals/06-create-goal.html`: states From Project, Project archived meanwhile, Project not available, No active project.
- README → EPIC-03 "Create from a Project" and Foundations (back link names its parent; banner = lasting state; state block replaces content; one primary action); §6.1 5.
- Existing `Banner`, `StateBlock`, `ButtonLink`, `PageHeader`, `card`, `form-card`, `Select`; no new token or primitive. One new class: `.form-column` (`components.css`), shared with Edit Project (pattern 09). The card stays `card form-card` inside it.

### Strings (`goals.create`, `en.json` and `uk.json`; the parity test covers them)

- `unavailable.title` — en "This project is not available" / uk "Цей проєкт недоступний"
- `unavailable.text` — en "Goals can be created only in your active projects. Choose one below." / uk "Цілі можна створювати лише у ваших активних проєктах. Оберіть один із них нижче."
- `noProjects.title` — en "Create a project first" / uk "Спочатку створіть проєкт"
- `noProjects.text` — en "Every goal belongs to an active project, and you have none yet." / uk "Кожна ціль належить до активного проєкту, а у вас поки немає жодного."
- `noProjects.action` — en "Create Project" / uk "Створити проєкт"
- Reused: `errors.project_archived`, `appShell.nav.goals`, `goals.form.*`. Project names are shown as stored (BR-032).

### BFF and data

- Read: `requireActiveProjects(locale)` (one cached `GET /projects?status=active`, session redirect on `session_*`); no new adapter, handler or api-client call.
- Submit: `POST /api/goals` → `POST /api/v1/goals` unchanged; `409 project_archived` arrives as `{ kind: 'project_archived' }` (US-03-01-api v3 AC-5 item 4: `409 project_archived`, no `fieldErrors`).
- Authority: the URL only chooses the preselection; any `projectId` sent meets the server checks (GOAL-AC-40, GOAL-AC-44, NFR-002).
- Session: no token or cookie reaches the client; props carry Project `id` and `name` only.

### Accessibility

- Banner `tone="warning"` is `role="alert"` with heading, icon and text (not color alone).
- The Project error is linked by `Field` (`aria-describedby`, `aria-invalid`) and takes focus (pattern 10a).
- Back link (`GuardedLink`), Create Project (`ButtonLink`) and Cancel (modified-click bypass kept) are links; tab order unchanged.
- Header logo below 360 px: the mark stays `aria-hidden`; the link is named by the hidden app name + ", Dashboard" (AC-7).
- 320 px: `Banner` and `StateBlock` wrap; the back link wraps a long Project name; one column below `sm` (AC-5).

## Open points

- The back link label goes from "Goals" (fallback) to the Project name when the gate streams in; accepted to keep the frame at once (pattern 06).
- An uppercase UUID matches no option and gets the banner; deliberate, no normalization.
- Dependency v3 (AC-5 C1 order): a `404 project_not_found` or `403 forbidden` for `projectId` cannot come from this form (options are the caller's Active Projects); if one does, `toCreateGoalOutcome` maps it to `unexpected` (toast, FR-049). No new branch.
- AC-7 tests (jsdom: classes asserted, as `profile-menu.spec.tsx`): `brand-link.spec.tsx` — app-name `span` has `sr-only xs:not-sr-only`, name and href unchanged en/uk; `logo-mark.spec.tsx` — without the prop no `sr-only`.
- Test vectors for the plan: `createGoalQuerySchema` (absent → `undefined`; `'x'`, `''` kept; array → `''`); `resolveCreateGoalOrigin` (absent, usable, uppercase, `''`, non-UUID, unknown, array; `kind` and `href` each); gate branches incl. no projects with and without `projectId`; hook (preselection not a change, changed Project is, refusal incl. empty select, no toast); strings parity.
- AC-5 at 320 px cannot be shown in jsdom: the plan adds a manual check row (stage-contract → Manual checks) — at 320 px width, the four new states (From Project with a long unbroken Project name, Project not available, No active project, Project archived meanwhile) show no horizontal page scroll in `en` and in `uk`, and at 320 px the header logo shows only the mark while at 360 px it shows the mark and "Archipelago" (AC-7); evidence: a screenshot or `document.documentElement.scrollWidth <= 320` per state and locale. Automated tests cover the strings half of AC-5.
- `edit-project-fallback.tsx` keeps its own column classes (a skeleton card); not needed by the story, left.
- Promote candidate (HUMAN_ACCEPTANCE): pattern 09 line for `.form-column` (a page form column with a banner above `card form-card`).

## Feedback addressed

- **HUMAN_ACCEPTANCE comment (AC-5 failed at 320 px, uk, app header overflow):** new AC-7 (header logo shows only the mark at <= 359 px, unchanged from 360 px); AC-5 now names both locales; Components: `logo-mark.tsx`, `brand-link.tsx`; Accessibility: link name kept; Open points: AC-7 tests, manual check in en and uk plus the logo at 320/360 px.
