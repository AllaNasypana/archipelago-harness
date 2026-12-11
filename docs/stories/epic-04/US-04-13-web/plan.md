---
artifact_type: implementation_plan
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T19:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-13-web — Plan

Paths are under `apps/web/src/` unless they start with `docs/`. `F/` = `features/contributions/`.

## Approach

The Edit dialog keeps one `useForm` for its whole opening; the new states wrap it, nothing remounts.
A reload hook holds the current row, the lock and the stale re-read. After `409 stale_write` the
re-read waits for the mutation's `onSettled` invalidation (TanStack awaits the promise the delivered
code returns), reads the list the page shows from the cache by `id`, and `toReloadedRow` classifies
it (`gone`, `locked`, `fresh`, `unchanged`). The form hook resets the same form to the fresh row.
The cross-week line is two `weekOf` queries through one new BFF `GET`. `useStaleEdit` gets one
optional parameter, so Edit Goal and Edit Project stay as they are.

## Changes

1. `F/types.ts` (modify) — `UpdateContributionOutcome` gains `{kind:'week_finalized'; fieldErrors}`, `{kind:'stale'}`, `{kind:'not_editable'}`, `{kind:'deleted'}`. New `WeekOfOutcome` (spec → Components) and `ReloadedRow = {kind:'gone'} | {kind:'unchanged'} | {kind:'locked'; row} | {kind:'fresh'; row}` (`row: EditableContribution`). `ContributionFormState` gains optional `crossWeekLine?: string | null`, `isStale?`, `isLocked?`, `closeRef?: RefObject<HTMLButtonElement | null>`. AC 1–6.
2. `F/constants.ts` (modify) — `WEEK_OF_QUERY_KEY = ['weeks','of'] as const`, outside `['contributions']`. AC 1.
3. `F/utils/is-date-shape.ts` (create) — `isDateShape(value: unknown): value is string`, the `YYYY-MM-DD` shape only. AC 1.
4. `F/server.ts` (modify) — export `isDateShape` for the route. AC 1.
5. `F/utils/week-of-query.ts` (create) — `weekOfQueryOptions(date: string)` → `{queryKey: [...WEEK_OF_QUERY_KEY, date], enabled: date !== '', queryFn: () => getWeekOfDate(date)}`; shape of `contributionDayTotalQueryOptions`. AC 1.
6. `F/utils/to-reloaded-row.ts` (create) — `toReloadedRow(id: string, version: number, data: InfiniteData<ContributionListPage> | undefined): ReloadedRow`. Searches every loaded page by `id`. Order: `undefined` data → `unchanged` (D3); no row in loaded pages → `gone`; `!isEditableContribution(row)` → `locked`; other `version` → `fresh`; else `unchanged`. AC 2–5.
7. `F/utils/to-update-contribution-outcome.ts` (modify) — widen the return type; map by `code`: `week_finalized` with date `fieldErrors` → `week_finalized` (without them → `unexpected`, as today); `stale_write` → `stale`; `project_archived` / `goal_archived` → `not_editable`; `contribution_not_found` → `deleted`; `forbidden` and the rest stay `unexpected`. AC 2–5.
8. `F/requests/get-week-of-date.ts` (create) — `getWeekOfDate(date: string): Promise<WeekOfOutcome>`: `fetch('/api/weeks/of?date=…')`; 200 with two date strings → `{kind:'week', week}`; anything else (a `session_*` 401, bad shape, network) → `{kind:'failed'}`. Never redirects, never rejects. AC 1.
9. `F/requests/patch-update-contribution.ts` (modify only if the widened type needs it) — it already passes the JSON body to #7. AC 2–5.
10. `app/api/weeks/of/route.ts` (create) — `GET(request: NextRequest): Promise<Response>`, built like `weeks/today/route.ts`: missing or non-`isDateShape` `date` → `400 {code:'validation_failed'}` with no NestJS call; else `getWeekOf(date)` → `200 {weekStart, weekEnd}` + `no-store`, or `bffErrorResponse`; `catch` → `unexpectedFailure`. No `withSameOrigin`, no cookie. AC 1.
11. `hooks/use-stale-edit.ts` (modify) — `useStaleEdit(version?: number, custom?: { reread: () => Promise<boolean>; onUnchanged: () => void })`. With `custom`, `onStale` runs `reread` inside the transition instead of `router.refresh()`; when the transition ends and `reread` resolved `false`, the flag clears and `onUnchanged()` runs (no toast, no version compare). Without `custom` the code path is as today. AC 2.
12. `F/hooks/use-url-contribution-filters.ts` (create) — `useUrlContributionFilters(): ContributionFilters` = `contributionFiltersSchema.parse(searchParamsRecord(useSearchParams()))`. Only #13 uses it; the two older copies stay. AC 2, 4, 5.
13. `F/hooks/use-edit-contribution-reload.ts` (create) — `useEditContributionReload({ row, reset, onDeleted, onUnchanged })` → `{ current: EditableContribution; isLocked; isStale; isRereading; onSubmitStart(); lock(); handleStale(): Promise<void>; handleWeekFinalized(): 'locked' | 'under_date' }`. State: `current` (starts as `row`), `isLocked`. `reread` for #11 reads `getQueryData(contributionListQueryKey(#12))` and applies #6: `fresh` → `setCurrent` + `reset(row)` → `true`; `locked` → same + `lock()` → `true`; `gone` → `onDeleted()` → `true`; `unchanged` → `false`. `handleStale` awaits `dropSentinel()`, then `onStale()`. `handleWeekFinalized` classifies the same cache without replacing `current`: `locked` → `lock()`, `'locked'`; else `'under_date'` (D4). AC 2–5.
14. `F/hooks/use-cross-week-line.ts` (create) — `useCrossWeekLine(storedDate: string, date: string): string | null`: two `useQuery(weekOfQueryOptions(…))`; both `week` and `weekStart` differ → `formatMessage(edit.crossWeek, {from, to})` with `formatCalendarRange(locale, weekStart, weekEnd)`; else `null`. `storedDate` is the reload hook's `current.date` (spec-review F4). AC 1.
15. `F/hooks/use-edit-contribution-form.ts` (modify) — `useEditContributionForm(row, today, onDeleted)`. Call order: `useForm` (defaults from `row`) → #13 (`reset = r => { form.reset(toEditValues(r)); form.setFocus('date') }`; `onUnchanged` = `setHasSaveFailed(true)`, focus `submitRef`, `arm(close, 'dialog')`) → `useMutation` (sends `current.id` and `current.version`; `onSettled` unchanged) → `useWatch`. `hasChanges` compares with `toEditValues(current)`; guard `useUnsavedChangesGuard(hasChanges && !isLocked, close, 'dialog')`. `handleValid`: `stale` → `handleStale`; `not_editable` → `lock()`; `week_finalized` → `handleWeekFinalized()`, `'locked'` stops, else `showFieldErrors`; `deleted` → `onDeleted()`. `onSubmit` calls `onSubmitStart()`. `isBusy` adds `isRereading`. An effect focuses `closeRef` when `isLocked` turns true. `handleDismiss` stays `() => request(close)` (disarmed when locked, so it closes at once). `crossWeekLine` = `null` when locked, else #14. AC 1–6.
16. `F/hooks/use-edit-contribution-state.ts` (modify) — result gains `handleDeleted(): void`: `dialog.openerRef.current = null`, `dialog.close()`, `focusPageTitle()`, `showErrorToast({tone:'destructive', title: messages.errors.contribution_not_found})` (a direct call, the dialog unmounts: pattern 07). Reads `useI18n()`. AC 4.
17. `F/components/edit-contribution.tsx`, `edit-contribution-dialog.tsx`, `edit-contribution-form.tsx` (modify) — pass `onDeleted` down as a prop; the form component keeps one hook call, `useEditContributionForm(row, today, onDeleted)`, and no `key` (D1). AC 2, 4.
18. `styles/components.css` (modify) — `.notice-line { @apply flex items-start gap-3 rounded-lg border p-3 text-sm; }` in the components layer; tone classes stay in the components. AC 1, 6.
19. `F/components/day-total-warning.tsx` (modify) — the literal class set becomes `notice-line border-warning bg-warning-soft`. Same look. AC 6.
20. `F/components/cross-week-line.tsx` (create) — `CrossWeekLine({ text }: CrossWeekLineProps)`: always-mounted `role="status"` with `empty:-mt-5`; with `text`: `notice-line border-info bg-info-soft`, `Info` icon, `<p>`. AC 1.
21. `F/components/contribution-form-view.tsx` (modify) — Edit-only branches; absent state fields leave Add unchanged. (a) Date, Duration and Note sit in `<fieldset disabled={isLocked} className="contents">` (D2). (b) Above the actions, in order: day-total warning, `CrossWeekLine` (when `crossWeekLine !== undefined`), then one banner: `isLocked` → `Banner warning` `edit.locked.*`; else `isStale` → `Banner warning` `edit.stale.*`; else `hasSaveFailed` → the existing destructive banner. (c) Actions: locked → one `outline` **Close** (`ref={closeRef}`, `onClick={handleDismiss}`, label `texts.close`); else Cancel and Save as today. AC 1–3, 6.
22. `features/i18n/messages/en.json`, `uk.json` (modify) — `contributions.edit.crossWeek`, `edit.stale.title|text`, `edit.locked.title|text`, `errors.contribution_not_found` (text: spec → Strings). AC 1–4.

