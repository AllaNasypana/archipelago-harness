---
artifact_type: implementation_plan
story: US-04-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T20:45:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
---

# US-04-08-web — Plan

## Approach

A third dialog owner, `DeleteContribution`, wraps the list inside `ContributionEditGate` (spec →
Route), so the deleted row's trigger may unmount while the dialog lives. It follows the Archive
Goal shape: `ConfirmDialog`, `.consequence-list`, one `Banner`, a synchronous lock ref and a
mutation whose `onSettled` returns the `['contributions']` invalidation, so the outcome is judged
after the re-read. `stale` reuses `toReloadedRow` and the URL filters as Edit's reload does. The
row action mirrors `contribution-edit-action.tsx` without the `open` gate. The BFF side is a
`DELETE` export in the existing route, one `lib/api` adapter and one outcome util. `destructive` is
one new `buttonVariants` entry; no new token, class set or dependency. The browser request takes
the sibling verb form (spec-review F3): `delete-remove-contribution.ts`.

## Changes

Paths under `apps/web/src/`; `F/` = `features/contributions/`. Order: types, utils, request, BFF,
hooks, components, layout, styles, messages. "Spec" = `spec.md`.

- **#1** `F/types.ts` (modify) (AC 1–7): Add `DeleteContributionOutcome` (`{kind}`: `deleted`, `not_deletable`, `stale`, `session_ended`, `unexpected`), `DeleteNotice` (`'failed'`, `'locked'`, `'stale'`, `null`), `DeleteContributionValue = { open(row: EditableContribution, event: MouseEvent<HTMLElement>): void }` (never `null`, C3).
- **#2** `F/utils/to-delete-contribution-outcome.ts` (AC 4–7): `toDeleteContributionOutcome(body: unknown): DeleteContributionOutcome`; by `code` through a `Map`, as `to-update-contribution-outcome.ts`; table in Spec → BFF and data. `401` is the request's job.
- **#3** `F/requests/delete-remove-contribution.ts` (AC 3–7): `deleteRemoveContribution(id: string, redirectIfEnded: (body: unknown) => boolean): Promise<DeleteContributionOutcome>`: `DELETE /api/contributions/{id}`, no body; `204` → `deleted`; `401` → `session_ended` or `unexpected`; else the util; never rejects.
- **#4** `lib/api/delete-contribution.ts` (AC 4–7): `deleteContribution(id: string): Promise<Result<null>>`, shape of `update-contribution.ts`; `PATH satisfies DeleteContributionData['url']`; `apiFailure` `expected` and `fields: []` per Spec → BFF and data.
- **#5** `app/api/contributions/[id]/route.ts` (AC 4–7): Add `DELETE = withSameOrigin(async (_request, context?: RouteContext) => …)`: ok → `new Response(null, { status: 204 })`; failure → `sessionFailureResponse`; no context or throw → `bffErrorResponse(unexpectedFailure)`. `PATCH` untouched.
- **#6** `components/ui/button-variants.ts` (AC 3): `variant.destructive` per Spec → Design; `shadow-sm` for `size: 'default'` as `default` (extend its compound with the variant list, or add one entry).
- **#7** `F/hooks/use-delete-contribution-state.ts` (AC 2–7): `useDeleteContributionState(): { value; row: EditableContribution | null; isOpen; notice: DeleteNotice; isBusy; cancelRef; onOpenChange(open: boolean); confirm(): Promise<void>; onCloseFocus(event: Event) }`. Logic as Spec → Components (lock ref, mutation with `onSettled` invalidation except `session_ended`, outcome handling, `toReloadedRow` for `stale`, opener, `focusPageTitle`, `useLayoutEffect` reset, `useSessionEndedRedirect`).
- **#8** `F/hooks/use-delete-contribution.ts` (AC 1): `useDeleteContribution(): DeleteContributionValue` via `use(…Context)`; throws outside the owner, as `use-edit-contribution.ts`.
- **#9** `F/components/delete-contribution-context.ts` (AC 1): `DeleteContributionContext = createContext<DeleteContributionValue | null>(null)`.
- **#10** `F/components/delete-contribution-dialog.tsx` (AC 2–7): `DeleteContributionDialog({ state })`: `ConfirmDialog` (sentence as description via `formatMessage`, `formatDuration`, `formatCalendarDate`), `.consequence-list`, at most one `Banner` (`failed` destructive; `locked`, `stale` warning with title + text), Cancel `outline keepFocus` with `cancelRef` first, then the confirm (`destructive keepFocus isLoading`, `Trash2`) unless `locked`. Nothing for a `null` row.
- **#11** `F/components/delete-contribution.tsx` (AC 1–7): Client owner `DeleteContribution({ children })`: one hook call; context around `children`, dialog after them (as `edit-contribution.tsx`).
- **#12** `F/components/contribution-delete-action.tsx` (AC 1): `ContributionDeleteAction({ row: ContributionListItem; locale: Locale })`: `null` unless `isEditableContribution(row)`; `ghost` `icon` `Button`, `aria-haspopup="dialog"`, `aria-label`, `Trash2` `aria-hidden`; `onClick` → `open(row, event)`.
- **#13** `F/components/contribution-table.tsx` (AC 1): Render the Delete action after the Edit action in `.data-table-actions`.
- **#14** `F/index.ts` (AC 1): Export `DeleteContribution`.
- **#15** `app/[locale]/(protected)/contributions/(list)/layout.tsx` (AC 1): `ContributionEditGate` children become `<DeleteContribution><ContributionList …/></DeleteContribution>`; one sentence added to the doc comment.
- **#16** `features/i18n/messages/en.json`, `uk.json` (AC 1–7): Add `contributions.delete` with the 13 keys of Spec → Strings, same shape in both.

