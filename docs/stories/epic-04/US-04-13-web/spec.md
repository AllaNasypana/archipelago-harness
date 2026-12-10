---
artifact_type: specification
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T19:04:51Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-13-web — Show cross-week and conflict states in Edit Contribution

## Summary

This story extends the delivered Edit Contribution dialog (US-04-07-web):

- A status line names both weeks when the chosen Date leaves the entry's week. The weeks come from the api.
- A `409 stale_write` reloads the saved row and shows the "changed somewhere else" banner.
- A save refused because the entry is no longer editable locks the dialog, with Close as the only action.
- An entry deleted in another tab closes the dialog with an error toast.

The api contract (US-04-07-api) is unchanged. Risk stays `normal`: the only new BFF route is a read that never changes the session.

## Acceptance criteria

- **AC-1** Given the dialog is open, when the week of the chosen Date (api `GET /weeks/of`) differs from the stored date's week, then an info status line above the actions names both week ranges. When the Date returns to the original week, the line goes away. No line is shown while either read is pending, has failed or answered `session_*`. The line never blocks Save and never redirects. _(CON-AC-19, CF-07, epic §6, D-04-08, ADR-014 Web, ADR-020, R1–R3)_
- **AC-2** Given the save answers `409 stale_write`, then:
  - Nothing is retried. Save and every close stay blocked until the re-read ends.
  - The dialog stays open and re-reads the list the page shows.
  - The form resets to the fresh row, the warning banner "changed somewhere else" is shown and the focus is on Date. The next save sends the fresh `version`.
  - Row gone → AC-4. Row present but not editable → AC-3, with the fresh values.
  - Row present with the same `version` (the re-read failed) → the save-failed banner (D-04-27), the typed values kept, the focus on Save Changes and the leave guard armed again.
    _(NFR-003, ADR-012 Refusal/Web, D-04-03, ADR-016 §6, C2, pattern 07)_
- **AC-3** Given the save answers `409 project_archived` or `409 goal_archived` (C7), or `409 week_finalized` and the re-read row has `weekFinalized: true` (C1), then:
  - One warning banner (`role="alert"`) is shown. The cross-week line, the stale banner and the save-failed banner are hidden (C6).
  - Every field is disabled and keeps its value. Cancel and Save Changes are replaced by one **Close**, which takes the focus (C5).
  - Close, Esc, an outside click and the title-row close control all close the dialog at once, with no Unsaved Changes question. Leaving the page asks no question either (C3).
  - After the close, the focus goes to the opener if it still exists, else to the page title.
    _(CON-AC-18, CON-AC-26, CON-AC-32, BR-015, design README → Edit, C1, C3, C5, C7)_
- **AC-4** Given the save answers `404 contribution_not_found`, or the AC-2 re-read no longer finds the row, then:
  - The dialog closes with no question.
  - `['contributions']` is invalidated, so the list refreshes.
  - The focus goes to the page title, never to the row's Edit button.
  - A `destructive` error toast shows `errors.contribution_not_found`.
    _(CON-AC-32, FR-049, D-04-30, ADR-016 §5, design README → Edit, C4, C5, A1)_
- **AC-5** Given `409 week_finalized`, when the re-read row is open, or absent from the list the page shows (A1), then the delivered "Week finalized" error shows under Date. The values are kept, the focus is on Date and Save stays available. _(C1, CON-AC-20, design README → Refused dates)_
- **AC-6** Above `.form-actions` the notices appear in this order: the day-total warning (when US-04-18-web adds it to Edit), then the cross-week line, then at most one banner. The locked banner replaces every other notice. The stale and save-failed banners are mutually exclusive, and a new submit clears both. _(C6, D-04-28)_

## Out of scope

- Any api change: a code that tells the source week from the destination week, and `GET /contributions/:id`. Both are out of scope by clarification decision.
- Locking the dialog from a background refetch without a Save (C6).
- The day-total warning in Edit (US-04-18-web), Delete (US-04-08) and the keyboard-pass story.
- `403 forbidden` stays `unexpected`, which shows the save-failed banner (R7). Edit never answers `goal_completed` (R5).

The other sources are met by delivered code or by the api, and this story leaves them unchanged:

