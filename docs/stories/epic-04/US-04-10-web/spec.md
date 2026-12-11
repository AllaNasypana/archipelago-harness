---
artifact_type: specification
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T13:58:33Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-10-web — Warn when a day's total exceeds 24 hours

## Summary

The Add Contribution dialog (US-04-04-web) reads the chosen Date's total across every Goal from the
delivered BFF `GET /api/contributions/total?from=<Date>&to=<Date>` and, when that total plus a valid
entered Duration is more than 24 hours, shows a polite one-sentence warning above the actions. The
warning never blocks or changes Save; an unreadable total shows nothing. No api or BFF change.

## Acceptance criteria

- **AC-1** Given the dialog with a Date whose read total is T and a valid Duration D (1–1440 min),
  when T + D > 1440, then the `role="status"` region above the actions holds the warning
  (`contributions.form.dayTotalOver`, `{date}` = the Date, `{total}` = T + D), with no submit; it
  updates as Hours / Minutes are typed. _(CON-AC-09, BR-012, FR-022, D-04-28 Q2, R1, R5, R7)_
- **AC-2** Given T + D = 1440 exactly, or less, then the region is empty; given T + D = 1441, then
  the warning shows. Changing the Date or Duration so the sum falls to 1440 or less empties it.
  _(BR-012 ">24 h", story AC-2, R2)_
- **AC-3** Given an empty or invalid Duration (Hours and Minutes empty, Minutes `60`, `24 h 01 min`,
  a non-digit), then no warning, whatever T is; the Duration error still appears only on submit.
  _(D-04-28 Q3, CON-AC-04 as built)_
- **AC-4** Given the warning is shown, when the user presses Add Contribution, then the same
  validation runs, the same body and `requestId` are posted and the outcome is handled as without
  the warning (dialog closes on success). The warning changes nothing that `hasChanges`, Enter or
  the focus order use. _(CON-AC-09, epic §2, §6, R3, FR-050, FR-051)_
- **AC-5** Given the day's total cannot be read — `5xx`, timeout, network, `400`, a malformed `200`
  body, or `401 session_*` — then no warning and no error text; no redirect, the dialog stays open
  with its values, and Save is unaffected. _(story AC-3, epic §2, D-04-28 Q1, R6)_
- **AC-6** Given a newly chosen Date whose total is still loading, then no warning, never one from
  the previous Date's total; once it arrives the rule of AC-1/AC-2 applies. _(R5)_
- **AC-7** Given the warning applies and a save has failed (D-04-27), then both are shown above the
  actions: the warning first, then the `saveFailed` banner. _(D-04-27, D-04-28 Q4)_

## Out of scope

- The warning in Edit Contribution: US-04-18-web (D-04-13, CON-AC-09 "in Edit"); it may reuse the
  component and helpers below. `excludeId` is not sent here.
- Any api, BFF route or `lib/api` adapter change (R10); the browser request file is reused unchanged.
- The Goal Details dialog (US-04-12-web) inherits the warning through the same `ContributionForm` (R9);
  nothing is built for it here.
- A session-ended redirect from this read (D-04-28 Q1): Save keeps `useSessionEndedRedirect` as built.
- A toast for the warning or for a failed read (FR-049: the warning is inline status, not a notification).

## Design — web

### Route

No route, file convention, Next.js API or config change: the dialog, its gate and `(list)` layout
stay as US-04-04-web built them (so no `node_modules/next/dist/docs/` citation applies). All new
code is Client-side inside `features/contributions`.

### Components (`features/contributions/`, pattern 08)

| File                                    | Role      | What                                                                                                                                                                                                                     |
| --------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `constants.ts`                          | changed   | `CONTRIBUTION_DAY_TOTAL_QUERY_KEY = ['contributions','day-total'] as const` (under `CONTRIBUTIONS_QUERY_KEY`, outside `'total'`); `DAY_MINUTES = 1440`                                                                   |
| `utils/exceeded-day-total.ts`           | new util  | `exceededDayTotal(dayTotalMinutes: number, duration: DurationResult): number \| null` — `duration.ok` and sum > `DAY_MINUTES` → the sum, else `null`                                                                     |
| `utils/contribution-day-total-query.ts` | new util  | `contributionDayTotalQueryOptions(date: string)` → `{ queryKey: [...CONTRIBUTION_DAY_TOTAL_QUERY_KEY, date], enabled: date !== '', queryFn }`; `queryFn` = `getContributionTotal({ from: date, to: date }, () => false)` |
| `hooks/use-contribution-day-total.ts`   | new hook  | `useContributionDayTotal(date: string, hours: string, minutes: string): string \| null` — the warning text or `null`                                                                                                     |
| `hooks/use-contribution-form.ts`        | changed   | calls `useContributionDayTotal(date, hours, minutes)` with its watched values; returns `dayTotalWarning: string \| null`                                                                                                 |
| `components/day-total-warning.tsx`      | new UI    | `DayTotalWarning({ text }: DayTotalWarningProps)`, `text: string \| null`; renders only (no hook)                                                                                                                        |
| `components/contribution-form.tsx`      | changed   | renders `<DayTotalWarning text={dayTotalWarning} />` after `DescriptionField`, before the `saveFailed` `Banner` and `.form-actions`                                                                                      |
| `types.ts`                              | unchanged | `ContributionTotalOutcome`, `DurationResult` reused                                                                                                                                                                      |

