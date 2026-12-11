---
artifact_type: implementation_plan
story: US-04-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T18:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-07-web — Plan

## Approach

Edit is a second `FormDialog` owner (`EditContribution`) rendered as a sibling after the list, so
Add's triggers keep Add's context (C4). The row's Edit action calls a Context `open(row, event)`. A sibling hook `useEditContributionForm` and the markup
`ContributionFormView`, extracted from `ContributionForm` (its props stay), give one field markup
for Add and Edit. The browser calls a new BFF `PATCH /api/contributions/[id]`, a clone of
`app/api/goals/[id]/route.ts`. The two Create refusal helpers move to one shared `lib/api` file.

## Changes

Paths are under `apps/web/src/` unless noted. `F` = `features/contributions/`. Order: types →
utils/schemas → requests → hooks → components → layout → BFF. Each line: `#. file (action) — what (AC)`.

1. `lib/api/list-contributions.ts` (modify) — `ContributionRow` gains `version: number`, `goal.archived`, `project.archived`; `toRow` shape-checks and keeps them (1, 3).
2. `lib/api/contribution-refusals.ts` (create, `server-only`) — moved from `create-contribution.ts`: `DATE_REFUSALS`, `withFormCodes(failure): ApiFailure`; new `withDateRefusal(failure): ApiFailure` (4).
3. `lib/api/create-contribution.ts` (modify) — imports #2; `withRefusedField` = `withDateRefusal` + its Goal branch; no behavior change (4).
4. `lib/api/update-contribution.ts` (create, `server-only`) — `updateContribution(id: string, body: UpdateContributionRequestDto): Promise<Result<{ id: string }>>`, shaped as `update-goal.ts`: path `satisfies UpdateContributionData['url']`, rebuilt body `satisfies UpdateContributionRequestDto`, `200` needs a string `id`. `apiFailure` expects 401 `session_invalid`/`session_expired`, 422 `date_in_future`/`goal_not_active_on_date`, 409 `week_finalized`/`stale_write`/`project_archived`/`goal_archived`, 404 `contribution_not_found`, 403 `forbidden`; `fields: ['date','durationMinutes','note']`; result passes `withFormCodes`, then `withDateRefusal` (3, 4).
5. `F/types.ts` (modify) — add `EditableContribution` (`Pick<ContributionListItem, 'id'|'version'|'date'|'durationMinutes'|'note'|'goal'|'project'>`), `UpdateContributionBody` (`{date; durationMinutes; note: string|null; version}`), `UpdateContributionField`, `UpdateContributionFieldErrors`, `UpdateContributionOutcome` (`updated` | `field_errors` | `session_ended` | `unexpected`), `ContributionFormState` (the members the markup reads; `goals`, `goalId`, `handleGoalChange`, `dayTotalWarning` optional), `EditContributionValue` (`{ open: ((row: EditableContribution, event: MouseEvent<HTMLElement>) => void) | null }`) (1–6).
6. `F/constants.ts` (modify) — `UPDATE_CONTRIBUTION_FIELDS = ['date','durationMinutes','note']` (4).
7. `F/utils/is-editable-contribution.ts` (create) — `isEditableContribution(row: Pick<ContributionListItem,'weekFinalized'|'goal'|'project'>): boolean`: none of the three flags (1).
8. `F/utils/to-edit-values.ts` (create) — `toEditValues(row: EditableContribution): ContributionFormInput`: Hours whole hours, Minutes two digits, `goalId` = row's Goal, `note ?? ''` (2).
9. `F/schemas/contribution-form-schema.ts` (modify) — `updateContributionRequestSchema: z.ZodType<UpdateContributionBody, unknown>` per spec → Form; Create's duration chain extracted once as `durationMinutesField` and used by both (3, 4).
10. `F/utils/parse-update-contribution-body.ts` (create) — `parseUpdateContributionBody(json): {ok:true; data: UpdateContributionBody} | {ok:false; error: BffError}` like the Create parser; a path outside `UPDATE_CONTRIBUTION_FIELDS` (so `version`) → `validation_failed` with no `fieldErrors` (3).
11. `F/server.ts` (modify) — export #10 (3).
12. `F/utils/to-update-contribution-outcome.ts` (create) — `toUpdateContributionOutcome(body: unknown): UpdateContributionOutcome` (only `field_errors` or `unexpected`): `field_errors` for `validation_failed` and the three `DATE_REFUSAL_CODES` carrying `date`/`durationMinutes`/`note` codes; else `unexpected` (4).
13. `F/requests/patch-update-contribution.ts` (create) — `patchUpdateContribution(id: string, body: UpdateContributionBody, redirectIfEnded: (body: unknown) => boolean): Promise<UpdateContributionOutcome>`: `PATCH /api/contributions/<encodeURIComponent(id)>`; `200` → `updated`; `401` → `session_ended` when `redirectIfEnded`, else `unexpected`; other → #12; throw → `unexpected` (3–5).
14. `F/utils/clear-on-change-register.ts` (create) — `clearOnChangeRegister(form): UseFormRegister<ContributionFormInput>`: the "editing clears the field's error" wrapper now inline in `use-contribution-form.ts` (uses `toErrorKey`). One helper for two hooks (4).
15. `F/hooks/use-contribution-form.ts` (modify) — only `register` comes from #14.
16. `F/hooks/use-edit-contribution-form.ts` (create) — `useEditContributionForm(row: EditableContribution, today: string): ContributionFormState`. RHF with `contributionFormSchema`; defaults and baseline = `toEditValues(row)` kept in `useState`; `hasChanges` on raw date/hours/minutes/note; `useUnsavedChangesGuard(hasChanges, close, 'dialog')`; mutation `patchUpdateContribution(row.id, {date, durationMinutes, note, version: row.version}, redirectIfEnded)`; `onSettled` invalidates `CONTRIBUTIONS_QUERY_KEY` unless `session_ended` (F2). `updated` → `await leave()`, `close()`. `field_errors` → `setError` per field (`durationMinutes` → `DURATION_ERROR_KEY`), focus the first through `FIELD_FOCUS_TARGET`. `unexpected` → `hasSaveFailed`, focus `submitRef`. Lock `useRef`, `handleCancel`, `handleDismiss` as in Add. No `requestId`, day-total, `router.refresh()`, toast or retry. Returns `fixedGoal = {id, name, projectName}` from the row (2–6).
17. `F/hooks/use-edit-contribution-state.ts` (create) — `useEditContributionState(today: string | null)`: `useFormDialogState()` plus the `row` snapshot; returns `{ dialog, row, value: EditContributionValue }`. `open` stores the row, calls `dialog.rememberOpener(event)`, then `dialog.handleOpenChange(true)`; `value.open` is `null` when `today` is `null` (1, 2, 6).
18. `F/components/edit-contribution-context.ts` (create) — `EditContributionContext = createContext<EditContributionValue | null>(null)`, as `saved-contribution-context.ts` (1).
19. `F/hooks/use-edit-contribution.ts` (create) — `useEditContribution(): EditContributionValue` = `use(...)`; throws without a Provider (1).
20. `components/ui/form-dialog.tsx`, `hooks/use-form-dialog-content.ts` (modify) — `FormDialog({ children, state? })`: with `state` it provides that value, without it creates its own (an inner component keeps the hook call unconditional). `FormDialogContent` takes `initialFocus?: string` (a selector): `handleOpenAutoFocus` focuses it, else `focusFirstField`. Add and Goal Details pass nothing (2).
21. `F/components/contribution-form-view.tsx` (create) — `ContributionFormView({ state, title, submitLabel, goalHint?, initialFocus? })`: today's `ContributionForm` markup moved as is. `DayTotalWarning` only when `state.dayTotalWarning !== undefined`; the hint after the fixed Goal box when `goalHint` (2–6).
22. `F/components/contribution-form.tsx` (modify) — same props; body = `useContributionForm(...)` + `<ContributionFormView>`; its specs stay valid.
23. `F/components/edit-contribution-form.tsx` (create) — `EditContributionForm({ row, today })`: `useEditContributionForm` + view with `edit.title`, `edit.submit`, `edit.goalHint`, `initialFocus="[data-date-picker-trigger]"` (2–6).
24. `F/components/edit-contribution-dialog.tsx` (create) — `EditContributionDialog({ row, today })`: the form only while `useFormDialog().isOpen` and `row` (mounts per opening) (2).
25. `F/components/edit-contribution.tsx` (create) — `EditContribution({ today: string | null; children })` (client): `useEditContributionState`; `<EditContributionContext value>` around `children`, then `<FormDialog state={dialog}><EditContributionDialog/></FormDialog>` after them, never around (1, 2, 6).
26. `F/components/contribution-edit-gate.tsx` (create) — `async ContributionEditGate({ locale, children })`: `requireToday(locale)` from `@/features/goals`, then `<EditContribution today>` (1).
27. `F/components/contribution-edit-action.tsx` (create) — `ContributionEditAction({ row, locale })` (client): `null` unless `isEditableContribution(row)` and `useEditContribution().open`; `Button variant="ghost" size="icon"` + `text-muted-foreground`, `Pencil` `aria-hidden`, `aria-haspopup="dialog"`, `aria-label` = `formatMessage(edit.action, {duration, date, goal})`; `onClick` → `open(row, event)` (1).
28. `F/components/contribution-table.tsx` (modify) — actions cell holds `<span className="data-table-actions">` with `ContributionEditAction` (1).
29. `F/index.ts` (modify) — export `ContributionEditGate` (1).
30. `app/[locale]/(protected)/contributions/(list)/layout.tsx` (modify) — inside the existing `Suspense` and its fallback: `<ContributionEditGate locale>` around `ContributionList`; the doc comment names the second owner (1, 6).
31. `features/i18n/messages/en.json`, `uk.json` (modify) — `contributions.edit.{title,submit,goalHint,action}` per spec → Strings (1, 2).
32. `app/api/contributions/[id]/route.ts` (create) — `PATCH = withSameOrigin(async (request, context?: RouteContext) => …)` as `app/api/goals/[id]/route.ts`: #11 parser → `400`; #4 → `200 { id }` or `sessionFailureResponse`; catch → `bffErrorResponse(unexpectedFailure)` (3–5).