## Impact

- **Add Contribution** shares #21 and `types.ts`. Every new `ContributionFormState` field is optional and absent in Add, so Add renders as before; its specs stay unchanged.
- **Edit Goal / Edit Project:** `useStaleEdit` without `custom` keeps its path (#11); their specs stay unchanged.
- **Intended mapping change:** `stale_write`, `contribution_not_found`, `goal_archived`, `project_archived` are no longer `unexpected`; `week_finalized` is its own kind (#7). The tests that pinned the old mapping are `update` rows below.
- **Re-read source:** the cache is read after `mutateAsync` resolves, because the delivered `onSettled` returns `invalidateQueries` and TanStack awaits it. `onSettled` is not changed. A failed refetch leaves the old row, which classifies as `unchanged`.
- **Harness** `test/edit-contribution-harness.tsx` renders static rows. TEST_FIRST makes the page list a real `contributionListQueryOptions` query behind the faked `fetch`, so a re-read can see new data (setup only).
- `use-edit-contribution-form.spec.tsx` and `edit-contribution-dialog.spec.tsx` need the new `onDeleted` argument (setup).
- **A1 edge** (a row that left the shown filters reads as "deleted somewhere else") and F2 (no leave question once locked) stay as the owner approved: confirm at acceptance (spec-review F1, F2).
- **F3:** only the notices that exist are ordered here; the day-total position is US-04-18-web's.

## Patterns

- §01 React Compiler — no `useMemo`/`useCallback`; the baseline derives from `current`: #15.
- §03 URL dialogs — local dialog state, no route; `isBusy` blocks every close while re-reading; the opener is cleared for AC-4: #15, #16.
- §05 Context — no new context; `onDeleted` is a prop like `row`: #17.
- §07 BFF errors — the new `GET` never ends the session; `stale_write` never retries and reuses `useStaleEdit`; the toast is a direct call because the dialog unmounts: #8, #10, #11, #13, #16.
- §08 File roles — components render only; logic in hooks; pure code in `utils/`; one fetch in `requests/`; types in `types.ts`: #1–#17, #20, #21.
- §09 Styles — the class set used twice moves to `.notice-line` and both users switch: #18–#20.
- §09a Interactive elements — the locked Close is a `Button` like Cancel: #21.
- §10 Localization — six strings in `en` + `uk`; weeks via `formatCalendarRange` (ADR-020); no week math in the browser (ADR-014): #14, #22.
- §10a Form primitives — `Field`, `DatePicker`, `Input`, `DescriptionField` unchanged; the lock is a native `fieldset disabled`, no prop added to a primitive: #21.
- §11 BFF session — the `GET` has no `withSameOrigin` and writes no cookie; the PATCH route is untouched: #10.
- §12 Tests — per new state: focus, trap, focus after close (matrix).

## Migration

None.

## Decisions

- **D1 No remount.** The fresh row is applied by `form.reset(toEditValues(row))` and `setFocus('date')`, so `FormDialogContent` stays mounted (a keyed remount would fire Radix's close auto-focus onto the opener). Pattern 07's "keyed by `version`" is written for pages; the spec's Open points allow this.
- **D2 Lock by `<fieldset disabled>`** around Date, Duration and Note: it disables every descendant natively (the `DatePicker` button, `Input`, `Textarea`) with no prop on a shared primitive. `display: contents` keeps the form's `gap-5`.
- **D3 `undefined` list data → `unchanged`,** never `gone`: a missing cache is not proof of deletion.
- **D4 `week_finalized` + archived row.** Spec AC-3 names `weekFinalized`; `toReloadedRow` returns `locked` for any non-editable row and #13 locks on it, so an archived row also locks (AC-5 is for an editable row). No AC contradicts it.
- **D5 `useStaleEdit` option** is one object `{reread, onUnchanged}`; `reread` resolves `true` when it brought a new state (fresh, locked, gone) and `false` when it found nothing new. A version compare would misread a locked row whose `version` did not change.
- **D6 Next.js APIs.** Route handler `GET` with `NextRequest.nextUrl.searchParams`: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`. Client `useSearchParams`: `.../04-functions/use-search-params.md`. No library added; no ADR needed (ADR-012, 014, 016, 020 apply).
- **D7 Focus.** An effect in #15 focuses Close; after a close Radix `restoreFocus` applies (opener, else `main h1`); AC-4 clears the opener first.

## AC → test matrix

Test files sit next to their code (`F/` as above); `update` = existing test, changed expectation.

- AC-1 · unit · `F/utils/is-date-shape.spec.ts` — valid; `2026-1-1`; empty; non-string; trailing text.
- AC-1 · route · `app/api/weeks/of/route.spec.ts` — missing / bad `date` → 400 and no NestJS call; ok → 200 + `no-store`; `session_*` → `401 {code}`, no cookie change; NestJS 500 → error body.
- AC-1 · unit · `F/requests/get-week-of-date.spec.ts` — 200 → `week`; 200 bad shape; 401 `session_expired` → `failed`; 500; network error; never rejects.
- AC-1 · unit · `F/utils/week-of-query.spec.ts` — key `['weeks','of',date]`; `enabled` false for `''`; key outside `['contributions']`.
- AC-1 · hook · `F/hooks/use-cross-week-line.spec.tsx` — same week → null; other week → text (en, uk); back to the same week → null; one read pending; one failed; both failed; `''`.
- AC-2–5 · unit · `F/utils/to-reloaded-row.spec.ts` — `fresh`; `unchanged`; `locked` (finalized, goal archived, project archived, same version); `gone`; row on page 2; `undefined` data.
- AC-2–5 · unit · `update` `F/utils/to-update-contribution-outcome.spec.ts` — lines 4–12: `week_finalized` → `{kind:'week_finalized', fieldErrors}` (not `field_errors`); lines 34–37: `stale_write` → `stale`, `contribution_not_found` → `deleted`, `goal_archived` / `project_archived` → `not_editable`; `forbidden` stays `unexpected`; `week_finalized` without `fieldErrors` stays `unexpected`.
- AC-2–5 · unit · `update` `F/requests/patch-update-contribution.spec.ts` — lines 81–84: the four codes return their new kinds.
- AC-2 · hook · `hooks/use-stale-edit.spec.tsx` — existing cases unchanged; `custom.reread` runs instead of `router.refresh`; `false` clears the flag and calls `onUnchanged`, no toast; `true` keeps the flag, no toast.
- AC-2–5 · hook · `F/hooks/use-edit-contribution-reload.spec.tsx` — stale: fresh / locked / gone / unchanged; a reload with a moved date makes `current.date` the new one (F4); `week_finalized`: locked row → `'locked'`, open row → `'under_date'`, row absent → `'under_date'`; `lock()`; `dropSentinel` before `onStale`; a failed refetch → `unchanged`.
- AC-2–5 · hook · `update` `F/hooks/use-edit-contribution-form.spec.tsx` — lines 292–295 (four codes → `unexpected` banner) now reach their own states; the stale-then-ok flow (line 335) sends the fresh `version` on the second save.
- AC-1–6 · component · `F/components/edit-contribution-states.spec.tsx`:
  - AC-1: other week → the line names both ranges (en, uk); the same week removes it; pending or failed read → no line; Save never blocked.
  - AC-2: stale → dialog open, one PATCH (no retry), Save busy and every close blocked while re-reading, banner "changed somewhere else", fresh values, focus on Date, next save sends the new `version`; a moved date compares weeks against the new date; an unchanged re-read → save-failed banner, typed values kept, focus on Save, guard armed again.
  - AC-3: `goal_archived`, `project_archived`, `week_finalized` + finalized row → one `role="alert"`, fields disabled with values kept, Close only and focused, no cross-week / stale / failed notice; Close, Esc, outside click and the title close control close with no Unsaved Changes question; focus after close on the opener, else `h1`; trap kept.
  - AC-4: `404`, and a stale re-read without the row → dialog closes, one list refetch, focus on `h1` not the Edit button, destructive toast (en, uk).
  - AC-5: `week_finalized` + open row, and + absent row (A1) → error under Date, values kept, focus on Date, Save available.
  - AC-6: order cross-week line → one banner; locked replaces all; stale and save-failed exclusive; a new submit clears both.
- AC-1–4 · unit · `update` `features/i18n/messages/contribution-edit-strings.spec.ts` — the six keys added to `EXPECTED` (en + uk, spec → Strings).
- AC-6 · component · `F/components/day-total-warning.spec.tsx` — unchanged, still passes with `.notice-line`.
- AC-1–4 · manual · recorded in `tests.md` (spec → Accessibility) — keyboard pass and 320 px of cross-week, stale and locked: no horizontal scroll, Close reachable, focus order; screenshots. Non-blocking (R10).

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test` and `build` of `@archipelago/web` (new route).
- `pnpm --filter @archipelago/web test -- src/hooks/use-stale-edit.spec.tsx src/features/goals src/features/projects` — Edit Goal and Edit Project unchanged.
- `pnpm format:check`; read the lint warnings of the changed files, not only the exit code.
