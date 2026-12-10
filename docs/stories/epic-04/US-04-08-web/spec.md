---
artifact_type: specification
story: US-04-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T20:27:36Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
---

# US-04-08-web — Delete a Contribution from the list

## Summary

Every row of the Contributions List that can still change gets a Delete icon button beside Edit.
It opens a local confirmation that names the entry and its consequences and confirms with the new
filled `destructive` button. The BFF `DELETE /api/contributions/[id]` calls
`DELETE /api/v1/contributions/:id` (US-04-08-api); success or `404` closes the dialog silently
after the list and total re-read; every other failure stays inside the dialog.

## Acceptance criteria

- **AC-1** Given a row whose week is open and whose Goal and Project are not archived (a Completed
  Goal included), then it shows a `ghost` `icon` Delete button after Edit, named
  "Delete: {duration}, {date}, {goal}", also when the api's today is unreadable (Edit hidden);
  a row of a finalized week or of an archived Goal or Project has none (its badge unchanged).
  _(CON-AC-18, CON-AC-26, BR-014 D24, epic §4 item 5, epic §6 List actions, design README
  EPIC-04 → List, → Restricted rows, R1, R4, C3)_
- **AC-2** Given Delete, then a modal confirmation opens with the title, the sentence naming
  duration, date and Goal, the three consequences (totals recalculated, Progress and its history
  unchanged, cannot be undone), Cancel and the confirm; the focus starts on Cancel; Cancel, Esc
  or an outside click close it with no request and return the focus to the row's Delete button.
  At 320 px in `en` and `uk` the dialog causes no horizontal page scroll. _(FR-025, CON-AC-29,
  BRD Domain concept — Contribution, epic §3 Delete, epic §6 Delete dialog, NFR-005 Dialogs,
  NFR-006, BR-032, Mobile and Localization release gates, Foundations → Mobile, R3, R11, R14)_
- **AC-3** Given confirm, then it is the filled `destructive` variant with the `Trash2` icon; while
  the request and the list re-read run it shows its spinner with the label kept, Cancel is
  disabled and Esc / outside click do nothing; a second activation sends no second request.
  _(D-04-05, Foundations → Actions, R5, R6)_
- **AC-4** Given the api answers `204`, or `404 contribution_not_found`, then after the
  `['contributions']` queries re-read the dialog closes with no toast or banner, the row is gone,
  the range total is updated, and the focus is on the page title. _(CON-AC-30, CF-05, FR-049,
  ADR-016 §5, ADR-019, epic §11, D-04-31, R7, R8)_
- **AC-5** Given `409 week_finalized`, `project_archived` or `goal_archived`, then the dialog stays
  open with the `warning` banner "can no longer be deleted", the confirm button is removed, the
  focus moves to Cancel, and the list re-reads so the row loses its actions; on close the focus
  goes to the page title when the row's Delete button is gone. _(CON-AC-32, D-04-20, D-04-31, C1)_
- **AC-6** Given `409 stale_write`, then the list re-reads and the dialog stays open: re-read
  without the row → AC-4's exit; row no longer deletable → AC-5's state; row with a new
  `version` → the sentence names the entry as re-read, the `warning` banner "changed somewhere
  else" shows, and Delete stays; a re-read that brings nothing new (no data, same `version`) →
  AC-7's failed banner, Delete stays (pattern 07, Edit's `onUnchanged`). _(D-04-03, D-04-31,
  ADR-016 §6, C2, A1)_
- **AC-7** Given a timeout, network error, `5xx`, `403 forbidden` or any unknown answer, then the
  dialog stays open with the destructive banner "Couldn't delete the contribution. Try again.",
  Delete stays and repeats the same request on demand, nothing retries by itself, and the list
  re-reads; given `session_invalid` / `session_expired` / `session_missing`, the session-ended
  redirect replaces the page, with no banner and no re-read. _(CON-AC-32, ADR-016 §6,
  Foundations → Messages, R9, R10)_

## Out of scope

- Delete from Goal Details: no row actions there (R13).
- BR-009, BR-011, BR-015, CON-AC-28, CON-AC-31, §10 EPIC-05, NFR-003, D-04-10: enforced by the
  api (US-04-08-api AC-2, AC-3); the web shows its answers (AC-5–AC-7).
