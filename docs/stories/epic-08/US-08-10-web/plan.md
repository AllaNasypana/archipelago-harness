---
artifact_type: implementation_plan
story: US-08-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T09:41:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-10-web — Plan

## Approach

`useFinalizeWeek` keeps the delivered dialog and call and also holds one **attempt**; the banner, the row state and
what Your Reflection shows are computed from it during render by a pure function and two flags. To make that
possible without copying state upwards by an effect, `useYourReflection` calls `useFinalizeWeek` (it already owns
the answers it feeds), and `FinalizeWeek` receives the result as a prop. The banner is a portal into an empty slot
that `WeekReviewGate` renders above the review. No BFF, API, route or dependency change.

Paths under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `FR/types.ts` (modify) | `FinalizeWeekOutcome` + `'refused'`; `FinalizeRowState` + `'retrying' \| 'unchecked' \| 'retry'`; `FinalizeDialogState.step` loses `'error'`; new `FinalizeAttempt = { confirmation: FinalizeWeekBody; isRetry: boolean; isPending: boolean; answer: 'refused' \| 'failed' \| null; isOffline: boolean; isEdited: boolean; judged: { answersVersion: number \| null } \| null }` (`null` version = answers not read); `FinalizeBannerKind = 'changed' \| 'changedOffline' \| 'unchecked' \| 'failed'`; `FinalizeOutcome = { kind: 'none' \| 'loadError' \| 'unchecked' \| 'conflict' \| 'ended' \| 'error'; banner: FinalizeBannerKind \| null }`; `UseFinalizeWeek` as #6; `FinalizableAnswers` + `markUnread()`, `isUnread` | AC-1 … AC-7 |
| 2 | `FR/constants.ts` (modify) | `FINALIZE_OUTCOME_SLOT_ID` | AC-1, AC-2, AC-5 |
| 3 | `FR/requests/post-finalize-week.ts` (modify) | `bffErrorCode(answer) === 'week_review_changed'` → `refused`; the code decides, not the status | AC-1, AC-2 |
| 4 | `FR/utils/finalize-outcome.ts` (create) | `finalizeOutcomeOf({ attempt: FinalizeAttempt \| null, review: FinalizeReview \| null, answersVersion: number \| null, saveState: AutosaveStatus }): FinalizeOutcome`: spec → UI states, Outcome table. `none` also while `isPending`. A change = `review.reviewVersion`, `answersVersion` or `judged.answersVersion` (when not `null`) differs from the confirmation (the read's own version stops an error banner flashing before the autosave takes it) | AC-1, AC-2, AC-5, AC-6 |
| 5 | `FR/utils/finalize-state.ts` (modify) | `finalizeRowStateOf` also takes `isRetrying: boolean`, `outcome: FinalizeOutcome['kind']`; order of the spec's Row table, `retrying` before `isConfirmed` | AC-2, AC-3, AC-5, AC-6 |
| 6 | `FR/hooks/use-finalize-week.ts` (modify) | See **Hook** below. Returns the delivered fields without `cancelRef`, plus `retry(): void`, `banner: FinalizeBannerKind \| null`, `slot: HTMLElement \| null`, `isRetrying`, `isAwaiting`, `hidesUnread: boolean`, `noteEdit(): void` | AC-1 … AC-7 |
| 7 | `FR/hooks/use-your-reflection.ts` (modify) | Takes `{ week, review: FinalizeReview \| null }`, calls #6 after the read and the autosave, returns it as `finalize`. `change` calls `noteEdit()` first. `isReadOnly = finalize.isRetrying`. Unread answers are hidden when `read.isUnread`, autosave `untouched`/`saved`, not held, and (week finalized **or** `hidesUnread`). While `isAwaiting` on a finalized week with that autosave state: `answers` and `loadError` both `null` (skeletons) | AC-3, AC-4, AC-7 |
| 8 | `FR/components/reflection-view/finalize-outcome-banner.tsx` (create) | `FinalizeOutcomeBanner({ banner }: { banner: FinalizeBannerKind })`: `Banner`, tone and texts per spec → Design, Strings | AC-1, AC-2, AC-5 |
| 9 | `FR/components/reflection-view/finalize-week.tsx` (modify) | `FinalizeWeek({ finalize }: { finalize: UseFinalizeWeek })`. Row: line key (`retry`/`retrying` → `ready`), label `retry` with `RotateCw` or `action` with `Lock`, `isLoading` while retrying, click → `retry` or `open`. Always-mounted `sr-only` `role="status"` with `dialog.finalizing` while retrying. `createPortal` of #8, `key={banner}`, into `slot` | AC-1 … AC-3, AC-5 |
| 10 | `FR/components/reflection-view/finalize-dialog.tsx` (modify) | Remove the error step, its `Banner` and `cancelRef` | AC-1, AC-2 |
| 11 | `FR/components/reflection-view/reflection-answers.tsx` (modify) | Passes `review` to #7 and `finalize` to #9; fields `isReadOnly` also while a retry runs | AC-3, AC-7 |
| 12 | `FR/components/reflection-view/week-review-gate.tsx` (modify) | `<div id={FINALIZE_OUTCOME_SLOT_ID} className="empty:hidden" />` right after `PageHeader`, outside every condition; `.page-column` adds no gap for it | AC-1, AC-2, AC-5 |
| 13 | `features/i18n/messages/en.json`, `uk.json` (modify) | spec → Strings: add `finalize.retry`, `unchecked`, `outcome.*`; remove `dialog.errorTitle`, `dialog.errorText` | AC-1, AC-2, AC-5 |

### Hook (#6)

One attempt in state, dropped with the `useOpening` key. Delivered `isLocked`, `isLeft`, refresh edge stay.

| Step | Rule |
| --- | --- |
| send (`confirm`, `retry`) | `retry` returns unless the row state is `retry` (the button is only `aria-disabled`). It sends `attempt.confirmation`, never versions read since. New attempt `isPending`; `hold()`; clear the waiting ref. `confirm` looks the slot up and keeps it in state: from the row button's section, `parentElement.querySelector('#…')` (not `document`: an Activity-hidden page may hold another) |
| answer | session ended or page left: stop. Online: delivered refresh, then judge at its edge. Offline: settle without judgement (a `204`: delivered `end`). Call not `finalized` and `review === null` at the edge: settle unjudged at once, waiting baseline `null`, no `GET` |
| judge | finalized (call or review) → `confirm()`, else `markUnread()`; then `readAgain()`. Marking first keeps an older `online` read from counting |
| settle | `release()`, unlock; finalized → attempt `null`; else `isPending: false`, `judged` or not, `answer`, `isOffline`. Not judged when offline or the review is not read (a `204` keeps the delivered path, judge included) |
| waiting | a ref keeps the review seen when the unjudged attempt settled (from a latest-review ref: the async closure's is stale; `null` if not read). An effect judges when `review` is non-null and another object, whoever read it, and clears the ref as it starts, so a later review starts no second judgement |
| latches (set during render, as the delivered dialog close) | outcome `conflict` with `answer: 'failed'` → `'refused'`; `isOffline` with `review === null` → `false` |
| derived | `isRetrying = isRetry && isPending`; `isAwaiting` = settled, not judged, review finalized; `hidesUnread` = `answer === 'refused' && judged !== null`; `FinalizableAnswers.isUnread` = `read.isUnread` with autosave `untouched`/`saved`; the row gets `answersVersion: null` when `hidesUnread && isUnread` (so unsaved text keeps the save's row state, as the section keeps the field); `noteEdit` sets `isEdited` on a settled attempt |
| focus, dialog | only a settle that closes a *finalizing* dialog marks a ref "closed by outcome" and a state `isClosing`; `onCloseFocus` consumes both: marked → title, else (cancel, also under a conflict banner) button, else title. `banner` is `null` while `isClosing`, so the alert is inserted after Radix unhides the page |
| focus, retry | a retry's own settle calls `focusPageTitle()`; the banner shows at once. The later judgement of a waiting attempt (from dialog or retry) moves no focus and marks neither |

Refs stay out of render: `FinalizeWeek` destructures `finalize` (check the hooks lint on the new prop).

## Impact

- `useFinalizeWeek` moves from the component to `useYourReflection`; both have one caller. BFF route and `lib/api` unchanged.
- Must not change: cancel returns to Finalize Week; rows *finalized*, session ended, page left, closed by the page; one `POST` per press; both queries invalidated when any call settles.
- Requests: one `POST` per press, one refresh and one answers `GET` per judgement; nothing grows with user data. A late commit or a second Retry succeeds without effect (ADR-016 §4).
- Setup only: `FR/utils/finalize-state.spec.ts` gets the two new inputs; `test/finalize-week-harness.tsx` may gain helpers (Retry button, page alert).
- `finalized-week.spec.tsx` asserts the absence of the text "The week could not be finalized", now the banner title: still right.
- Open for the human, built as the spec says: F3 (offline text stays while a failed save holds the re-read), F6 (saved text is replaced by "not read"). F7 is in the matrix. The earlier F5 is not described in the current review: nothing added for it.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no manual memo; derived values in render, no effect copying state up (#6, #7) |
| 3 | Dialogs | confirmation stays local `ConfirmDialog`; Retry opens none (#9, #10) |
| 6 | Suspense | gate unchanged but for the slot; reads stay where they are (#12) |
| 7 | BFF errors | outcome by `code`, no mutation retry (#3, #6) |
| 8 | File roles | pure rule in `utils/`, state in the hook, UI only renders, one hook per component, types in `types.ts` (#1, #4, #6-#11) |
| 9, 9a | Styles, interactive | `Banner`, `Button isLoading keepFocus`; `empty:hidden` used in the gate only; no new class set (#8, #9, #12) |
| 10 | Localization | every string in `en` and `uk`, parity test (#13) |
| 12 | Tests | `test/offline.ts`, existing harness; browser checks by role and message keys |
| 13 | Navigation | `router.refresh()` only online, in `useRefreshTransition`; no DOM lookup in render (#6) |

## Decisions

- `router.refresh()` keeps client state, so the attempt survives the re-read: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`. No new Next.js API.
- React `createPortal` (first use): the banner's place is above the review, its state must stay under the answers' opening key, and lifting the key would reset the review's view, filter and version.

## AC → test matrix

Component files are flat in `RV/`; "one `POST`" and other assertions as in the spec's Tests table.

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1, AC-2, AC-5, AC-6 | unit | `FR/utils/finalize-outcome.spec.ts` (new) | every Outcome row and precedence; changed review; changed answers (held, and from the read); edit then newer version → ended; latched `refused` after edit and matching versions; pending, finalized, `locked` → none |
| AC-2, AC-3, AC-5, AC-6 | unit | `FR/utils/finalize-state.spec.ts` | `retrying` (also confirmed/finalized), `unchecked`, `retry`, each against delivered states |
| AC-1, AC-2 | unit | `update` `FR/requests/post-finalize-week.spec.ts` | "reads %i %s as failed": the `409 week_review_changed` row leaves it and expects `refused`; `409` other code, no body → `failed`; one call each |
| AC-1 | component | `finalize-outcome.spec.tsx` (new) | after the dialog (`en`, `uk`); refused with versions unchanged; cancel keeps banner; new confirmation removes it and sends the new versions; view, filter and plan version kept |
| AC-2 | component | same | `500`, network error (`en`, `uk`) |
| AC-3 | component | same | no dialog, same body, two presses one request; busy, status text, read-only, also after `204`; ends: success, refused, failed again (new alert node); F7: Retry `204` offline and with review not read → no banner, no row, focus title |
| AC-4 | component | same | found finalized after failed and refused, from dialog and Retry: never an alert |
| AC-6 | component | same | edit; edit while offline; change elsewhere (new review; new answers only), focus not moved |
| AC-4 | component | `finalize-recovery.spec.tsx` (new) | waiting attempt meets a finalized week: failed/refused × reconnect/Try again, other answers stored, earlier read ended; skeletons, then stored text; failed read → load error → Try again |
| AC-5 | component | same | offline failed (dialog, Retry); offline refused (`en`, `uk`); connection returns (finalized, error, conflict, load error); review not read → Try again × 3 outcomes and a second failure; offline then not read |
| AC-7 | component | same | refused; unsaved text kept, the row shows the save's line; failed (answers stay; changed review → as refused; then finalized) |
| AC-2, AC-4 | component | same | background re-read fails under `changed` and `failed`, banner returns; finalized elsewhere under a banner; session ended in a retry and its re-read; page left with a banner and during a retry |
| AC-1, AC-2 | component | `update` `finalize-week.spec.tsx` | remove group "A failed finalization (AC-5)" and `expectError` (dialog error no longer exists); their cases move to the two new files |
| AC-2, AC-3 | browser | `update` `e2e/reflection-finalize.browser-spec.ts` | "a failed call": no dialog alert; dialog closes, title focused and in viewport, page banner, Tab to Retry, Enter, title again |
| AC-1 | browser | same | keyboard conflict path (spec → Accessibility); real conflict by a BFF Contribution change under the open dialog, then finalize |
| AC-5 | browser | same | real loss of connection: held call, `setOffline`, abort; banner, no document load; online → Retry finalizes |
| AC-1, AC-2, AC-5, AC-7 | browser | `update` `e2e/no-horizontal-scroll.browser-spec.ts` | end of "Finalize row and dialog…": page banner in place of the dialog error; add conflict, could not check, conflict offline, retry busy, conflict with answers not read (`en`, `uk`) |

Browser locators for the banner must skip the Next.js route announcer, also `role="alert"` (filter by text).

## Checks

- `caffeinate -d -u pnpm --filter @archipelago/web test:browser reflection-finalize no-horizontal-scroll` (needs `pnpm db:up`, `pnpm dev`).
- `node scripts/pattern-check.mjs --gate`.