Generated files: none edited; `DeleteContribution*` types already exist in `packages/api-client`.

## Impact

- `useDeleteContribution` throws without the owner: `F/components/contribution-table.spec.tsx` and
  `contribution-list.spec.tsx` add `DeleteContributionContext` to their wrapper (setup only, as
  they already wrap Edit's). `goal-contribution-table.spec.tsx` and `use-contribution-list.spec.tsx`
  render no row action: unchanged.
- `layout.spec.tsx`: expectation changes (matrix, `update`).
- Edit, Add, `contribution-edit-gate.spec.tsx`, `edit-contribution.spec.tsx`: unchanged; Edit's
  `handleDeleted` toast stays.
- `button.spec.tsx`, `theme.spec.ts`: new cases only; `danger` and `default` unchanged.
- Api, `packages/api-client`, `bff` schema, proxy: untouched; nothing logged.
- Spec F1 (a `stale_write` re-read that lacks the row because of the URL filter takes the silent
  "deleted" exit) is kept; REVIEW lists it under "For the human".
- Promoted at HUMAN_ACCEPTANCE, not here: the `destructive` line in pattern 9a.

## Patterns

- **§1 React Compiler**: No `useMemo`/`useCallback`/`memo`; lock and opener are refs, derived values inline: #7, #10
- **§3 URL dialogs**: A confirmation is local state in `ConfirmDialog`, no route: #7, #10, #11
- **§4 URL filters**: `stale` reads the cached list of the URL filters; no new param: #7
- **§5 Context**: `use(Context)` throws outside the owner; context holds the action, not server data: #8, #9, #11
- **§7 BFF errors**: Adapter maps via `apiFailure`; browser maps by `code`; `401` via `redirectIfEnded`: #2, #3, #4, #5
- **§8 File roles**: Types, pure util, request, hook, render-only components, context file as Edit's, export via `index.ts`: #1–#14
- **§9 Styles**: Reuses `.consequence-list`, `.data-table-actions`, `Banner`, `ConfirmDialog`; the one new class string lives in `button-variants.ts`: #6, #10, #12
- **§9a Interactive elements**: `destructive` joins `buttonVariants`; icon action `ghost icon` with `aria-label`; `keepFocus` + `isLoading`: #6, #10, #12
- **§10 Localization**: All text from `contributions.delete` in `en` + `uk`; date and duration via ADR-020 helpers: #10, #12, #16
- **§11 BFF session**: `DELETE` under `withSameOrigin`; session codes end the BFF session via `sessionFailureResponse`: #5
- **§12 Tests**: Dialog specs: initial focus, Tab wrap, outside `aria-hidden`, focus pulled back and return; toast mock asserts none; `route.int-spec` stubs `fetch`: matrix

## Migration

None (`app` and `bff` schemas untouched).

## Decisions

- No new library, ADR or convention: `destructive` is D-04-05 and design README → Actions.
- `DELETE` export and a `204` `new Response(null, …)`:
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`.
- One state hook, not two: the state is small; a second hook for the stale classification (as
  Edit's reload) has no second use.
- The outcome is judged after the re-read because `onSettled` returns the invalidation and
  `mutateAsync` resolves after it; no effect on `isFetching`. The lock ref is released in `finally`.

## AC → test matrix

New files unless marked. Paths: `F/` = `apps/web/src/features/contributions/`, `W/` = `apps/web/src/`.

- **AC 1**, component, `F/components/contribution-delete-action.spec.tsx`: eligible row named "Delete: duration, date, goal" (`en`, `uk`); Completed Goal shows it; finalized, Goal archived, Project archived → none; click calls `open(row, event)`; `aria-haspopup`
- **AC 1**, component, `F/components/contribution-table.spec.tsx` (setup + cases): Delete after Edit; present while Edit's `open` is `null`; finalized row keeps its badge, no Delete
- **AC 1**, layout, `update` `W/app/[locale]/(protected)/contributions/(list)/layout.spec.tsx`: `ContributionEditGate` child is `DeleteContribution` wrapping the list, inside the table `Suspense` and the Add owner (replaces "gate wraps only the list")
- **AC 1**, unit, `F/hooks/use-delete-contribution.spec.tsx`: returns the context value; throws without an owner
- **AC 2**, component, `F/components/delete-contribution.spec.tsx`: opens: title, sentence, three consequences; focus on Cancel; Tab and Shift+Tab wrap; outside `aria-hidden`; focus pulled back; Cancel, Esc, outside click: no request, focus to the row button; `uk` text
- **AC 2**, component, `F/components/delete-contribution-dialog.spec.tsx`: long Goal name inside `wrap-anywhere` description; at most one banner per notice; `locked` has no confirm
- **AC 3**, unit, `W/components/ui/button.spec.tsx` (add): `destructive` classes at rest, hover, active; `shadow-sm` at `size default`; `danger` unchanged
- **AC 3**, unit, `W/styles/theme.spec.ts` (add rows): `primary-foreground` on `destructive` and on `destructive-active` ≥ 4.5
- **AC 3**, component, `F/components/delete-contribution.spec.tsx`: confirm named "Delete" with the icon; pending: spinner, label kept, Cancel disabled, Esc and outside click ignored; double activation → one request
- **AC 4**, component, `F/components/delete-contribution.spec.tsx`: `204` and `contribution_not_found`: queries invalidated, closes after the re-read, focus on page title, no toast, no banner, row gone
- **AC 4–7**, unit, `F/utils/to-delete-contribution-outcome.spec.ts`: each code of the Spec table; `forbidden`, `validation_failed`, unknown code, no code, `null`, array, non-string code → unexpected
- **AC 4–7**, unit, `F/requests/delete-remove-contribution.spec.ts`: encoded id, `DELETE`, no body; `204`; `401` ended → `session_ended`, not ended → unexpected; code mapping; non-JSON body; network error; never rejects
- **AC 5**, component, `F/components/delete-contribution.spec.tsx`: each of `week_finalized`, `project_archived`, `goal_archived`: stays open, warning banner, confirm removed, focus Cancel, list invalidated; close → page title when the row's button is gone
- **AC 6**, component, `F/components/delete-contribution.spec.tsx`: `stale`: row missing → AC-4 exit; row not deletable → locked; new `version` → sentence from re-read row, `stale` warning, Delete stays; no data or same `version` → `failed`; repeat works
- **AC 7**, component, `F/components/delete-contribution.spec.tsx`: `unexpected`: destructive banner, dialog open, Delete repeats the same request, invalidated, no auto retry, focus on confirm; `session_ended`: redirect, no banner, no invalidation
- **AC 4–7**, unit, `W/lib/api/delete-contribution.spec.ts`: URL, `DELETE`, Bearer, `no-store`, timeout signal, no body; `204` → ok; each expected code; `400` → unexpected; `401` codes; network or abort; no live token
- **AC 4–7**, route handler, `W/app/api/contributions/[id]/route.spec.ts` (add `DELETE`): foreign origin → 403, no call; ok → `204` empty; failure via `sessionFailureResponse`; no context; adapter throws → unexpected
- **AC 4–7**, integration, `W/app/api/contributions/[id]/route.int-spec.ts` (add): seeded session, stubbed `fetch`: `204`; `session_invalid` ends the BFF session; `404` code passes through
- **AC 1–7**, unit, `W/features/i18n/messages/contribution-delete-strings.spec.ts`: the 13 keys with exact `en` and `uk` text and placeholders (shape of `contribution-edit-strings.spec.ts`)
- **AC 2**, manual, `tests.md` row (steps and evidence by TEST_FIRST): 320 px in `en` and `uk`: no horizontal scroll, long Goal name wraps, actions stacked; keyboard: Tab to Delete, Enter, focus Cancel, Esc returns to the row, confirm moves focus to the title (ADR-021 is Proposed; at HUMAN_ACCEPTANCE)

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint` (read warnings of changed files),
  `typecheck`, `test`, `build` for `@archipelago/web`; `pnpm format:check`.
- `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`, `apps/web/.env`): the `DELETE`
  cases of `route.int-spec.ts`.