- ADR-012 `version`: Delete sends none (D-04-03, epic §11 version).
- FR-049 AC 1–2 (toast): settled for dialogs by D-04-27; failures stay inside the dialog.
- NFR-005 Tables, NFR-007: table semantics unchanged; the only new color use is `destructive`.
- Real-browser proof of 320 px and the keyboard path: ADR-021 is `Proposed`; manual checks at
  HUMAN_ACCEPTANCE, keyboard pass in US-04-15-ops (D-04-11).
- Pattern 9a line and `mockups/_shared/mockup.js`: promoted later (story Notes).

## Design — web

### Route

No new page. `app/[locale]/(protected)/contributions/(list)/layout.tsx` composes
`<ContributionEditGate><DeleteContribution><ContributionList …/></DeleteContribution></ContributionEditGate>`;
`requireToday` returns `null` when unreadable, so the gate still renders its children (C3). New
`DELETE` export in `app/api/contributions/[id]/route.ts`
(`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`:
`DELETE` is a supported method).

### Components (`features/contributions/`, pattern 08)

- `components/delete-contribution.tsx` — client owner: `DeleteContributionContext` around
  `children`, then `DeleteContributionDialog` after them (pattern 03); one hook call; exported in
  `index.ts`.
- `components/delete-contribution-context.ts` — `createContext<DeleteContributionValue | null>`.
- `components/delete-contribution-dialog.tsx` — `ConfirmDialog` + `.consequence-list` + at most one
  `Banner` + actions (Cancel `outline` first in the DOM, then the confirm).
- `components/contribution-delete-action.tsx` — `Button variant="ghost" size="icon"`
  `text-muted-foreground`, `aria-haspopup="dialog"`, `aria-label`, `Trash2` `aria-hidden`;
  `null` unless `isEditableContribution(row)`; never gated by Edit's `open`.
- `components/contribution-table.tsx` — the Delete action after the Edit action in
  `.data-table-actions`.
- `hooks/use-delete-contribution.ts` — `use(DeleteContributionContext)`; throws without the owner.
- `hooks/use-delete-contribution-state.ts` — state, mutation, re-read, focus (below).
- `requests/delete-contribution.ts` — `deleteContribution(id, redirectIfEnded):
Promise<DeleteContributionOutcome>`; `204` → `deleted`; `401` → `redirectIfEnded`; else the
  util; never rejects.
- `utils/to-delete-contribution-outcome.ts` — maps a BFF body by `code` (BFF and data).
- `types.ts` — `DeleteContributionOutcome` (`deleted | not_deletable | stale | session_ended |
unexpected`), `DeleteContributionValue = { open(row, event): void }`, `DeleteNotice =
'failed' | 'locked' | 'stale' | null`; the dialog holds an `EditableContribution` (a list row satisfies it; `toReloadedRow` returns it).
- `components/ui/button-variants.ts` — new `variant.destructive` (Design).

`useDeleteContributionState()` returns `{ value, row, isOpen, notice, isBusy, cancelRef,
onOpenChange, confirm, onCloseFocus }`:

- `open(row, event)`: remembers the opener and the row, clears `notice`, opens.
- `confirm()`: synchronous lock ref (as `use-goal-state`), clears `notice`, `mutateAsync`; the
  mutation's `onSettled` returns `invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY })` except
  on `session_ended`, so every outcome is handled after the re-read. No retry (ADR-016 §6).
- `deleted` → forget the opener, close, `focusPageTitle()`; no toast. Edit's `handleDeleted` is
  not reused (it shows a toast).
- `not_deletable` → `notice = 'locked'`, focus `cancelRef` (the api's refusal wins over the
  re-read).
- `stale` → classify with the existing `toReloadedRow(row.id, row.version, cached list of
contributionListQueryKey(useUrlContributionFilters()))`: `gone` → the deleted exit; `locked` →
  row = re-read, `'locked'`, focus Cancel; `fresh` → row = re-read, `'stale'`; `unchanged` (no
  data or same version) → `'failed'` (precedent: pattern 07, same `version` again → unexpected).