At acceptance: module-map web `contributions` row and pattern 03 (spec → Open points).

## Impact

- `ContributionRow` widens: the BFF `GET /api/contributions` JSON and `get-contribution-list-page` shape grow by `version` and the two `archived` flags. Goal Details' `latest`/`total` reads are untouched.
- Setup-only updates (fixtures get the new fields; expectations stay): `get-contribution-list-page.spec.ts`, `use-contribution-list.spec.tsx`, `contribution-table.spec.tsx`, `contribution-list.spec.tsx`, `app/api/contributions/route.int-spec.ts`. Edit tests use a UUID Goal id, because `contributionFormSchema` checks `goalId`.
- Add and Goal Details Add are unchanged: #20–#22 move code and add one optional prop; their specs pass as they are.
- F1: rows are read in the browser; the sibling gates already start the same cached `requireToday`, so the gate adds no read.
- A1: the open dialog keeps its opening `version`; the banner covers `stale_write` until US-04-13-web.

## Patterns

- §01 Compiler: no manual memoization; locks are refs (16, 17).
- §03 Form dialog: second owner as a sibling after `children`, `isBusy`, mounts per opening (20, 24, 25).
- §05 Context: own action only, no server data, hook throws without Provider (18, 19).
- §06 Suspense: async gate in the list's existing boundary and fallback (26, 30).
- §07 BFF errors: map by `code`; `session_*` → redirect hook; failures as values (12, 13, 32).
- §08 File roles: one role per file; `server.ts` pure (5–32).
- §09 Styles: `.data-table-actions`, `.readonly-field`, `.form-actions` reused, no new class (21, 28).
- §09a Interactive: `<button type="button">` through `Button`, named icon `aria-hidden` (27).
- §10 Localization: four `en`/`uk` keys; `{goal}` is user content (27, 31).
- §10a Form: ref lock, `isLoading`, Enter handler, errors cleared on edit (14, 16, 21).
- §11 BFF session: same-origin guard, rebuilt body, only `sessionFailureResponse` ends a session (4, 32).
- §12 Tests: dialog specs assert focus, trap, `aria-hidden`, return focus; int spec stubs `fetch` (Matrix).

