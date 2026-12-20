---
artifact_type: specification
story: US-06-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T12:32:11Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T12:31:26Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-21-web — Name the affected weeks in Archive Goal and Mark as Completed

## Summary

The Archive and Mark as Completed confirmations on Goal Details read, on every opening, the weeks
whose plans will need a review (US-06-21-api) and name them as date ranges with the year; Mark as
Completed also says, without a warning, that the Goal stays in this week's plan. The confirm waits
for that read; a failed read shows an error with Try again. The actions themselves are unchanged
(BRD D45, D-06-29, D-06-31).

## Acceptance criteria

- **AC-1** Given Archive on Goal Details, when the read answers `weeks` of 1–5, then the list
  holds one weeks line (`archiveDialog.weeks`, plural by the count) naming each week as
  `formatCalendarRange` joined by `formatList`, in the api's order; with `weeks: []` that line is
  absent and the list is the three other bullets only. _(GOAL-AC-28, FR-020, BR-010 D45, EPIC-06
  decision 34, BR-032, C1, C2, C3)_
- **AC-2** Given Mark as Completed, when the read answers, then the stays line
  (`completeDialog.staysInCurrentWeek`) shows exactly when `staysInCurrentWeek` is `true`, as a plain
  bullet with no warning tone or icon, and the weeks line (`completeDialog.weeks`) exactly when
  `weeks` is not empty, stays line first; with neither, the list is the three other bullets only.
  _(GOAL-AC-23, FR-019, BR-010 D45, EPIC-06 decision 34, WF-AC-42, §2.4, BR-032, C1, C2)_
- **AC-3** Given either button, then the dialog opens at once with the focus on Cancel and the read
  starts; while it runs, the loading line shows in the weeks lines' place and the confirm is
  `aria-disabled` (a click or Enter sends nothing); a reopened dialog reads again and never shows an
  earlier opening's answer. _(FR-019, FR-020, GF-05 step 3, GF-07 step 2, README EPIC-02 Archive
  dialog, R2, C4, C5)_
- **AC-4** Given the read fails (any non-2xx other than a session end, an unreadable `200`, a
  network error, offline), then a destructive Banner with Try again shows below the list and the
  confirm stays `aria-disabled`; Try again repeats the read with the Banner kept and the focus on
  it; a success removes the Banner and, if the focus was on Try again, moves it to Cancel. A session
  end leaves through the session-clear route. _(FR-019, FR-020 "cannot be read", NFR-005, C4, C5)_
- **AC-5** Given Cancel, Escape or an outside click in any read state, then the dialog closes with
  no POST and the Goal unchanged; the focus returns to the opening button. _(GOAL-AC-24, NFR-005
  Dialogs, R8)_
- **AC-6** Given a successful read, when the user confirms, then archive or completion runs through
  the delivered `useGoalState` path, its outcomes unchanged (`use-goal-state.ts`, the re-read
  effect of `useGoalState`): one POST, no second read; success closes with no toast; an
  `unexpected` outcome while the re-read still offers the action keeps the dialog open with its
  `hasDialogError` Banner and no toast; a 409 (`project_archived`, or `goal_changed` on
  completion) or an `unexpected` outcome once the action is no longer offered closes the dialog
  with its delivered warning or destructive toast — whatever changed in a plan while the dialog
  was open. _(BRD D45, FR-049, R4)_

## Out of scope

- The Archive Project dialog and its read (US-06-22-web); a no-year range style (C3).
- Any change to the archive and complete calls, their refusals and re-read (AC-6).
- Context quotes met elsewhere: BR-019 D44, D-06-30, D-06-31 (which weeks: the api decides, R1;
  the web derives none, ADR-014 web, ADR-020); NFR-006 (the delivered dialog, no new layout);
  NFR-007 (no new colour); §2.4 archived-Goal Archived warning (Weekly Focus page, US-06-20-web).
- R5: `staysInCurrentWeek` with the current week in `weeks` cannot reach this UI; both lines would
  show if it did (AC-2 states each line on its own).

## Design — web

### Route

No page change. Two BFF GET route handlers, mirroring the api paths so US-06-22-web adds
`project-archive/[projectId]` beside them (`route.md` → Parameters, `context.params` a Promise;
`dynamic-routes.md`, in `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/`):

| File | Answer |
| --- | --- |
| `app/api/focus/impact/goal-archive/[goalId]/route.ts` | `GET` → `200 { weeks }` |
| `app/api/focus/impact/goal-completion/[goalId]/route.ts` | `GET` → `200 { weeks, staysInCurrentWeek }` |