- `unexpected` → `'failed'`; the focus stays on the confirm (`keepFocus`).
- `session_ended` → nothing more.
- `isBusy` = mutation pending (it covers the awaited re-read).
- `onCloseFocus(event)`: `preventDefault`; the opener if still connected, else `focusPageTitle()`.
- A `useLayoutEffect` cleanup closes the dialog and resets the mutation when Activity hides the
  layout (as `use-goal-state`).

### Form

None: no input; no validation rule to mirror (api spec → Shared vectors: none).

### UI states

| State                  | Shows                                                                         | Focus      |
| ---------------------- | ----------------------------------------------------------------------------- | ---------- |
| Confirmation           | Title, sentence, three consequences, Cancel, Delete                           | Cancel     |
| Deleting (R6)          | Confirm `isLoading` (spinner for icon, label kept), Cancel disabled, `isBusy` | unchanged  |
| Delete error (R9)      | `Banner tone="destructive"` `failed`; Delete stays                            | confirm    |
| Locked (C1)            | `Banner tone="warning"` `locked`; confirm removed                             | Cancel     |
| Changed elsewhere (C2) | Sentence from the re-read row; `Banner tone="warning"` `stale`; Delete stays  | confirm    |
| Deleted (R7, R8)       | Closed, row gone, total updated, no notification                              | page title |
| Session ended (R10)    | `useSessionEndedRedirect()` full page load                                    | —          |

At most one banner, under the consequence list; the next confirm clears it.

### Design

- Mockup 13: Confirmation, Deleting, Delete error, Deleted. Mockup 01: Default (Delete beside
  Edit), Finalized and Archived rows (no Delete).
- Corrections: design README EPIC-04 → Delete (consequence list, focus to page title);
  Foundations → Actions (filled `destructive` with trash icon; row icon `ghost` `icon` with a
  name), Templates → Confirmation (`max-w-md` via `ConfirmDialog`), Dialogs, Messages. The row
  label follows R4, not mockup 13's "Delete: <Goal name>" (context → Drift).
- `destructive`: `bg-destructive text-primary-foreground hover:bg-destructive-active
active:bg-destructive-active`; compound `shadow-sm` with `size: 'default'`, as `default`.
- Reused: `ConfirmDialog`, `Banner`, `.consequence-list`, `.data-table-actions`,
  `Button keepFocus isLoading`, `focusPageTitle`. No new token; `theme.spec.ts` adds
  `primary-foreground` on `destructive` and on `destructive-active`, 4.5:1 each.

### Strings (`contributions.delete`)

- `action` — Delete: {duration}, {date}, {goal} / Видалити: {duration}, {date}, {goal}
- `title` — Delete this contribution? / Видалити цей внесок?
- `entry` — {duration} on {date} for “{goal}” will be deleted. / Буде видалено {duration} за
  {date} для цілі «{goal}».
- `totals` — The time totals of that day and week are recalculated. / Підсумки часу за цей день і
  тиждень буде перераховано.
- `progress` — The goal's progress and its history do not change. / Прогрес цілі та його історія
  не змінюються.
- `undo` — This cannot be undone. / Цю дію неможливо скасувати.
- `cancel` — Cancel / Скасувати
- `confirm` — Delete / Видалити
- `failed` — Couldn't delete the contribution. Try again. / Не вдалося видалити внесок. Спробуйте
  ще раз.
- `locked.title` — This contribution can no longer be deleted / Цей внесок більше не можна
  видалити
- `locked.text` — Its week was finalized, or its goal or project was archived. / Його тиждень
  фіналізовано або його ціль чи проєкт архівовано.
- `stale.title` — This contribution was changed somewhere else / Цей внесок змінили в іншому місці
- `stale.text` — Check it before you delete it. / Перевірте його, перш ніж видаляти.

`{duration}` via `formatDuration`, `{date}` via `formatCalendarDate` (ADR-020), filled with
`formatMessage`.

### BFF and data

