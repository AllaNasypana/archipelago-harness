---
artifact_type: implementation_plan
story: US-08-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T22:16:08Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
---

# US-08-09-web — Implementation plan

## Approach

The delivered week page is extended: the review read gains three fields, Your Reflection learns to show a finalized week as text, and a `FinalizeWeek` row with a `ConfirmDialog` sits beside it. The call goes through a new BFF `POST`; one hook, modelled on `useGoalState`, runs call → page refresh → answers read → outcome. `useYourReflection` gives that hook one small interface, so the save state and the answers stay where they are. No new shared component, token, dependency or route.

States, strings and contracts are those of `spec.md` (Design — web); this plan does not repeat them.

## Changes

`FR` = `apps/web/src/features/reflections`, `RV` = `FR/components/reflection-view`, `src` = `apps/web/src`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/lib/api/get-week-review.ts` (modify) | `WeekReview` also has `timeZone`, `finalizedAt` (both already parsed by `toWeek`) and `reviewVersion: string`; no string `reviewVersion` → `null` → `unexpected` | 1, 3, 4 |
| 2 | `FR/types.ts` (modify) | `FinalizeReview` = `Pick<PastWeek, 'weekStart' \| 'weekEnd' \| 'status'> & { reviewVersion: string }`; `FinalizeWeekBody` (from #3); `FinalizeWeekOutcome` = `{ kind: 'finalized' \| 'session_ended' \| 'failed' }`; `FinalizeRowState` = `'none' \| 'loading' \| 'saving' \| 'failed' \| 'conflict' \| 'ready'`; `FinalizableAnswers` (D1); `UseFinalizeWeek`; `UseYourReflection` gains `isText`, `finalization: FinalizableAnswers` | 1–7 |
| 3 | `FR/schemas/finalize-week-body-schema.ts` (create) | `finalizeWeekBodySchema`, the body of spec → BFF and data; unknown keys dropped | 3 |
| 4 | `FR/utils/parse-finalize-week-body.ts` (create); `FR/server.ts` (modify) | `parseFinalizeWeekBody(json: unknown)`, same result shape as `parseSaveAnswersBody`; exported through `server.ts` | 3 |
| 5 | `FR/utils/finalize-state.ts` (create) | `finalizeRowStateOf({ reviewStatus, isConfirmed, answersVersion, saveState }): FinalizeRowState`, the row table in its order | 1 |
| 6 | `FR/requests/post-finalize-week.ts` (create) | `postFinalizeWeek(week, body, redirectIfEnded): Promise<FinalizeWeekOutcome>`; `204` → finalized, `401` taken by the redirect → session_ended, all else and a network error → failed | 3, 5 |
| 7 | `FR/hooks/use-week-answers.ts` (modify) | Also gives `isUnread` and `markUnread()`. Cleared by a later read (D2) | 6 |
| 8 | `FR/hooks/use-your-reflection.ts` (modify) | Takes `review`'s status; reads for a finalized week too; holds and confirms (D1); `isShown` = a status is known; `isText` = finalized and autosave `untouched` or `saved`; unread answers of a finalized week are `null`, with `loadError` set whatever the old outcome says | 3, 4, 6, 7 |
| 9 | `FR/hooks/use-finalize-week.ts` (create) | `useFinalizeWeek({ week, review, finalization }): UseFinalizeWeek` — row state, dialog state, `open`, `cancel`, `confirm`, `onCloseFocus`, `buttonRef`, `cancelRef` (D3) | 1–3, 5, 6 |
| 10 | `RV/final-answer.tsx` (create) | `h3` question and the answer as text, or `answers.noAnswer` when `trim()` is empty; classes of spec → Design | 4 |
| 11 | `RV/finalize-dialog.tsx` (create) | `ConfirmDialog` with the week (`formatCalendarRange`), heading and `.consequence-list`; `role="status"` inside the dialog, always mounted, `sr-only`; destructive `Banner` in error; Cancel first (`keepFocus`, ignores a press while busy), confirm `isLoading`, not rendered in error | 2, 3, 5 |
| 12 | `RV/finalize-week.tsx` (create) | One `useFinalizeWeek` call; the row unless `'none'` (`section` named by `label`, `ref={focusTitleWhenGone}`, hint line with `id`, `Button keepFocus` with `aria-describedby`); the dialog, always mounted | 1, 2 |
| 13 | `RV/answer-field.tsx` (modify) | `ref={focusTitleWhenGone}` on its root: the section now stays when fields become text | 4 |
| 14 | `RV/reflection-answers.tsx` (modify) | Takes `review`; no early `return null`: optional section and `FinalizeWeek` at fixed positions in a fragment; text mode (no `SaveStatus`, description or fields; `FinalAnswer` per field); locked banner with `answers.finalizedTitle` | 1, 4, 7 |
| 15 | `RV/your-reflection.tsx` (modify) | Prop `status` → `review: FinalizeReview \| null`, passed on | 1 |
| 16 | `RV/finalized-banner.tsx` (create) | Server component `FinalizedBanner({ locale, finalizedAt, timeZone })`: `Banner` info with `focus.page.finalizedBanner.title` and `finalizedDescription` with `formatDateTime` | 4 |
| 17 | `RV/week-review-gate.tsx` (modify) | Draws #16 between header and `WeekContent` when `finalizedAt` is not `null`; builds the `review` prop from the four fields only | 4 |
| 18 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | Keys of spec → Strings under `reflections.week`; `answers.finalizedDescription` gets its new text | 1–5, 7 |
| 19 | `src/lib/api/finalize-week.ts` (create) | `server-only`; `finalizeWeek(week, body: FinalizeWeekBody): Promise<Result<null>>`, contract of spec → BFF and data; shaped like `save-week-answers.ts` | 3, 5 |
| 20 | `src/app/api/reflections/weeks/[week]/finalize/route.ts` (create) | `POST` with `withSameOrigin`: parse (#4) → `400` without an api call; #19; `204` or `sessionFailureResponse`; a throw → `unexpectedFailure` | 3, 5 |

### Design points the implementor must keep

**D1 — `FinalizableAnswers`** (given by #8, used by #9): `isConfirmed`, `answersVersion: number | null` (`null` = none held), `saveState: AutosaveStatus`, `hold()`, `confirm()`, `release()`, `readAgain(): Promise<ReadAnswersOutcome | undefined>`.

- While held, the displayed week status stays as before the hold and `useAnswersAutosave` gets `outcome: undefined`, so neither a new `review` nor a new read changes the section under the dialog; the latest outcome is received on `release()`.
- `confirm()` = the server has finalized: the week counts as finalized from then on and the answers are unread (#7) until a read succeeds. A held section is not affected.

**D2 — unread answers.** A flag cleared by the query function, only for a read started after `markUnread()`. Not by comparing `outcome` objects (structural sharing keeps the reference of equal data) and not by `dataUpdatedAt` (it ties under a fake clock).

**D3 — `useFinalizeWeek`.**

- One state: closed, or `open` / `finalizing` / `error` with the confirmation and the two dates taken at the press. A ref lock set synchronously stops a second call until `error` or closed.
- Closed by the page: only from `open`, when `review` is `null` or finalized. `error` survives a `null` review.
- `confirm`: `hold()`, `useMutation` → `postFinalizeWeek` with `useSessionEndedRedirect`. `onSettled` of the mutation options (so it runs after the page is left) invalidates `PAST_WEEKS_QUERY_KEY` and `CONTRIBUTIONS_QUERY_KEY`, not on `session_ended`; never the `['reflections']` prefix, which would read the answers twice. No `reportDashboardSave()`.
- After the answer: session_ended → stay busy. Finalized → `confirm()`. Offline (`navigator.onLine`) → `release()`, then closed (finalized) or `error` (failed). Else `startRefresh(() => router.refresh())` (`useRefreshTransition`).
- On the edge where that refresh ends (effect, as in `useGoalState`): take the `review` of that commit (never the one in `confirm`'s closure); if the call failed and it is finalized, `confirm()`; then await `readAgain()` (a session_ended read → stay busy). Finalized call or finalized review → closed, else `error`. Then `release()`.
- `error`: an effect focuses Cancel, since the confirm button is gone.
- `onCloseFocus`: prevent the default; focus `buttonRef` if the row is there, else `focusPageTitle()`. This covers every row of spec → After the confirm without a "close to title" flag.
- Page left: `useOpening` remounts the subtree, so no visit counter. A ref set in a layout-effect cleanup and reset in its setup; after each `await` a left hook starts no refresh and moves no focus.

## Impact

- One confirmation makes one `POST`, one page re-read and one answers read, all for one week; nothing grows with user data. No web lock or transaction: the api refuses a stale confirmation, and a repeat on a finalized week succeeds (ADR-016 §4).
- Setup only (TEST_FIRST): `src/test/fixtures/week-review.ts` and the api body of `get-week-review.spec.ts` gain the three fields; `src/test/your-reflection-harness.tsx` and `your-reflection.spec.tsx` (its own `status="pending"`) pass `review` instead of `status`; `src/test/answers-bff.ts` gains `POST` with `reply` and `hold` (today a `POST` would fail for the wrong reason and a failure case would pass falsely).
- `WeekStatusBadge`, the subtitles, the overview and the autosave store (`answers-autosave.ts`) do not change.
- Kept as delivered (spec-review F4, for the human): text of a failed save stays editable with Retry when the review turns finalized.
- A finalized week now reads its answers; the existing finalized cases of `week-review-gate.spec.tsx` meet the answers fake that is already stubbed there.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No memo; state adjusted in render only for "closed by the page" and the last status (#8, #9) |
| 3 | Dialogs | A confirmation is local state with `ConfirmDialog`: Cancel focused, not dismissible while busy (#9, #11) |
| 6 | Suspense | No new boundary; the gate still reads the review once; the answers keep their skeletons (#14, #17) |
| 7 | BFF errors | One mapper in `lib/api`, `sessionFailureResponse`, failures as values, no log (#19, #20, #6). The failure is a banner in the dialog, no toast |
| 8 | File roles | schema, util, request, hook, parts flat in `reflection-view`, parser through `server.ts` (#2–#17) |
| 9 | Styles | `.card`, `.hint-line`, `.line-icon`, `.consequence-list`, `.field-group`, `.readonly-field`, `Banner`; no new class (#10–#12) |
| 9a | Interactive | `Button` with `keepFocus` / `isLoading`; title focus through `focusPageTitle` / `focusTitleWhenGone` (#9, #11–#13) |
| 10 | Localization | Both files together; dates through `features/i18n` (#11, #16, #18) |
| 11 | BFF session | `POST` under `withSameOrigin`, body rebuilt from parsed fields (#20) |
| 12 | Tests | Existing harness and BFF fake, `src/test/offline.ts`, `signUp` + `pastWeekData` in browser checks |
| 13 | Navigation | `router.refresh()` in `useRefreshTransition`, skipped offline (#9) |

## Decisions

No new library or project-wide convention, no ADR needed.

- `POST` route: `params` is a promise (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`).
- Re-read of the review: `router.refresh()` re-renders Server Components and keeps client state (`01-app/03-api-reference/04-functions/use-router.md`), so the dialog stays open over it.
- The answers are read after the refresh, not beside it: one edge to judge on, at the cost of one short request more in time.