Rules of the design:

- **Distinct key.** The list total's key `['contributions','total',{from:d,to:d}]` is not reused: a
  list URL filtered to that day would share the cache entry, and the list's `queryFn` throws on
  `session_ended` (→ `useSessionClearRedirect`), which the dialog must never do. Under
  `CONTRIBUTIONS_QUERY_KEY`, the form's existing `onSettled` invalidation re-reads it (R11).
- **No redirect.** `redirectIfEnded` always answers `false`, so a `401` falls to `{ kind: 'failed' }`
  in the unchanged `requests/get-contribution-total.ts`; the `queryFn` never throws on purpose.
- **`enabled: date !== ''` is required:** `contributionFilterParams` drops an empty value and the BFF
  would answer the current week's total.
- **No `keepPreviousData`** and no `placeholderData`: while a Date's read is pending `data` is
  `undefined` → no warning (AC-6). A cached Date shows its cached total at once.
- **Failure persistence.** No retry and no refetch on focus (`providers/query-provider.tsx`,
  D-03-42): a failed read stays failed until the Date changes to an uncached Date or the form's
  `onSettled` invalidates `['contributions']` after a save (also after an `unexpected` one). Any
  query error state also means no warning.
- **The hook** reads `useI18n()`, `useQuery(contributionDayTotalQueryOptions(date))`, takes
  `toDurationMinutes(hours, minutes)` and `exceededDayTotal(...)`; when `data?.kind === 'total'` and
  the sum is not `null` it returns `formatMessage(texts.dayTotalOver, { date: formatCalendarDate(locale, date), total: formatDuration(locale, sum) })`, else `null`.
  No `useMemo` / `useCallback` (pattern 01). The web computes no day or week: it sends the chosen
  `YYYY-MM-DD` (ADR-014, R8).
- `ContributionForm` still calls one hook (`useContributionForm`), per pattern 08.

### Form

No field, schema, default or submit change. `contributionFormSchema`, `toDurationMinutes`, the
submit lock, `requestId`, `hasChanges`, `handleFormEnterKeyDown` and the field-error flow stay as
built (AC-3, AC-4). The warning reads the raw watched `date`, `hours`, `minutes`; it never sets or
clears a form error.

### UI states

| State                                         | Region above the actions                                    |
| --------------------------------------------- | ----------------------------------------------------------- |
| Day total loading (dialog open, Date changed) | empty                                                       |
| Read failed / session ended / malformed body  | empty; no error text                                        |
| Duration empty or invalid                     | empty                                                       |
| T + D ≤ 1440                                  | empty                                                       |
| T + D > 1440                                  | the warning                                                 |
| Warning + failed save                         | warning, then `Banner tone="destructive"` `saveFailed`      |
| Saving (`isBusy`)                             | warning stays as the values give it; Save shows its spinner |
| Saved                                         | dialog closes as built                                      |

### Design

- Mockup `06-add-contribution.html` state **09 Daily total over 24 h** (`day-total`); states
  Filled (empty region), Server error (banner), Saving. Design README → EPIC-04 → Daily total over
  24 h: above the actions, as soon as Date and Duration give > 24 h, never blocks. Form dialog
  layout (`max-w-lg`, one column) unchanged.
- **Not `Banner`.** Pattern 09 puts a lasting notice in `Banner`, and Foundations → Messages calls
  a banner a lasting page state; this warning follows the values as they are typed, and D-04-28 Q2
  fixes it as a polite status, one sentence, no `h2` title — `Banner tone="warning"` is `role="alert"`
  with an `h2` and `p-4`. So it is its own small component, and its one-use class set stays in its
  JSX (pattern 09 last table row). A second user (US-04-18-web) imports the component, not the classes.
- `DayTotalWarning` markup:
  - Always mounted: `<div role="status" className="empty:-mt-5">` — a live region present before its
    text is announced reliably; empty, it cancels the form's `gap-5` (precedent
    `ContributionSavedRegion`, `empty:-mt-6`).
  - With `text`: inside it a box `flex items-start gap-3 rounded-lg border border-warning bg-warning-soft p-3 text-sm`,
    a `TriangleAlert` icon (`lucide-react`) `aria-hidden="true"` `mt-0.5 size-4 shrink-0 text-warning`, and
    `<p className="min-w-0 flex-1">{text}</p>` in the default foreground colour.