Both as `app/api/goals/[id]/progress-events/route.ts`: no `withSameOrigin` (pattern 11, GET),
`Cache-Control: no-store`, failures through `bffErrorResponse` only (never
`sessionFailureResponse`: a GET ends no session, pattern 07, D-03-41), a throw → `500 unexpected`.

### Components

| File (role) | Does |
| --- | --- |
| `lib/api/affected-weeks.ts` (server-only) | `type AffectedWeek = { weekStart: string; weekEnd: string }`; `parseAffectedWeeks(value: unknown): AffectedWeek[] \| null` (array, each both keys `isDateShape`) |
| `lib/api/get-goal-archive-impact.ts` | `getGoalArchiveImpact(goalId): Promise<Result<{ weeks: AffectedWeek[] }>>`; path `satisfies GetGoalArchiveImpactData['url']` with `{goalId}` encoded |
| `lib/api/get-goal-completion-impact.ts` | `getGoalCompletionImpact(goalId): Promise<Result<{ weeks: AffectedWeek[]; staysInCurrentWeek: boolean }>>`; `GetGoalCompletionImpactData['url']` |
| `features/goals/types.ts` | `GoalImpactKind = 'archive' \| 'completion'`; `GoalImpact = { weeks: AffectedWeek[]; staysInCurrentWeek: boolean }`; `GoalImpactOutcome = { kind: 'impact'; impact: GoalImpact } \| { kind: 'session_ended' } \| { kind: 'failed' }`; `AffectedWeek` type-imported from `lib/api/affected-weeks.ts` (as `Goal`) |
| `features/goals/constants.ts` | `GOAL_IMPACT_QUERY_KEY = ['goal-impact']` |
| `features/goals/requests/get-goal-impact.ts` | `getGoalImpact(goalId, kind, redirectIfEnded): Promise<GoalImpactOutcome>`; one `fetch` to `/api/focus/impact/goal-<kind>/<goalId>`; shape check (`isDateShape`; completion needs a boolean, archive → `staysInCurrentWeek: false`); never rejects |
| `features/goals/utils/goal-impact-lines.ts` | pure `goalImpactLines(locale, messages, kind, impact): string[]`: the lines of AC-1/AC-2 in order |
| `features/goals/hooks/use-goal-impact.ts` | `useGoalImpact({ goalId, kind, isOpen })` → `{ state: 'loading' \| 'failed' \| 'ready'; lines: string[]; isRetrying; retry; retryRef; cancelRef }` (below) |
| `goal-details-gate/goal-impact-lines.tsx` (part, flat) | the weeks `li`s, or the loading `li` |
| `goal-details-gate/goal-impact-error.tsx` (part, flat) | the read-failure `Banner` with Try again |
| `archive-goal-dialog.tsx`, `complete-goal-dialog.tsx` (changed) | take `goalId`; call `useGoalImpact` (their one hook besides `useI18n`); the `weeklyFocus` `li` replaced by `GoalImpactLines`; `GoalImpactError` after the list; Cancel `ref={cancelRef}`; confirm `keepFocus`, `disabled={state !== 'ready'}`, `isLoading={isBusy}`, `onClick` ignores a click unless `ready` (pattern 9a) |
| `goal-state-actions.tsx` (changed) | passes `goalId={id}` to both dialogs; `useGoalState` unchanged |
| `features/i18n/utils/format-list.ts` + `index.ts` export | `formatList(locale, items: string[]): string`: `Intl.ListFormat` `conjunction`/`long` with `LOCALE_TAGS`, plain spaces (`plainSpaces`) |

Both parts sit flat in `goal-details-gate/`: their importers are in that folder (pattern 08).

