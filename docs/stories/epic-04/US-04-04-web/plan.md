---
artifact_type: implementation_plan
story: US-04-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T22:37:34Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
---

# US-04-04-web — Plan

Paths are under `apps/web/src/`; `FC/` = `features/contributions/`; `LIST/` =
`app/[locale]/(protected)/contributions/(list)/`.

## Approach

One client owner, `AddContribution`, wraps header, page slot and list in `(list)/layout.tsx`.
Three server gates (dialog, header action, list `empty`) read the cached `requireContributionForm`
and swap only triggers and content, never the owner (R17). The dialog is a new shared `FormDialog`.
The form is RHF + Zod; the C4 duration rule is a pure util. A new BFF `POST` rebuilds the body and
returns refusals as `fieldErrors`; one adapter calls NestJS. The delivered leave guard gets a
`scope` (`page` | `dialog`), no second guard. The rest reuses delivered primitives.

## Changes

| #   | File                                             | What and why                                                                                 | AC   |
| --- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- | ---- |
| 1   | `lib/utils/is-calendar-date.ts` (+spec)          | **Move** from `features/goals/utils/` (2nd feature, §8); delete the goals copy               | 2    |
| 2   | `features/goals/schemas/create-goal-schema.ts`   | Import `isCalendarDate` from the new home                                                    | —    |
| 3   | `lib/utils/form-fields.ts`                       | `boundedTextField(max: number)`; `descriptionField` = `boundedTextField(1000)`               | 2    |
| 4   | `components/ui/description-field.tsx`            | Optional `max` (default 1000) in the counter; registration of any field name                 | 1, 2 |
| 5   | `lib/utils/focus-first-field.ts`                 | `focusFirstField(root: HTMLElement \| null): void` — first enabled input, textarea, combobox | 7    |
| 6   | `providers/leave-guard-context.ts`               | `GuardScope = 'page' \| 'dialog'`; `arm(onDiscard, scope?)`                                  | 6    |
| 7   | `hooks/use-leave-guard-state.ts`                 | Keep the armed scope; held request and `dialog` props carry it                               | 6    |
| 8   | `hooks/use-unsaved-changes-guard.ts`             | Third param `scope: GuardScope = 'page'`, passed to `arm`                                    | 6    |
| 9   | `components/ui/unsaved-changes-dialog.tsx`       | Optional `scope`: `description` or `dialogDescription`                                       | 6    |
| 10  | `components/ui/form-dialog.tsx`                  | `FormDialog`, `useFormDialog(): {isOpen, close}`, `FormDialogTrigger`, `FormDialogContent`   | 1, 6 |
| 11  | `features/i18n/messages/en.json`, `uk.json`      | Every key of spec "Strings"; `unsavedChanges.dialogDescription`; `errors.*` additions        | all  |
| 12  | `features/goals/index.ts`                        | Export `requireToday` (D1)                                                                   | 1    |
| 13  | `FC/types.ts`                                    | `GoalOption`, form data, input and values, body, `CreateContributionOutcome`                 | all  |
| 14  | `FC/constants.ts`                                | `CONTRIBUTIONS_QUERY_KEY = ['contributions']`, `GOAL_REFUSAL_CODES`, field list, `NOTE_MAX`  | 2, 4 |
| 15  | `FC/utils/to-duration-minutes.ts`                | `toDurationMinutes(hours, minutes: string)` → `{ok, minutes}` or `{ok:false, code}` (C4)     | 2    |
| 16  | `FC/schemas/contribution-form-schema.ts`         | Form schema (raw → values) and BFF request schema; note = `boundedTextField(500)`            | 2    |
| 17  | `FC/utils/parse-create-contribution-body.ts`     | Body → `{ok, data}` or `validation_failed` + `fieldErrors` (model: goals' parser)            | 2, 4 |
| 18  | `FC/utils/to-goal-options.ts`                    | `toGoalOptions(goals, template): GoalOption[]`; drops archived-Project Goals                 | 1    |
| 19  | `FC/utils/to-create-contribution-outcome.ts`     | BFF body → outcome by `code` and `fieldErrors` (ADR-008)                                     | 3, 4 |
| 20  | `FC/utils/require-contribution-form.ts`          | `server-only`, `cache`: `requireToday` + `requireGoals(active, active)` → data or `null`     | 1, 4 |
| 21  | `FC/requests/post-create-contribution.ts`        | One browser → BFF call; `created` / `session_ended` / outcome; never rejects                 | 3, 5 |
| 22  | `FC/hooks/use-contribution-form.ts`              | All form state and effects; returns field texts, banner, lock, handlers (D2–D4)              | 2–7  |
| 23  | `FC/components/contribution-form.tsx`            | Content, fields, Duration `fieldset`, banner, `.form-actions`; mockup 06 classes             | 1–7  |
| 24  | `FC/components/add-contribution-dialog.tsx`      | Client: renders `ContributionForm` only while open (D5)                                      | 1, 4 |
| 25  | `FC/components/add-contribution.tsx`             | Client owner: `FormDialog` around `children` and `dialog`                                    | 1, 4 |
| 26  | `FC/components/add-contribution-trigger.tsx`     | Client: `FormDialogTrigger` + `Button` with `Plus`; optional `className`                     | 1    |
| 27  | `FC/components/contribution-add-action.tsx`      | Server gate: trigger when Goals exist, else `null`                                           | 1    |
| 28  | `FC/components/contribution-form-gate.tsx`       | Server gate: always `AddContributionDialog` with the read (or `null`)                        | 1, 4 |
| 29  | `FC/components/contribution-no-goal.tsx`         | `StateBlock` + `ButtonLink` to Goals                                                         | 1    |
| 30  | `FC/components/contribution-list-empty.tsx`      | Optional `action?: ReactNode`                                                                | 1    |
| 31  | `FC/components/contribution-list-empty-gate.tsx` | Server gate: Add block, no-Goal block, or action-less block on a `null` read                 | 1    |
| 32  | `FC/components/contribution-list.tsx`            | Prop `empty: ReactNode`, shown on view `none`                                                | 1, 4 |
| 33  | `FC/index.ts`, `FC/server.ts` (new)              | Export the gates and owner; `server.ts` exports `parseCreateContributionBody`                | all  |
| 34  | `LIST/layout.tsx`                                | Tree of spec "Route": owner, `actions`, `empty`, each gate in `<Suspense>`                   | 1, 4 |
| 35  | `lib/api/create-contribution.ts`                 | `createContribution(body: CreateContributionRequestDto): Promise<Result<{id: string}>>`      | 3–5  |
| 36  | `app/api/contributions/route.ts`                 | Add `POST = withSameOrigin(...)`; `201 {id}` (model: goals route)                            | 3–5  |

## Impact

- `ContributionList` loses its own empty block; only the layout renders it. Two existing specs
  change (matrix `update`).
- `arm`, `useUnsavedChangesGuard` and `UnsavedChangesDialog` get an optional argument; current
  callers and specs (call counts only) stay as they are.
- Risk for US-04-12-web: `contributions → goals` plus a later `goals → contributions` is an
  `index.ts` cycle; that story passes the form data as props or moves the helper then.

## Patterns

- §1 Compiler — No manual memo; `requestId` from a lazy `useState` initializer: 22
- §3 Dialogs — Local state, no route; Radix modal gives trap and `aria-hidden`: 10, 25
- §5 Context — No app Provider; server data as props: 24, 25
- §6 Suspense — Layout awaits `resolveLocale` only; each read in a gate; no `preload` (D6): 20, 27, 28, 31, 34
- §7 BFF errors — One adapter maps codes; the in-dialog banner is promoted at acceptance: 19, 21, 35, 36
- §8 File roles — State in the hook, pure utils, `requests/`, `types.ts`, `server.ts`; goals via its index: 13–33
- §9 Styles — `.form-actions`, tokens only; dialog classes only in `form-dialog.tsx`; no new class: 10, 23
- §9a Interactive — Shared `Button`, `ButtonLink`, `Input`; close is `ghost iconSm`: 10, 23, 26, 29
- §10 Localization — en/uk only; Goal labels via `formatMessage`: 11, 18
- §10a Forms — `Field`, `Controller` for Select/DatePicker, tab-order `register`, error-clear wrapper, ref lock, Enter rule: 16, 22, 23
- §11 BFF session — `withSameOrigin`, body rebuilt, nothing logged, `sessionFailureResponse`: 35, 36
- §12 Tests — Dialog checks, `pointerEventsCheck: 0` for `Select`, int spec stubs `fetch`: matrix
- §13 Navigation — `router.refresh()` in `startTransition`; the guard owns Back and unload: 22

## Decisions

No new library, ADR or convention (`crypto.randomUUID`, R2). Next.js docs
(`apps/web/node_modules/next/dist/docs/01-app/`): route handler `03-api-reference/03-file-conventions/route.md`;
`router.refresh()` keeps `useState` of what stays mounted, `03-api-reference/04-functions/use-router.md`.

- **D1 `requireToday` home.** `lib/`, `hooks/` and `components/` may not import `features/auth`
  (§8), so no shared folder fits a helper that redirects the session. Kept in `features/goals`,
  exported from its `index.ts` as `requireGoals` is (spec Open point); cycle risk in Impact.
- **D2 Success order.** `onSettled` returns `invalidateQueries(['contributions'])`, so
  `mutateAsync` resolves after the list re-read; then `await leave()` and `close()`. When a first
  row replaced the empty block, its trigger is gone and `restoreFocus(opener)` falls back to
  `main h1` (spec end state, N1), with no `focusPageTitle()` call. Other settled outcomes but
  `session_ended` also invalidate.
- **D3 Goal refusal.** Error message code `goal_unavailable` (text `contributions.form.goalUnavailable`),
  focus Goal, `startTransition(() => router.refresh())`. When the new `goals` lack the refused id,
  an effect-free derived `goalId` (`''`) feeds the Select, `hasChanges` and the submit, so the
  refused id is never sent again.
- **D4 Dismiss and lock.** `handleDismiss = () => request(close)`: armed it asks, else closes.
  Cancel = `await leave(); close()`. `isBusy` = `isLoading`; Cancel is `Button keepFocus` and
  ignores clicks while busy. `onDiscard` calls `close()` so a Back (Activity keeps the page) also drops the form (D5).
- **D5 Per opening.** `ContributionForm` mounts only while open, so RHF, `requestId` and the lock
  start per opening; a gate re-render passes new `goals` and keeps the instance (N2).
- **D6 No `preload`.** The three gates render as siblings and `cache` dedups their reads; pattern 6
  asks for `preload` only for a nested section. `preload-contribution-form.ts` is dropped.
- **D7 Opener.** `FormDialogTrigger` stores `event.currentTarget` on click (Safari does not focus
  buttons); two triggers share one Root, so Radix's own trigger return is prevented. Initial
  focus: `focusFirstField`, not `focusFirstControl`.

## AC → test matrix

Vectors `contributionVectors.durationMinutes` and `.note` (with `stored`) come from
`@archipelago/shared/validation-vectors`, never copied (ADR-004). All paths under `apps/web/src/`.

- **AC 1** · unit · `FC/utils/to-goal-options.spec.ts` — archived Project dropped, API order, en/uk label, empty
- **AC 1, 4** · unit · `FC/utils/require-contribution-form.spec.ts` — ok; today `null`; goals `null`; session code redirects
- **AC 1** · comp · `FC/components/contribution-add-action.spec.tsx` — Goals → button `w-full sm:w-auto`; no Goals; `null` read
- **AC 1** · comp · `FC/components/contribution-list-empty-gate.spec.tsx` — Goals → block + Add; none → no-Goal block + link `/en/goals`, `/uk/goals`; `null` → no button
- **AC 1** · comp · `FC/components/contribution-no-goal.spec.tsx` — en/uk title, text, link
- **AC 1** · comp · `FC/components/contribution-list-empty.spec.tsx` — add: with `action`; without, as today
- **AC 1, 4** · comp · `FC/components/contribution-form-gate.spec.tsx` — passes the read, also `null`
- **AC 1, 4, 6** · comp · `FC/components/add-contribution.spec.tsx` — opens from both triggers; fields and "0 / 500"; Date = today, `max` = today; **N2** rerender with `form: null` and no trigger keeps values and `requestId`; focus returns to opener, to `h1` after the first row replaces the empty block (**N1**)
- **AC 6** · comp · same file, real `LeaveGuardProvider` — Esc, outside click, close control → Unsaved Changes (dialog text); Esc on it keeps the form; Stay → focus in form; Discard → closed, next open empty; Cancel, unchanged, just saved → no question; saving ignores Esc, outside, close, Cancel
- **AC 1, 6, 7** · comp · `components/ui/form-dialog.spec.tsx` — pattern 12 dialog checks; `isBusy` blocks dismissal; `onDismiss`; 320 px class set (`w-[calc(100vw-2rem)]`, `overflow-y-auto`, `max-w-lg`)
- **AC 2** · unit · `update` `lib/utils/is-calendar-date.spec.ts` — moved from goals, expectations unchanged
- **AC 7** · unit · `lib/utils/focus-first-field.spec.ts` — input, combobox, skips disabled, null root
- **AC 1, 2** · unit · `lib/utils/form-fields.spec.ts` — add: `boundedTextField(500)` on `note` vectors incl. `stored`; 1000 equals `descriptionField`
- **AC 1** · comp · `components/ui/description-field.spec.tsx` — add: `max` shows "{n} / 500"; default 1000
- **AC 2** · unit · `FC/utils/to-duration-minutes.spec.ts` — oracle of spec "Form"; trim; every `durationMinutes` vector as hours + minutes
- **AC 2** · unit · `FC/schemas/contribution-form-schema.spec.ts` — `goal_required`; `calendar_date`; duration path and code; note vectors; request schema iterates `durationMinutes` accept/reject; unknown keys stripped
- **AC 2, 4** · unit · `FC/utils/parse-create-contribution-body.spec.ts` — non-object; per-field codes; `requestId` issue without `fieldErrors`
- **AC 2–6** · hook · `FC/hooks/use-contribution-form.spec.tsx` — field errors, one Duration error, first failing field focused, nothing sent; one `requestId` per mount, kept on retry, new on remount; success invalidates, `leave()`, `close()`, no toast; date refusals under Date; five Goal refusals → text, refresh, value dropped; `400`; timeout, `5xx`, unknown code, `requestId` error → banner, values kept; `session_ended` → no banner; double submit; refused Goal absent after refresh → submit sends nothing; Back, Discard → closed, next opening empty with a new `requestId`; `hasChanges` (Date = today is unchanged), arms with `dialog`; error clears on edit
- **AC 3, 5** · unit · `FC/requests/post-create-contribution.spec.ts` — `201`; `401` → `session_ended`; field errors; bad JSON; fetch rejects; body has `requestId`
- **AC 4** · unit · `FC/utils/to-create-contribution-outcome.spec.ts` — each code and field; unknown, empty `fieldErrors`, non-object → `unexpected`
- **AC 3–5** · unit · `lib/api/create-contribution.spec.ts` — `201` and `200`; other body; `400` (`durationMinutes` codes → `duration_range`, `goalId` → `goal_required`); `session_*`; date codes → `fieldErrors.date`; Goal codes → `fieldErrors.goalId`; timeout, network, unknown → `500 unexpected`; bearer, body keys
- **AC 3–5** · route · `app/api/contributions/route.spec.ts` — add `POST`: bad JSON or body → `400`; ok → `201 {id}`; `session_*`; refusal status and `fieldErrors`; throw; cross-origin; no logging
- **AC 3, 5** · int · `app/api/contributions/route.int-spec.ts` — add `POST`, `fetch` stubbed: ok `201`; `session_expired` ends the session; cross-origin → no NestJS call
- **AC 6** · hook · `hooks/use-unsaved-changes-guard.spec.tsx` — add: scope forwarded; default `page`
- **AC 6** · hook · `hooks/use-leave-guard-state.spec.tsx` — add: `dialog` props carry the armed scope; Back under `dialog`
- **AC 6** · comp · `components/ui/unsaved-changes-dialog.spec.tsx` — add: `scope="dialog"` shows `dialogDescription` en/uk
- **AC 7** · comp · `FC/components/contribution-form.spec.tsx` — Enter in Hours/Minutes moves, never submits; Note adds a line; Ctrl/Cmd+Enter submits from Goal, Date, Note; Enter opens Goal, Date; `fieldset` + legend, `aria-invalid`; tab order; counter red over 500; en/uk
- **AC 1–7** · comp · `update` `LIST/layout.spec.tsx` — header now has `actions` (`Suspense` + `ContributionAddAction`); owner above header, page and list; `dialog` is a `Suspense` + `ContributionFormGate`; list gets `empty` (`Suspense` with `ContributionTableFallback` + `ContributionListEmptyGate`)
- **AC 1** · comp · `update` `FC/components/contribution-list.spec.tsx` — on `none` it renders the `empty` prop and no table, not its own empty block
- **AC all** · unit · `features/i18n/messages/contribution-form-strings.spec.ts` — every spec key in en and uk, same key sets
- **AC 6, 7** · manual · `tests.md` row M-1` — Real browser, 320 px: no horizontal scroll, dialog scrolls inside; Back and tab close with changes; Esc over Unsaved Changes; Safari opener focus. Evidence: browser, steps, result

## Checks

`pnpm --filter @archipelago/web prisma:generate`, then `lint` (read warnings of changed files),
`typecheck`, `test`, `test:int`, `build`; `pnpm format:check`; `session-gating.spec.ts` and
`server-entries.spec.ts`.