## AC → test matrix

Component files are in `RV/`. "re-read" = one refresh and one new `GET` of the answers. The cases are those of spec → Tests; each row of that table is below.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit | `FR/utils/finalize-state.spec.ts` | every row of the row table and its order: review `null` / finalized, confirmed, `locked`, no answers, `waiting`, `saving`, `failed`, `conflict`, `untouched`, `saved` |
| AC-1 | component | `finalize-week.spec.tsx` | row states in `en`, `uk` with line, `aria-disabled`, description; press while disabled opens nothing; ready without plan, time or answers with `answersVersion` 0; no row (unread, finalized, `locked`) and focused button → title |
| AC-1 | browser, existing | `apps/web/e2e/reflection-week.browser-spec.ts` | the current week shows the overview, `replaces ${name} with the overview, and Back leaves (AC-5)` |
| AC-2 | component | `finalize-week.spec.tsx` | texts in `en`, `uk`; Cancel focused; Tab and Shift+Tab wrap; page behind hidden; Cancel, Esc, click outside send nothing, focus → Finalize Week |
| AC-2 | component | `finalize-week.spec.tsx` | idle dialog closed by a finalized and by an unread review, focus on title, stays closed when pending returns |
| AC-3 | component | `finalize-week.spec.tsx` | body = versions of the opening despite newer answers and review; two presses one request; busy until call and re-read end (status, Cancel disabled, Esc, outside, section unchanged); end: dialog gone, answers as text, title focused, no toast, both query keys invalidated; finalized before → the re-read answers |
| AC-3, AC-5 | component | `finalize-week.spec.tsx` | session ended in the call and in the re-read: one redirect, no alert; page left while finalizing: no refresh, no focus move, queries invalidated, dialog closed on return |
| AC-5 | component | `finalize-week.spec.tsx` | `409`, `500`, network error: busy till re-read ends, one alert, no toast, only Cancel focused → Finalize Week, one `POST` until a second confirmation with the versions read, both query keys invalidated (F6); found finalized: no alert, closed, title; review not read: alert stays, Cancel → title; only answers not read: alert, held answers stay; offline: alert at once, no refresh, no `GET`, one `POST` |
| AC-3 | unit | `FR/requests/post-finalize-week.spec.ts` | each row of the browser table: `204`, `401 session_*`, `400`, `403`, `409`, `500`, network error |
| AC-3 | route handler | `src/app/api/reflections/weeks/[week]/finalize/route.spec.ts` | foreign `Origin` `403`; no body and each malformed field (`answersVersion` -1, 1.5, 2147483648) `400` without api call; bounds 0 and 2147483647 accepted; extra fields dropped; `204` empty; `409` passed on; `401` ends the session |
| AC-3 | unit | `src/lib/api/finalize-week.spec.ts` | path, bearer, body, `no-store`; each expected failure; other status or body, network error → `unexpected` |
| AC-3, AC-4 | unit | `src/lib/api/get-week-review.spec.ts` | the three new fields; missing `reviewVersion` → `unexpected` |
| AC-3, AC-4 | unit, `update` | `src/lib/api/get-week-review.spec.ts` | the `toStrictEqual` cases expect `timeZone`, `finalizedAt`, `reviewVersion` too |
| AC-4 | component | `finalized-week.spec.tsx` (through `WeekReviewGate`) | banner time in the week's timezone, `en`, `uk`, none when pending; badge, cards, comparison, Weekly Attention, Goal Progress have the values; line breaks kept, empty / spaces / line breaks → "No answer."; no textbox, save status, Finalize Week, Reopen; skeletons → text; load error → Try again → text; failed background re-read keeps text; turned finalized: fields → text, focused field → title |
| AC-4 | component, `update` | `week-review-gate.spec.tsx` | "is not on a finalized week, and leaves a week re-read as finalized": the section shows the answers as text with no textbox, one `GET`; re-read as finalized → text, focus → title |
| AC-6 | component | `finalized-week.spec.tsx` | `204` + failed review: closed, page load error, no finalization alert, no field, title; offline after `204`: closed, no refresh, no `GET`, no row, answers' load error, then next review and answers → the AC-4 page; answers not read after `204` and after a failed call found finalized: load error, no held text, Try again → stored text |
| AC-7 | component | `your-reflection-saving.spec.tsx` | `en`, `uk`: read-only fields, new title and text; "This week is finalized" not repeated by the section (once on the page: `finalized-week.spec.tsx`); hidden and shown: stored answers as text; failed save + finalized review keeps field and Retry, stored → text, refused → locked |
| AC-7 | component, `update` | `your-reflection-saving.spec.tsx` | "makes the fields read-only under a banner…": title is `answers.finalizedTitle`; "keeps unsaved text when the review says finalized, until it is saved": after Retry the section shows the answer as text, not no section |
| AC-7 | component, `update` | `your-reflection-conflict.spec.tsx` | the two cases that find `focus.page.finalizedBanner.title` (`const finalized`) expect `answers.finalizedTitle` |
| AC-7 | browser, `update` | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | the locked-week step expects `answers.finalizedTitle` |
| AC-2, AC-3, AC-5 | browser | `apps/web/e2e/reflection-finalize.browser-spec.ts` | NFR-005 keyboard path of spec → Accessibility, success and failed call, three projects |
| AC-3, AC-4 | browser | `apps/web/e2e/reflection-finalize.browser-spec.ts` | older week pending, answer saved, finalized: page, answer as text, also after reload; overview shows Finalized |
| AC-1–AC-5, AC-7 | browser | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | NFR-006 at 320 px, `en`, `uk`: each row state; dialog open, busy, error; finalized with an unbroken 2,000-character answer and without plan and answers; banner of AC-7 |

Browser checks finalize through the page or the BFF, never by SQL (D-08-18). No manual check is deferred; real Safari is US-08-01-ops.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`, `pnpm build`, `pnpm format:check`.
- `caffeinate -d -u pnpm --filter @archipelago/web test:browser` with `pnpm db:up` and `pnpm dev`.
- `node scripts/pattern-check.mjs --gate`.