**`useGoalImpact`.** `useQuery`: key `[...GOAL_IMPACT_QUERY_KEY, kind, goalId]`, `enabled: isOpen`,
`staleTime: 0`, `gcTime: 0`, `networkMode: 'always'` (query-core 5.107.1 `retryer.js`
`canFetch`: only `online` waits for the connection, so offline the read runs and fails at once
instead of pausing: FR-019 / FR-020 "cannot be read … can try again"; D-06-26 by analogy), retry
off (`QUERY_DEFAULTS`, D-03-42), `queryFn` → `getGoalImpact(goalId, kind, redirectIfEnded)` with the hook's `useSessionClearRedirect()` handler.
State: a fetch running and no retry → `loading` (whatever the cache holds, as
`useExpectedAttention`; `queryObserver.js` `createResult` with `_optimisticResults` reports a
fetch that `shouldFetchOptionally` starts when `enabled` turns true on stale data as `fetching` in
that render, so a reopening shows Loading, never an earlier answer); a retry running → `failed`
with `isRetrying`; `impact` → `ready`; `failed` → `failed`; `session_ended` or no data → `loading`
(the page is being replaced). `retry` ignores a call while `isRetrying`, records whether the focus
was on Try again, then refetches; when the answer is `impact` and the focus has not moved to
another element in between (Try again's own removal is not moving, as `useLoadMoreFocus`,
`src/hooks/use-load-more-focus.ts`), it focuses `cancelRef.current`.
A read never moves the focus otherwise (C5).

### UI states