- Tokens: existing `--warning`, `--warning-soft` only; no new token or class. `--warning-text` is
  badge-only (pattern 09) and not used; orange is not an error colour (NFR-007): the warning uses
  the warning pair, the failure keeps `destructive`.

### Strings

New key in `contributions.form` (both files, `messages.spec.ts` parity):

| Key            | `en`                                                                                      | `uk`                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `dayTotalOver` | `With this entry, {date} adds up to {total} — more than 24 hours. You can still save it.` | `Із цим записом за {date} набирається {total} — це більше ніж 24 години. Зберегти його все одно можна.` |

`{date}` via `formatCalendarDate(locale, date)` (medium, UTC); `{total}` via `formatDuration(locale,
T + D)` ("24 h 30 min" / "24 год 30 хв"); placeholders via `formatMessage` (ADR-020, pattern 10).
No `Intl.*` call outside `features/i18n`. Copy from mockup 06 (R7). BR-032: localization changes no
calculation.

### BFF and data

| Call                                                                | Where                                            | Outcome → UI                                                                                      |
| ------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `GET /api/contributions/total?from=<Date>&to=<Date>` (no other key) | `requests/get-contribution-total.ts` (unchanged) | `200 { totalMinutes, count }` → `{ kind: 'total' }` → T = `totalMinutes`                          |
| same                                                                | same                                             | `400`, `5xx`, timeout, network, malformed body → `{ kind: 'failed' }` → no warning                |
| same                                                                | same, `redirectIfEnded` = `() => false`          | `401 session_invalid` / `session_expired` / `session_missing` → `{ kind: 'failed' }` → no warning |

- The BFF route `app/api/contributions/total/route.ts` and `lib/api/get-contribution-total.ts` are
  reused as is; `from === to` passes `isDateRangeOrdered`. NestJS answers that day across all Goals
  (US-04-06-api spec AC-2). No `excludeId` (Add only). The read writes no cookie and never ends the
  session (pattern 07, GET read).
- No session effect; Save keeps its own session-ended handling.

### Accessibility

- Polite `role="status"` region, always mounted; the sentence names the state and the icon is
  decorative, so the state is not colour alone (NFR-005). An alert is not used: it would re-fire on
  each Hours / Minutes keystroke.
- Nothing focusable is added: Tab order, Enter (FR-051) and the dialog focus trap are unchanged.
- At 320 px the sentence wraps inside the dialog's scroll area with no horizontal scroll (NFR-006,
  epic Mobile gate).
- Manual checks (stage contract → Manual checks): 320 px wrap; a screen reader announces the
  warning politely once it appears and does not interrupt typing.

### Tests (for the plan's matrix)

- Unit `exceededDayTotal`: 1439+1 → `null`, 1440+1 → 1441, 1380+60 → `null`, 1380+61 → 1441,
  0+1440 → `null`, an invalid Duration (`duration_range`, `minutes_range`) with T = 1440 → `null`.
- Unit `contributionDayTotalQueryOptions`: key `['contributions','day-total',date]`, `enabled` false for
  `''`, `queryFn` requests `from=to=date` only and returns `failed` on a `401 session_expired` with no
  redirect.
- Hook `useContributionDayTotal` (`renderHook`, test `QueryClient`, `fetch` stubbed): loading → `null`;
  total over → `en` text; failed / session-ended / malformed → `null`; Date change → `null` until the
  new read, never the old total; invalid Duration → `null`.
- Component `ContributionForm`: warning appears in `role="status"` on typing (AC-1); 1440 vs 1441
  (AC-2); removed on Date / Duration change; Save posts the same body with the warning shown (AC-4);
  warning before the `saveFailed` banner in DOM order (AC-7); a failed read leaves the dialog open and
  saving works (AC-5).
- `messages.spec.ts` parity covers the new key.

## Open points

- A save that times out on the client but commits on the server (the AC-7 scenario) is followed by
  the `onSettled` re-read, whose total then includes the entry; the warning adds the entered minutes
  again, so it may over-count once. A retry returns the same row (ADR-016 §3); nothing breaks.
  Non-blocking; not designed around.
- The read starts when the dialog opens (Date defaults to today), not only after a Duration is
  typed, so the warning can appear at the first keystroke; the plan may keep that.
- `DAY_MINUTES` duplicates the private `TOTAL_MAX` of `to-duration-minutes.ts`; the plan decides
  whether that util imports the constant (a minimal, local change) or leaves it.