- BR-009, BR-011, BR-013, BR-014 D24, BR-015, BR-018, FR-024, epic §3 Edit and §4 5–7, CON-AC-20, CON-AC-28, D-04-20: the api (US-04-07-api); the dialog shows their refusals (AC-3, AC-5).
- CON-AC-23–25, epic §6 prefill and validation, design README → Refused dates: US-04-07-web, kept.
- FR-050, D35, design README → Forms: the guard is kept, except in the locked state (C3).
- FR-051, D37, NFR-005 Forms: the delivered `handleFormEnterKeyDown`, which skips disabled fields.
- NFR-005 Dialogs, design README → Dialogs: the `FormDialog` focus trap is kept; new focus targets in AC-2 to AC-4.
- NFR-006, NFR-007: the manual 320 px check (Accessibility); no new tokens.
- D-04-27, D-04-28, FR-049, design README → Messages: AC-2, AC-4, AC-6.
- design README → Restricted rows: the delivered list rows, shown after the locked dialog closes.
- BR-032: Strings.

## Design — web

### Route

There is no new page. The new BFF route is `app/api/weeks/of/route.ts`, a `GET` route handler (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`, `NextRequest.nextUrl.searchParams`), built like `app/api/weeks/today/route.ts`:

- It reads only `date`. A missing value, or one that is not `YYYY-MM-DD`, gets `400 { code: 'validation_failed' }` without a call to NestJS.
- Otherwise it calls `getWeekOf(date)` (`lib/api/get-week-of.ts`, delivered). It answers `200 { weekStart, weekEnd }` with `Cache-Control: no-store`, or `bffErrorResponse(result)`.
- It never ends the session and never writes a cookie (pattern 07 GET read, pattern 11). It has no `withSameOrigin`.

### Components (`features/contributions/`, pattern 08)

- `hooks/use-edit-contribution-state.ts` (owner) gains the AC-4 "deleted" exit:
  - Close the dialog.
  - Move the focus to the page title, not the opener.
  - Call `showErrorToast` directly; the caller unmounts (pattern 07).
- `components/edit-contribution-form.tsx` stays the per-opening component and makes one hook call. It renders the form part, keyed by the current row's `version`.
- New `hooks/use-edit-contribution-reload.ts` (name for the plan) holds the state that must sit above the key:
  - the current row: the opening row or a re-read one;
  - `isLocked`;
  - `useStaleEdit`;
  - the re-read and its classification, which reads the list key of the current URL filters.
- `hooks/use-edit-contribution-form.ts` (below the key):
  - maps the new outcomes (Outcomes table);
  - arms the guard only while the dialog is not locked;
  - includes the re-read in `isBusy`.
- New `hooks/use-cross-week-line.ts` — `useCrossWeekLine(storedDate, date): string | null`. It runs two `weekOf` queries and returns the text when both answered `week` and their `weekStart` differ.
- New `requests/get-week-of-date.ts` — `getWeekOfDate(date): Promise<WeekOfOutcome>`, with `WeekOfOutcome = { kind: 'week'; week: { weekStart; weekEnd } } | { kind: 'failed' }`.
  - Any non-200 answer (including `session_*`), a bad shape or a network error is `failed`.
  - It never redirects and never rejects.
- New `utils/week-of-query.ts` — `weekOfQueryOptions(date)`:
  - key `[...WEEK_OF_QUERY_KEY, date]`, with `WEEK_OF_QUERY_KEY = ['weeks', 'of']` in `constants.ts`. The key is outside `['contributions']`, so a save does not invalidate it.
  - `enabled: date !== ''`.
- New `utils/to-reloaded-row.ts` — a pure function `(id, version, list data) → { kind: 'gone' } | { kind: 'unchanged' } | { kind: 'locked'; row } | { kind: 'fresh'; row }`. `locked` is decided by `isEditableContribution`.
- `utils/to-update-contribution-outcome.ts` adds the new kinds. It maps by `code`, never by status.
- `components/contribution-form-view.tsx` adds:
  - the cross-week line and the stale and locked banners, in the AC-6 order;
  - disabled fields and the Close-only actions when locked.
- New `components/cross-week-line.tsx` — an always-mounted polite `role="status"` region, like `DayTotalWarning`, so the text is announced when it appears. It uses the `Info` icon and `border-info bg-info-soft`.
- `types.ts`:
  - `UpdateContributionOutcome` gains the new kinds.
  - `WeekOfOutcome` is new.
  - `ContributionFormState` gains `crossWeekLine`, `isStale`, `isLocked`, `closeRef` and `handleClose`.
- `src/hooks/use-stale-edit.ts` (shared with Edit Goal and Edit Project) gains, per C2:
  - an optional re-read `() => Promise<unknown>`, default `router.refresh()`;
  - a way for the caller to handle "same `version` after the re-read", default the `errors.unexpected` toast.
  - With the defaults, Edit Goal and Edit Project are unchanged. The plan chooses the signature.
- `src/styles/components.css` — the class set `flex items-start gap-3 rounded-lg border p-3 text-sm` is now used twice (`DayTotalWarning` and the cross-week line). It moves to one class, e.g. `.notice-line` (pattern 09). `DayTotalWarning` looks the same.

Reused: `Banner`, `Button`, `focusPageTitle`, `showErrorToast`, `formatCalendarRange`, `contributionListQueryKey`, `contributionFiltersSchema`, `useLeaveGuard`.

### Outcomes (`patchUpdateContribution`)

| BFF answer                                                       | Outcome          | Dialog                                     |
| ---------------------------------------------------------------- | ---------------- | ------------------------------------------ |
| 200                                                              | `updated`        | as delivered                               |
| `validation_failed`, `date_in_future`, `goal_not_active_on_date` | `field_errors`   | as delivered                               |
| `week_finalized`                                                 | `week_finalized` | re-read: `weekFinalized` → AC-3, else AC-5 |
| `stale_write`                                                    | `stale`          | AC-2                                       |
| `project_archived`, `goal_archived`                              | `not_editable`   | AC-3, no re-read                           |
| `contribution_not_found`                                         | `deleted`        | AC-4                                       |
| `session_*`                                                      | `session_ended`  | redirect, as delivered                     |
| `forbidden`, anything else, network, timeout                     | `unexpected`     | save-failed banner                         |

### Re-read rules

- **Source.** Only the list the page shows: the infinite query `contributionListQueryKey(filters of the current URL)`, once its refetch has finished. The `onSettled` invalidation of `['contributions']` stays (ADR-016 §6). No other cached `['contributions','list',…]` entry is searched, because an inactive list may hold an old `version`. The row is looked up by `id` across every loaded page.
- **Stale (AC-2).** Before the re-read, the form awaits `dropSentinel()` (pattern 08).
  - `fresh`: the current row is replaced and the form part remounts by `version`.
  - `locked`: the current row is replaced and the dialog is locked.
  - `gone`: AC-4.
  - `unchanged`: the save-failed banner, then `arm()` again.
- **`week_finalized` (C1).** The same lookup, but the row is not replaced. `locked` (`weekFinalized`) → AC-3. Anything else → AC-5.

### Form

The fields, the Zod schema (`contributionFormSchema`, with the US-04-04-api vectors) and the submit are unchanged. The submit sends the current row's `version`.

When the dialog is locked:

- The Date trigger, Hours, Minutes and Note are natively `disabled` and keep their values.
- The guard is `useUnsavedChangesGuard(hasChanges && !isLocked, close, 'dialog')`.

### UI states

Focus per state is in AC-2 to AC-5.

- Re-reading: Save `isLoading`, Cancel disabled, no close (`isBusy`).
- Stale, reloaded: `Banner warning` with `edit.stale.*`. Stale, unchanged: `Banner destructive` with `form.saveFailed`.
- Locked: `Banner warning` with `edit.locked.*`, fields disabled, one `outline` **Close**.

### Design

- Mockup `docs/design/mockups/epic-04-contributions/10-edit-contribution.html`, states 11 Cross-week change, Changed elsewhere and No longer editable. State 12 and Server error stay as delivered.
- Design README → EPIC-04 → Edit applies: one warning, the fields disabled, Close as the only action.
- One deviation, by C3: in the locked state the mockup's title close control goes to Unsaved changes. Here it closes the dialog at once.
- After the close, the rows show list states 14 and 15 (`01-contributions-list.html`, delivered).
- Tokens: `info`, `info-soft`, `warning`, `warning-soft`. No new token.

### Strings (`en` / `uk`)

- `contributions.edit.crossWeek`
  - en: "This moves the contribution from the week of {from} to the week of {to}. It can be saved while both weeks are open."
  - uk: "Внесок перейде з тижня {from} до тижня {to}. Зберегти його можна, доки обидва тижні відкриті."
- `contributions.edit.stale.title`
  - en: "This contribution was changed somewhere else"
  - uk: "Цей внесок змінили в іншому місці"
- `contributions.edit.stale.text`
  - en: "The form now shows the latest saved values. Make your changes again and save."
  - uk: "Форма показує останні збережені значення. Внесіть зміни ще раз і збережіть."
- `contributions.edit.locked.title`
  - en: "This contribution can no longer be changed"
  - uk: "Цей внесок більше не можна змінити"
- `contributions.edit.locked.text`
  - en: "Its week was finalized, or its goal or project was archived. Your changes were not saved."
  - uk: "Його тиждень фіналізовано або його ціль чи проєкт архівовано. Ваші зміни не збережено."
- `errors.contribution_not_found`
  - en: "This contribution was deleted somewhere else."
  - uk: "Цей внесок видалили в іншому місці."

`{from}` and `{to}` are `formatCalendarRange(locale, weekStart, weekEnd)`. Close reuses `contributions.form.close`.

### BFF and data

- `GET /api/weeks/of?date=` calls `GET /api/v1/weeks/of`. It goes through the new route and `lib/api/get-week-of.ts`. A failure shows nothing: there is simply no line.
- `PATCH /api/contributions/[id]`: the delivered route and adapter, unchanged. How each answer is shown is in the Outcomes table.
- The list re-read uses the active `['contributions','list',filters]` query. A failed refetch gives `unchanged` (AC-2) or AC-5.
- The only session effect is the delivered `session_ended` redirect on Save. The week read never redirects (pattern 07, the D-04-28 exception).

### Accessibility

- The cross-week line is a polite, always-mounted `role="status"`. The stale and locked banners are `role="alert"`.
- Every notice has an icon and text, so colour never carries the meaning alone.
- In the locked state the focus moves to Close when Save is removed. Tab and the Enter rule skip the disabled fields.
- Pattern 12 dialog assertions apply to each new state:
  - the focus in that state;
  - the focus trap is kept;
  - the focus after the close: the opener, else the page title, and always the page title after AC-4.
- Manual check, non-blocking (R10): a keyboard pass and a 320 px check of the cross-week, stale and locked states. There must be no horizontal scroll and Close must be reachable. Capture screenshots and the focus order.

### Test levels (for the plan)

- **Unit:**
  - `toUpdateContributionOutcome` for every row of the Outcomes table;
  - `toReloadedRow` for its four kinds, including a row on page 2;
  - `getWeekOfDate`: 200, bad shape, 401, 500, network error;
  - `weekOfQueryOptions`.
- **Route** (`app/api/weeks/of/route.spec.ts`):
  - a bad or missing `date` gets 400 without a call to NestJS;
  - ok gets 200 with `no-store`;
  - `session_*` gets `401 { code }` with no cookie change.
- **Hooks:**
  - `useCrossWeekLine`: same week; other week; back to the same week; one read failed or pending.
  - `useStaleEdit`: the existing cases unchanged, plus the custom re-read and the case where the caller handles the same `version`.
  - The reload hook: each kind, for stale and for `week_finalized`.
- **Components** (`edit-contribution*.spec.tsx`):
  - AC-1 to AC-6, including the C1 branch both ways;
  - A1: a filtered-out row → AC-4 after stale, AC-5 after `week_finalized`;
  - each test asserts the notice order, the focus, and that no Unsaved Changes question appears where none is due.
- **Strings:** the `messages.spec.ts` parity test covers the new keys.

## Open points

- Remount scope: keying the part that holds `FormDialogContent` remounts the Radix content, which may fire its close auto-focus. The plan keys only what must remount (the RHF form), or otherwise keeps the dialog open with the focus on Date. The test asserts that result.
- A1 is an accepted edge: after `stale_write`, a row that another tab moved outside the current filters is reported as "deleted somewhere else".
- The option names of `useStaleEdit` are the plan's choice. The `contributions` row of the module map is updated at acceptance.