- `lib/api/delete-contribution.ts` — `deleteContribution(id): Promise<Result<null>>`;
  `getLiveAccessToken`; `DELETE` on `'/api/v1/contributions/{id}' satisfies
DeleteContributionData['url']`, `Bearer`, `cache: 'no-store'`,
  `AbortSignal.timeout(API_TIMEOUT_MS)`, no body; `204` → ok. `apiFailure` `expected`:
  `401 session_invalid`, `401 session_expired`, `403 forbidden`, `404 contribution_not_found`,
  `409 week_finalized`, `409 project_archived`, `409 goal_archived`, `409 stale_write`;
  `fields: []` (a `400` → `unexpected`); no `withFormCodes` / `withDateRefusal`.
- `DELETE` handler — `withSameOrigin`; no body read; `id` from `context.params`; ok →
  `new Response(null, { status: 204 })`; failure → `sessionFailureResponse(result)` (ends the BFF
  session on `session_*`); a throw or no context → `bffErrorResponse(unexpectedFailure)`.

`toDeleteContributionOutcome`, by `code`, never status:

| BFF answer                                                      | Outcome         | AC  |
| --------------------------------------------------------------- | --------------- | --- |
| `204`; `contribution_not_found`                                 | `deleted`       | 4   |
| `week_finalized`, `project_archived`, `goal_archived`           | `not_deletable` | 5   |
| `stale_write`                                                   | `stale`         | 6   |
| `401` `session_invalid` / `session_expired` / `session_missing` | `session_ended` | 7   |
| anything else, unreadable body, network error                   | `unexpected`    | 7   |

### Accessibility

- Keyboard: Tab reaches Edit then Delete in the row; Enter / Space opens; Radix traps the focus;
  Esc closes unless busy; focus per UI states.
- Names: the row button's `aria-label` names duration, date and Goal; icons `aria-hidden`; the
  confirm has visible text; `Banner` `role="alert"` announces failure, lock and conflict.
- Not color alone: banners have a title and an icon; the destructive button has text and icon.
- 320 px (NFR-006): `ConfirmDialog` is `w-[calc(100vw-2rem)]`, stacks actions below `sm`, and
  wraps the description (Goal name) with `wrap-anywhere`; `Banner` text wraps too.

### Tests the plan must cover (ADR-001, pattern 12)

- AC-1: delete action shown for an eligible row (Completed Goal included) while Edit's `open` is
  `null`; absent for finalized and archived rows; its accessible name.
- AC-2, 4, 5: dialog content by role and name; pattern-12 dialog checks (Cancel focused, Tab wrap,
  outside `aria-hidden`, focus pulled back, return to trigger or page title).
- AC-3–7: owner + dialog with the request mocked: pending (spinner, Cancel disabled, Esc ignored,
  one request on double activation); each outcome → state, focus, no toast; `stale` classified
  `gone` / `locked` / `fresh` / `unchanged`.
- AC-4–7: `toDeleteContributionOutcome` per row; request (`204`, `401` both ways, network);
  `lib/api/delete-contribution.spec.ts` (URL, method, headers, timeout, `204`, each expected code,
  `400` → unexpected, abort); `route.spec.ts` `DELETE` (foreign origin `403`, `204`, failures
  passed through, `sessionFailureResponse`); `route.int-spec.ts` `DELETE` (seeded session, stubbed
  `fetch`: `204`; `session_invalid` ends the BFF session).
- AC-3: `theme.spec.ts` new pairs; `button` `destructive` classes.
- Manual at HUMAN_ACCEPTANCE (AC-2): 320 px in `en` and `uk` (no horizontal scroll, long
  Goal name wraps); keyboard open / cancel / confirm.

## Open points

- If an Edit elsewhere moved the entry outside the current URL filter, the `stale_write` re-read
  lacks it and AC-6 takes the silent deleted exit while the entry still exists (C2, A1). Recorded
  for the human; not changed here.
- Promote at HUMAN_ACCEPTANCE: the `destructive` variant's line in pattern 9a (story Notes).
- `useDeleteContribution` throws without the owner: existing specs that render `ContributionTable`
  / `ContributionList` and `(list)/layout.spec.tsx` need the owner in their wrapper (a technical
  setup change, listed in the plan).