## Migration

None (no Prisma, no `bff` change).

## Decisions

- **Sibling hook + shared view** (spec left it open): an Edit mode in `useContributionForm` would add about six branches (baseline, mutation, day-total, `requestId`, Goal refusal, `router.refresh()`).
- **Date focus**: an `initialFocus` selector, not a change to `focusFirstField`, so Add keeps its Hours focus.
- **Next.js**: BFF handler with `params` as a Promise (`RouteContext`) — `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` → Parameters; a dynamic segment beside the static `latest/` and `total/` — `.../dynamic-routes.md`; the `(list)` layout keeps its gates under `Suspense` (`cacheComponents: true`) — `.../layout.md`.
- No library, ADR or convention is new.

## AC → test matrix

Specs sit next to their file (`F/` as above). `update` = an existing expectation changes; `extend` = cases added.

- **1, 3** unit, update `lib/api/list-contributions.spec.ts`: "trims every row" now keeps `version` and both `archived` flags (still drops Project id and extras); a row missing any of the three is rejected.
- **1, 3** route handler, update `app/api/contributions/route.spec.ts`: GET JSON has the three fields.
- **1** unit `F/utils/is-editable-contribution.spec.ts`: open; finalized; goal archived; project archived; Completed Goal row (flags only).
- **1** component, update `F/components/contribution-table.spec.tsx`: Edit button "Edit: 2 h 30 min, <date>, <goal>" (en, uk) per editable row; none when finalized, goal archived or project archived; no Provider value → no button.
- **1, 2, 6** component `F/components/edit-contribution.spec.tsx`: header Add and empty-block Add open Add; a row's Edit opens Edit; `today` `null` → no Edit, Add still opens; `useEditContribution` throws without a Provider.
- **1** component `F/components/contribution-edit-gate.spec.tsx`: passes `today`; unreadable → no Edit.
- **2** unit `F/utils/to-edit-values.spec.ts`: 150 → "2"/"30"; 120 → "2"/"00"; 5 → "0"/"05"; 1440 → "24"/"00"; `null` note → ''; `goalId`.
- **2** component `F/components/edit-contribution-dialog.spec.tsx`: title; Goal as text with hint and no Goal control; prefilled fields; focus on Date; Date `max` = api today and no lower limit; no day-total status and no `/total` fetch; Completed Goal row opens; focus trap, outside `aria-hidden`, outside focus pulled back.
- **2** component, extend `components/ui/form-dialog.spec.tsx`: external `state`; `initialFocus`; default focus kept.
- **3, 4** unit, extend `F/schemas/contribution-form-schema.spec.ts`: `updateContributionRequestSchema` — valid; note null/absent/blank; `duration_range` at 0, 1441, 1.5; `calendar_date`; `version` 0, 2147483648, "1", missing; `goalId`/`requestId` stripped.
- **3** unit `F/utils/parse-update-contribution-body.spec.ts`: four keys; bad `version` → no `fieldErrors`; bad date under `date`.
- **3–5** unit `F/requests/patch-update-contribution.spec.ts`: URL encodes the id; `200` → `updated`; session `401` → `session_ended` + `redirectIfEnded` called; other `401` → `unexpected`; throw → `unexpected`; non-JSON.
- **4** unit `F/utils/to-update-contribution-outcome.spec.ts`: each date code → `field_errors.date`; `400` on duration/note/date; every other code and garbage → `unexpected`.
- **3** component `F/hooks/use-edit-contribution-form.spec.tsx`: BFF gets exactly `{date,durationMinutes,note,version}` (blank note → `null`, no `goalId`/`requestId`); success closes, invalidates `['contributions']`, no toast; saving: Save `isLoading`, Esc/outside/close/Cancel do nothing; Ctrl/Cmd+Enter submits; double submit sends once.
- **4** component, same file: the three date codes → text under Date, Date focused, values kept, no banner; `400` Duration → under Duration; `stale_write`, `contribution_not_found`, `goal_archived`, `project_archived`, `forbidden`, `500`, network → `saveFailed` banner, Save focused, values kept; each invalidates `['contributions']`; the next Save sends the same `version` (F6); client-invalid submit sends nothing and focuses the first failing field.
- **5** component, same file: `session_invalid` / `session_expired` / `session_missing` → redirect hook, no invalidation (F2), no banner.
- **6** component, same file (one case each, F3): changed date/hours/minutes/note → Esc, outside click, close control ask Unsaved Changes (Stay returns focus to the form; Discard closes); Cancel and unchanged close silently; Enter → next field, last field → Save; close returns focus to the row's Edit button, or `main h1` when the row left the list.
- **3, 4** route handler `app/api/contributions/[id]/route.spec.ts`: `200 { id }`; cross-origin refused; invalid body `400`; session failure → `sessionFailureResponse`; api codes pass through; throw → `500 unexpected`; `goalId` not forwarded.
- **3, 4** unit `lib/api/update-contribution.spec.ts`: method, URL, Bearer, body; no token → no call; date codes → `fieldErrors.date`; `400` duration → `duration_range`; `5xx`, timeout, bad `200` → `unexpected`; never throws.
- **5** integration `app/api/contributions/[id]/route.int-spec.ts`: session end clears the session.
- **1, 2** unit `features/i18n/messages/contribution-edit-strings.spec.ts`: four keys, `en` and `uk`, equal to the spec table.
- **7** manual (row in `tests.md`): open `/en/contributions` at 320 px, open Edit; evidence: screenshots of the list and the dialog with no horizontal page scroll.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test`, `build` for `@archipelago/web`.
- `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`).
- `pnpm format:check`; `src/features/server-entries.spec.ts` (`server.ts` reaches no client code).
