---
artifact_type: specification
story: US-03-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T19:00:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
risk: normal
---

# US-03-06-web — Edit Goal page

## Summary

A signed-in user opens `/goals/[id]/edit` from Goal Details or an editable Goals List row and changes the Name, Description, Priority and Deadline of an Active or Completed Goal. The Project is text, there is no Progress. Save, Cancel and the back link return to where Edit was opened (D-03-26). It is the Edit Project page applied to Goals, calling `PATCH /api/v1/goals/:id` (`updateGoal`, US-03-06-api) through a new BFF route.

## Acceptance criteria

- **AC-1** Given an Active or Completed Goal that is not archived and whose Project is not archived, then Goal Details has an Edit action (`outline`, pencil) and its Goals List row an Edit icon action (`ghost`, at every width); an archived Goal or a Goal of an archived Project has neither. Edit opens `/goals/[id]/edit` with Name, Priority, Description (with counter) and Deadline filled, the Project as text with its hint, and no Progress. _(FR-018, GOAL-AC-20, GOAL-AC-21, BR-010, §2.2 item 9, §6.1 corrections 3, 4, README "List row actions", "Details actions", "Create and Edit")_
- **AC-2** Given valid values, when I save, then the page is replaced by where Edit was opened (the Goals List in its `view`/`status`/`projectId`/`priority`, otherwise Goal Details), no notification, saved state shown. Given invalid values, then errors show under the fields on submit (the Create Goal vectors; a partly typed Deadline is `calendar_date`), the button is not disabled, editing a field clears its error. Given `409 goal_name_taken`, then the error shows under Name. Given any other failure (timeout, `5xx`, `403`/`404` on save), then an error toast shows, the values stay, nothing is retried. An unchanged Save submits. _(GOAL-AC-11, BR-008, BR-007 D29, D-03-06, D-03-16, D-03-19, D-03-26, D-02-20, FR-049, ADR-016 §6)_
- **AC-3** Given `409 stale_write`, then the "changed elsewhere" `Banner` (`warning`) shows above the form, the page re-reads the Goal and the form remounts (keyed by `version`) with the latest values, Save stays locked until the re-read ends, the next save uses the new `version`. A re-read with the same `version` clears the banner and shows `errors.unexpected`. Back during the re-read leaves without asking (D-02-26, accepted). _(GOAL-AC-29, NFR-003, ADR-012 "web", ADR-016 §1, D-02-26)_
- **AC-4** Given `409 goal_archived` or `409 project_archived` on Save, then a `warning` toast names the cause (C1) and the page is replaced by Goal Details, whatever the origin. Given the edit URL of an archived Goal or of a Goal of an archived Project, then it is replaced by Goal Details, no toast. _(GOAL-AC-29, BR-011, §2.3 item 3, §2.4, D-03-25, D-03-26, C1)_
- **AC-5** Given values that differ from the opening ones, when I leave by anything but Cancel (link, navigation, browser Back, language toggle, Log out), then the Unsaved Changes dialog offers Stay on Page / Discard Changes. Cancel and the back link return to where Edit was opened without a question; an unchanged or just-saved form asks nothing. Enter in a single-line field or the Priority group moves to the next field and from Deadline to the submit button, in Description it adds a line; Ctrl/Cmd+Enter or the button submits. _(FR-050, FR-051, NFR-005, D-02-23, D-02-24, D-02-25, C2, D-03-26)_
- **AC-6** Given the page, then Loading shows a form skeleton, a read failure the Goal load-error block with Try again, an unknown or malformed ID Not Found, another Workspace's Goal Access Denied (no detail); no horizontal scroll at 320 px; every string in `en` and `uk`. _(GOAL-AC-42, GOAL-AC-39, NFR-006, BR-032, D-02-18, ADR-011)_

## Out of scope

- Archive, Reopen, Mark as Completed (US-03-07/08); Progress editing (EPIC-05); changing the Project (GOAL-AC-09, the api rejects it).
- Fixing D-02-26; reading `validity.badInput` in the leave guard (C2: raw values only, as Create Goal).
- api or OpenAPI work; a new shared vector set (ADR-004: the three existing sets are imported).
- Packet quotes with no behavior of their own here: ADR-004 and ADR-011 (api-owned, met through AC-2 and AC-6), D-03-12 (ring already in `priority-field.tsx`), D-03-17 and D-03-22 (shapes read under "BFF and data").

## Design — web