| State | List (in the weeks lines' place) | Below the list | Confirm |
| --- | --- | --- | --- |
| Loading (first read of an opening) | one `li` holding a `span role="status" class="text-muted-foreground"` with `impact.loading` | — | `aria-disabled` |
| Failed | no weeks line | `Banner tone="destructive"` (`role="alert"`) `impact.error`, `action`: `Button variant="outline" size="sm" keepFocus`, `RefreshCw` `aria-hidden`, label `common.loadMore.retry`, `ref={retryRef}` | `aria-disabled` |
| Retrying | as Failed | same Banner; Try again `isLoading` (label kept, focus kept) | `aria-disabled` |
| Ready, lines | AC-1 / AC-2 lines as `li`s | — | enabled |
| Ready, none | no weeks line, no stays line | — | enabled |
| Action pending | as Ready | — | `isLoading` (delivered) |
| Action failed, still offered (`unexpected`) | as Ready | delivered `hasError` Banner (`error`) | enabled |
| Action refused (409) or failed, no longer offered | dialog closed (delivered, AC-6) | delivered toast | — |

The read-failure and action-failure Banners never show together: the action needs `ready`.
Static bullets stay visible in every state (C4). List order — Archive: `readOnly`, `blocksWork`,
weeks line, `nothingDeleted`. Completion: `progressLocked`, `blocksWork`, stays line, weeks line,
`nothingDeleted`.

### Design

Mockup `docs/design/mockups/epic-03-goals/09-goal-details.html` states `complete` (10) and
`archive` (14) for the bullets; the stays line is its own bullet (README → EPIC-03 → Dialogs over
state 10's merged bullet, C1); loading and failure per README → EPIC-02 → Archive dialog (no
mockup draws them, C4). Ranges with the year (C3), not the mockup's "Nov 23 – 29". Reused:
`ConfirmDialog`, `.consequence-list`, `Banner` (`action` slot), `Button`; confirm stays
`default` (README → Actions, Archive). No new token or class.

### Strings

New keys (`en` / `uk`, BR-032); `goals.details.archiveDialog.weeklyFocus` and
`goals.details.completeDialog.weeklyFocus` are removed from both files (C2).

| Key | `en` | `uk` |
| --- | --- | --- |
| `goals.details.archiveDialog.weeks.one` | It is in your plan for {weeks}. It stays there, marked Archived, and this plan will need a review. | Вона є у вашому плані на {weeks}; вона залишиться там із позначкою «Архівна», а цей план потребуватиме перегляду. |
| `…archiveDialog.weeks.other` (`uk` `few`, `many`, `other`) | It is in your plans for {weeks}. It stays there, marked Archived, and these plans will need a review. | Вона є у ваших планах на {weeks}; вона залишиться там із позначкою «Архівна», а ці плани потребуватимуть перегляду. |
| `goals.details.completeDialog.staysInCurrentWeek` | It stays in the plan of this week as completed. | Вона залишиться в плані цього тижня як виконана. |
| `…completeDialog.weeks.one` | It is in your plan for {weeks}, which will need a review. | Вона є у вашому плані на {weeks}, який потребуватиме перегляду. |
| `…completeDialog.weeks.other` (`uk` `few`, `many`, `other`) | It is in your plans for {weeks}, which will need a review. | Вона є у ваших планах на {weeks}, які потребуватимуть перегляду. |
| `goals.details.impact.loading` | Checking your weekly plans… | Перевіряємо ваші тижневі плани… |
| `goals.details.impact.error` | Couldn't check your weekly plans. | Не вдалося перевірити ваші тижневі плани. |

Try again reuses `common.loadMore.retry` ("Try again" / "Спробувати ще раз"), the `common` label of
C4. A weeks line is `formatMessage(formatPlural(locale, message, weeks.length), { weeks: list })`:
`formatPlural` keeps `{weeks}` because `formatMessage` (`features/i18n/utils/format-message.ts`)
leaves an unknown placeholder as written. These plural objects have no `{count}`, so the
`messages.spec.ts` check "each non-empty with {count}" is narrowed to: a plural object's texts
either all hold `{count}` or none does (ADR-020 requires only that `formatPlural` fills it).

`formatList` (Node 24 ICU, checked): `en` "A" / "A and B" / "A, B, and C" / "A, B, C, D, and E";
`uk` "A" / "A і B" / "A, B і C" / "A, B, C, D і E". The `uk` Archive texts
use "; вона" because a `uk` range ends in "р." / "рр.". Rendered (Node 24 ICU), weeks from
2026-11-23 on, the 5th 2026-12-28…2027-01-03:

- `en` 2: "It is in your plans for Nov 23 – 29, 2026 and Nov 30 – Dec 6, 2026. It stays there,
  marked Archived, and these plans will need a review."
- `en` 1, cross-year: "It is in your plan for Dec 28, 2026 – Jan 3, 2027. It stays there, marked
  Archived, and this plan will need a review."
- `uk` 1: "Вона є у вашому плані на 23–29 лист. 2026 р.; вона залишиться там із позначкою
  «Архівна», а цей план потребуватиме перегляду."
- `uk` 2 (`few`): "Вона є у ваших планах на 23–29 лист. 2026 р. і 30 лист. – 6 груд. 2026 р.; вона
  залишиться там із позначкою «Архівна», а ці плани потребуватимуть перегляду."
- `uk` 5 (`many`): "… 7–13 груд. 2026 р., 14–20 груд. 2026 р. і 28 груд. 2026 – 3 січ. 2027 рр.;
  вона залишиться …" (`many` text).

### BFF and data

| Call | Adapter → NestJS | Expected codes (`apiFailure`) | Client outcome |
| --- | --- | --- | --- |
| `GET /api/focus/impact/goal-archive/[goalId]` | `getGoalArchiveImpact` → `GET /api/v1/focus/impact/goal-archive/{goalId}` (`getGoalArchiveImpact`) | `401 session_invalid`, `401 session_expired`, `403 forbidden`, `404 goal_not_found` | `200` valid → `impact` |
| `GET /api/focus/impact/goal-completion/[goalId]` | `getGoalCompletionImpact` → `…/goal-completion/{goalId}` (`getGoalCompletionImpact`) | same | `200` valid → `impact` |

Adapters as `lib/api/get-expected-attention.ts`: `getLiveAccessToken`, Bearer, `cache: 'no-store'`,
`AbortSignal.timeout(API_TIMEOUT_MS)`, never throw, retry or log; an unreadable `200` →
`unexpectedFailure`; only `weeks` (and `staysInCurrentWeek`) returned. Client: `401` with
`session_*` → `useSessionClearRedirect` (`session_ended`); every other failure, `400`/`403`/`404`/
`5xx`/network/unreadable → `failed` (R3). No toast for the read. Session: none changed by the BFF.

### Accessibility

Focus opens on Cancel (`ConfirmDialog` `focusFirstControl`; the opening is always Loading) and the
read does not move it. DOM order: the Banner's Try again (failed only), then Cancel, then confirm. Confirm and Try again keep focus while
`aria-disabled`. Loading is a polite `role="status"`, failure `role="alert"` with text, never
colour alone; the stays line has no warning tone. Focus trap and return as delivered (pattern 03).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: 1, 2, 5 weeks; `[]`; `en`, `uk` | component | the Archive list items equal the rendered lines of Strings (`uk` 1 / 2 / 5 → `one` / `few` / `many`); `[]` → three bullets, no text of a removed or weeks key |
| AC-2: stays × weeks (4 combinations), `en`, `uk` | component | the Completion items and order per AC-2; stays line has no `TriangleAlert` and no warning class |
| `goalImpactLines` | unit | lines per kind and order, ranges via `formatCalendarRange`, a range crossing a year |
| `formatList` | unit | the `en` / `uk` strings of Strings for 1, 2, 3, 5 items |
| plural narrowing | unit | `messages.spec.ts`: the new weeks objects pass; an object mixing `{count}` and none fails; categories per locale unchanged |
| AC-3 loading | component | opens with focus on Cancel and the loading `role="status"` text; confirm `aria-disabled`; click and Enter call no `onConfirm` |
| AC-3 reopen | component (hook) | close after an answer, reopen with the next read pending: loading shown, the earlier lines not |
| AC-4 failed: `500`, `403`, `404`, unreadable `200`, network error, offline (`goOffline`) | component (hook) | the alert Banner with `impact.error` and Try again; confirm `aria-disabled` |
| AC-4 retry | component | Try again focused → `isLoading`, Banner kept, focus kept; success → Banner gone, focus on Cancel; repeated failure → Banner kept, focus on Try again; one fetch per click while retrying |
| AC-4 session | unit (request) | `401 { code: 'session_expired' }` → `session_ended` and the clear redirect called; `401` other code → `failed` |
| AC-4 session, hook | component (hook) | `session_ended` → `state` stays `loading`; confirm `aria-disabled` |
| AC-4 failed confirm | component | while failed, a click and Enter on the confirm call no `onConfirm` |
| AC-5: Cancel, Escape, outside click × loading, failed | component | each closes the dialog, no POST, focus back on the opening button |
| AC-6 | component (`goal-state-actions`) | after the read: one POST to the archive / complete route, no second GET; success → no toast; `500` / network error with the action still offered → `hasDialogError` Banner, dialog open, no toast |
| AC-6 refusals and no-longer-offered failures | unit (existing) | unchanged `use-goal-state.spec.tsx`: "then closes the dialog, focuses the title and only afterwards shows the warning toast (AC-6)", the `Complete 409` `it.each` "%s: no alert and no toast while the dialog is open; after the re-read the dialog closes, the title is focused and only then the warning toast shows", "closes the dialog, focuses the title and shows a destructive toast when the re-read shows Archived (AC-2)", "closes the dialog, focuses the title and shows the destructive toast when the re-read no longer offers Complete (AC-6)" |
| `getGoalImpact` | unit | paths per kind with the id encoded; shape checks; archive → `staysInCurrentWeek: false`; never rejects |
| adapters | unit | URL, Bearer, `no-store`, timeout; `200` mapped; each expected code; unreadable `200` → `unexpected`; token failure passed on |
| route handlers | unit | `200` body and `no-store`; failures through `bffErrorResponse`, no session ended, no cookie written; a throw → `500 unexpected` |
| messages | unit | new keys in both files with the texts above, `weeklyFocus` keys gone; parity passes |
| keyboard: Try again, aria-disabled confirm | manual, deferred | keyboard pass: Tab reaches Try again, ring visible, Enter retries, focus to Cancel after success |

## Open points

- R3 said "as the transitions do"; a BFF GET read leaves through `useSessionClearRedirect`
  (pattern 07, D-03-41) as `use-goal-list.ts`, and is not the background-hint exception: it gates
  the confirm.
- Pattern 10's sentence "each with `{count}`" changes with the narrowed check at
  HUMAN_ACCEPTANCE; `formatList` joins the ADR-020 functions listed there.
- `en-US` gives the serial comma ("A, B, and C"); the clarification example "A, B and C" was
  illustrative; no hand-built join.
- Existing specs that render the dialogs or open them (`archive-goal-dialog.spec.tsx`,
  `complete-goal-dialog.spec.tsx`, `goal-state-actions.spec.tsx`, e.g. its fetch-count "sends one
  request for a second confirm click while pending") now need a query client and the impact GET
  answered, and a `LeaveGuardProvider` (`useSessionClearRedirect` → `useLeaveGuard` throws without
  one); PLANNING lists them.
- Module map web `goals` row gains the impact reads at HUMAN_ACCEPTANCE (context Drift).

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Tests → AC-5 row covers Cancel, Escape and an outside click while loading and while failed: closes, no POST, focus on the opening button. |
| F2 | AC-6 states the delivered `useGoalState` outcomes (`use-goal-state.ts` re-read effect): Banner only for `unexpected` while still offered; 409 and no-longer-offered failures close with their toast. UI states split the action-failure row. Tests → AC-6 pinned to success and `500`/network still offered; the refusals rest on the named existing `use-goal-state.spec.tsx` tests. |
| F3 | No change: the narrowing stays (Strings, Open points) for the owner at HUMAN_SPEC_APPROVAL. |
| F4 | Tests rows added: `session_ended` keeps `loading`; a click or Enter on the confirm while failed calls no `onConfirm`. |
| F5 | `networkMode: 'always'` cites FR-019 / FR-020, D-06-26 by analogy. |