### Route

`app/[locale]/(protected)/goals/[id]/edit/page.tsx`, not async (`[id]` is a fallback param, pattern 06): `generateMetadata` (`goals.edit.pageTitle`) and `<Suspense fallback={<EditGoalFallback />}><EditGoalGate params searchParams /></Suspense>`. The existing `goals/[id]/not-found.tsx`, `(protected)/forbidden.tsx` and `error.tsx` are reused. Next.js docs (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`): `03-file-conventions/page.md`, `dynamic-routes.md`, `04-functions/redirect.md`, `forbidden.md`, `not-found.md`.

### Components and files (`apps/web/src`, roles per pattern 08)

- `app/api/goals/[id]/route.ts` (new): `PATCH = withSameOrigin(...)` as `app/api/projects/[id]/route.ts`: `parseUpdateGoalBody`, `updateGoal(id, data)`, `200 { id }`, `sessionFailureResponse`, `bffErrorResponse(unexpectedFailure)` on throw.
- `lib/api/update-goal.ts` (new, `server-only`): `updateGoal(id, UpdateGoalRequestDto): Promise<Result<{ id: string }>>`, path `'/api/v1/goals/{id}' satisfies UpdateGoalData['url']`, one call, no retry, no log (precedent `update-project.ts`). `200` + `isGoalBody` → `{ id }`. `apiFailure` expected: `[401, session_invalid]`, `[401, session_expired]`, `[409, goal_name_taken]`, `[409, stale_write]`, `[409, project_archived]`, `[409, goal_archived]`; fields `name`, `description`, `priority`, `deadline`; `goal_name_taken` gets `fieldErrors.name`.
- `lib/api/get-goal.ts` (change): `Goal` gains `version: number`, `isGoalBody` checks it (integer ≥ 1), `getGoal` and `list-goals.ts` carry it (both DTOs have it: D-03-17, D-03-22); spec fixtures gain `version`. `projectId` is not needed.
- `components/edit-goal-gate.tsx` (server): `resolveLocale`, `editGoalReturnTarget`, `requireGoal` (reused: `forbidden()`, `notFound()`, session redirect), `null` → `GoalLoadError`, `!isGoalEditable` → `redirect(Details, RedirectType.replace)`, else `<EditGoal goal returnTo />`.
- `components/edit-goal.tsx` (client): `PageHeader` (back link `returnTo.href`, label `appShell.nav.goals` when `toList` else `goal.name`), stale `Banner` above a `.card p-6 sm:p-8` holding `<EditGoalForm key={goal.version} …>`; uses `useStaleEdit(goal.version)`.
- `components/edit-goal-form.tsx` (client): `noValidate`, `onKeyDown={handleFormEnterKeyDown}`, `GoalFields` with the Project text and no Progress, `form-actions` (Cancel `ButtonLink` with `isModifiedClick`; submit with `Check`).
- `components/goal-fields.tsx` (change): the Project control and Progress block become the create-only parts; Name, Priority, Description and Deadline are one markup for Create and Edit, no copy. Mechanism (slots or split) is the plan's; Create Goal behavior, registration order and tests unchanged.
- `components/goal-project-text.tsx` (new): label `goals.form.project`, Project name (`bg-muted` rounded, `layers` icon, `min-h-10`, `wrap-anywhere`), hint `goals.edit.projectHint`; mockup 13.
- `components/edit-goal-fallback.tsx` (client): skeleton as `EditProjectFallback`, heading `goals.edit.heading`.
- `components/goal-edit-link.tsx` (new): `ButtonLink` outline + `Pencil`, `goals.details.edit`, href `/{locale}/goals/{id}/edit` (no origin, so Details); placed in `goal-details.tsx` `PageHeader` `actions` when `isGoalEditable`.
- `components/goal-table.tsx` (change): new prop `filters: GoalListFilters` (passed by `goal-list-gate.tsx`); an editable row gets a `ghost` `icon` `ButtonLink` (`Pencil`, `aria-label` `goals.list.edit`) to `editGoalHref`.
- `hooks/use-edit-goal-form.ts` (new): mirror of `use-edit-project-form.ts`: submit lock, `hasLeft`, sentinel and `arm` after a stale re-read with no new version, Activity reset, `register` clearing errors, Deadline element ref for `badInput` (as `use-create-goal-form.ts`), field errors in `UPDATE_GOAL_FIELDS` order, `unexpected` → focus Name, `nextMacrotask`, error toast. `useUnsavedChangesGuard(hasChanges, () => {})`; `hasChanges` compares raw `name`, `priority`, `description ?? ''`, `deadline ?? ''` with the opening ones. Outcomes: `updated` → `leaveFor(returnHref)`; `archived` → warning toast by `cause`, `leaveFor(Details)`; `stale` → `dropSentinel()`, `onStale()`; `field_errors`; `session_ended` → nothing; `unexpected`. Cancel: `leave()`, `router.replace(returnHref)`.
- `src/hooks/use-stale-edit.ts` (moved): from `features/projects/hooks/use-edit-project.ts`, renamed `useStaleEdit(version)` (pattern 08: ≥2 features). Behavior unchanged; `edit-project.tsx` and the hook's spec follow.
- `requests/patch-update-goal.ts` (new): `patchUpdateGoal(id, values & { version }, redirectIfEnded): Promise<UpdateGoalOutcome>`; `200` → `updated`, `401` → `session_ended`/`unexpected`, else `toUpdateGoalOutcome`; never rejects.
- `utils/to-update-goal-outcome.ts` (new): by `code`: `validation_failed`/`goal_name_taken` → `field_errors` (known fields, else `unexpected`); `stale_write` → `stale`; `goal_archived` → `{archived, cause:'goal'}`; `project_archived` → `{archived, cause:'project'}`; else `unexpected`.
- `utils/parse-update-goal-body.ts` (new): as `parse-create-goal-body.ts` with `updateGoalRequestSchema`; an unknown field path → `validation_failed` without `fieldErrors`. Exported by `server.ts`.
- `utils/edit-goal-return-target.ts` (new): `editGoalReturnTarget(locale, goalId, query): EditGoalReturnTarget`: `from=list` → `goalListHref(locale, goalListFilterSchema.parse(query))`, `toList: true`; anything else → `/{locale}/goals/{goalId}`, `toList: false`. No query value becomes a path (pattern 04).
- `utils/edit-goal-href.ts` (new): `editGoalHref(locale, id, filters)` = `/{locale}/goals/{id}/edit?from=list` plus the non-default filters (keys and omissions as `goalListHref`).
- `utils/goal-view-state.ts` (change): `isGoalEditable(goal)` = `!goal.archived && !goal.project.archived`.
- `utils/goal-resolver.ts` (change): `goalResolver(schema, readDeadline)` so Create and Edit share the D-03-19 rule; Create behavior unchanged.
- `schemas/edit-goal-return-schema.ts` (new): `{ from: z.enum(['list']).optional().catch(undefined) }`.
- `schemas/update-goal-schema.ts` (new): `updateGoalSchema = createGoalSchema.omit({ projectId: true })`; `updateGoalRequestSchema = createGoalRequestSchema.omit({ projectId: true }).extend({ version })`, `version` integer 1–`GOAL_VERSION_MAX`.
- `types.ts`, `constants.ts`, `index.ts`, `server.ts`: `UpdateGoalFormInput`, `UpdateGoalValues`, `UpdateGoalOutcome` (`updated`, `field_errors`, `stale`, `archived` + `cause`, `session_ended`, `unexpected`), `EditGoalReturnTarget { href; toList }`; `UPDATE_GOAL_FIELDS = ['name','priority','description','deadline']`, `GOAL_VERSION_MAX = 2147483647`; `index.ts` exports `EditGoalFallback`, `EditGoalGate`; `server.ts` exports `parseUpdateGoalBody`.

### Form

Tab order: `name`, Project text (not a field), `priority`, `description`, `deadline`. Opening values: the Goal's Name, Priority, Description `?? ''`, Deadline `?? ''`. Submit sends `{ name, priority, description, deadline, version }`; `version` is the one read, never a field; `projectId` is never sent.

- `name`: stored form 2–100 UTF-16 units, no control characters. `nameField`; `storedNameVectors`.
- `priority`: `P1|P2|P3`, the Goal's own checked. `priorityField`.
- `description`: trimmed, ≤1,000, blank → `null` (D-03-06). `descriptionField`; `descriptionVectors`.
- `deadline`: `''` → `null`, else a real `YYYY-MM-DD` (D-03-16); `badInput` → `calendar_date` (D-03-19). `isCalendarDate`, `deadlineValue`; `deadlineVectors`.
- `version` (BFF request schema only): integer 1–2147483647; a bad one has no field error (as Edit Project).

`update-goal-schema.spec.ts` runs the three vector sets as `create-goal-schema.spec.ts` does, and checks the request schema: unknown keys (`projectId`, `status`, `progress`) stripped, absent/`null` description and deadline accepted, `""` deadline rejected.

### UI states

- Loading: skeleton (heading, back-link bar, three field blocks) and `sr-only` `common.loading`.
- Saving: button `isLoading`, "Saving…"; locked from submit until the route changes, and after `archived` or a stale outcome until the re-read ends.
- Errors, banner, toasts: per ACs. Success: no notice.
- The mockup's "Loading" state is the Saving button; the route skeleton is separate.

### Design

Mockup `13-edit-goal.html` (all eight states), `09-goal-details.html` (Edit action), `01-goals-list.html` (row pencil), `epic-02-projects/04-edit-project.html` (banner). README: back link above the title naming the parent, `form-column`, `form-actions` with Cancel (outline) left of the single primary action, errors on submit. No new token or class.

### Strings

New `goals.edit.*`, `goals.details.edit`, `goals.list.edit`; reused: `goals.form.*` (labels, Cancel, `calendar_date`, `goal_name_taken`), `appShell.nav.goals`, `errors.unexpected`, `common.loading`.

- `goals.edit.pageTitle`: "Edit Goal · Archipelago" / "Редагувати ціль · Archipelago"
- `goals.edit.heading`: "Edit Goal" / "Редагувати ціль"
- `goals.edit.subtitle`: "Change the name, priority, description or deadline." / "Змініть назву, пріоритет, опис або дедлайн."
- `goals.edit.projectHint`: "A goal's project can't be changed." / "Проєкт цілі змінити не можна."
- `goals.edit.submit`: "Save Changes" / "Зберегти зміни"
- `goals.edit.submitting`: "Saving…" / "Збереження…"
- `goals.edit.goalArchivedNotSaved`: "This goal was archived, so your changes weren't saved." / "Цю ціль заархівували, тому зміни не збережено."
- `goals.edit.projectArchivedNotSaved`: "This goal's project was archived, so your changes weren't saved." / "Проєкт цієї цілі заархівували, тому зміни не збережено."
- `goals.edit.stale.title`: "This goal was changed somewhere else" / "Цю ціль змінили в іншому місці"
- `goals.edit.stale.text`: "The form now shows the latest saved values. Make your changes again and save." / "Форма показує останні збережені значення. Внесіть зміни ще раз і збережіть."
- `goals.details.edit`: "Edit" / "Редагувати"
- `goals.list.edit`: "Edit {name}" / "Редагувати {name}"

### BFF and data

- Read: `getGoal` (`GET /goals/:id`) via `requireGoal`, server only, plus `version`. Details and the List are server reads, so they are fresh after Save (ADR-019, epic §7); no list query to invalidate.
- Write: browser `PATCH /api/goals/{id}` → route handler → `updateGoal` → `PATCH /api/v1/goals/:id` (api spec: `400`, `401`, `403`, `404`, `409` codes). The handler forwards only the five known keys; no token or session value reaches the browser.
- Errors: `goal_name_taken`/`validation_failed` under the field; `stale_write` banner + re-read; `goal_archived`/`project_archived` warning toast + Details; `session_invalid`/`session_expired` via `useSessionEndedRedirect` (guard silent, D-02-24); any other code, timeout or network error → `errors.unexpected` toast, form kept.
- `useMutation` with `patchUpdateGoal`; no automatic retry (ADR-012, ADR-016 §6); nothing to invalidate in `onSettled`. No session write on this page.

### Accessibility

Project text is a `<p>` labelled by "Project" (`aria-labelledby`); Edit links have accessible names; Tab order = visual order; errors are text under the field, not color alone; stale banner as in Edit Project; no horizontal scroll at 320 px (`form-column`, `wrap-anywhere`).

## Open points

- The `GoalFields` mechanism and the `useStaleEdit` move are the plan's to cost; the constraint is no copy of the four shared controls and no behavior change in Create Goal or Edit Project.
- Manual check for the plan's matrix (not automatable; D-03-19, C2): in a real browser a partly typed Deadline gives `calendar_date` on Save and no guard question on a Goal with no Deadline; Enter and Ctrl/Cmd+Enter on the real form; 320 px layout of the form and the list row actions. Evidence per `stage-contract.md` "Manual checks".
