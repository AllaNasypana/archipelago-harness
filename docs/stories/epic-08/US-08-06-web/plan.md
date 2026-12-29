---
artifact_type: implementation_plan
story: US-08-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T18:24:42Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
---

# US-08-06-web - Plan

## Approach

The save states live in one plain object per opening (`answers-autosave.ts`), outside React: a save and
its follow-up must go on after the page is hidden or unmounted, and every table row can be unit tested.
A hook gives it `useMutation` as its sender and reads it with `useSyncExternalStore`. An opening is a React
`key`: when the page is left, the whole section starts anew, so no hook resets anything itself. A small
module store lets Log out and the next answers read wait for the saves. The BFF route and the
adapters copy the shape of the weekly plan's.

## Changes

Paths under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/utils/drop-control-characters.ts` (create) | `dropControlCharacters(value: string): string`: removes `\p{Cc}` except tab, LF, CR. The one home of that pattern | 1 |
| 2 | `lib/utils/form-fields.ts` (modify) | `boundedTextField` checks with #1 instead of its own pattern; same behaviour | 1 |
| 3 | `lib/utils/running-saves.ts` (create) | Module store: `trackSave(save: Promise<unknown>): void`, `savesEnded(): Promise<void>` (none left, 5 s, or `pagehide`; never rejects; resolved at once when none runs), `setSigningOut(value: boolean): void`, `isSigningOut(): boolean`. `SAVES_WAIT_MS` | 4, 6 |
| 4 | `FR/constants.ts` (modify) | `ANSWER_FIELDS` (the three keys in order), `ANSWER_MAX = 2000`, `YOUR_REFLECTION_TITLE_ID` | 1 |
| 5 | `FR/schemas/save-answers-body-schema.ts` (create) | `saveAnswersBodySchema` (spec, Form) and `type WeekAnswers = z.infer<...>`: three answers and `version`, the one type for read and body. It stays here, see Impact, server entry | 1 |
| 6 | `FR/types.ts` (modify) | `AnswerField`; `ReadAnswersOutcome` = `answers` / `session_ended` / `failed`; `PutAnswersOutcome` = `saved { version }` / `stale` / `finalized` / `session_ended` / `failed`; `SaveAnswersOutcome`: the same, with `stale { current: WeekAnswers or null }`; `AutosaveSnapshot` = `{ answers: WeekAnswers or null, status, isRetrying }` | 2, 3 |
| 7 | `FR/utils/answer-text.ts` (create) | `cleanAnswer(text): string` (CR + LF and CR to LF, #1, unpaired surrogates by `\p{Cs}`); `cleanTextarea(element: HTMLTextAreaElement): string` writes a changed text and the caret back to the element | 1 |
| 8 | `FR/utils/week-answers-key.ts` (create) | `weekAnswersKey(week, openingId)`: the spec's key with `openingId` last. Decisions 2 | 4 |
| 9 | `FR/utils/answers-autosave.ts` (create) | `createAnswersAutosave({ send, onLocked }): AnswersAutosave` with `subscribe`, `getSnapshot`, `receive(answers)`, `change(field, text)`, `flush()`, `retry()`, `enter()`, `leave()`. `send(answers: WeekAnswers): Promise<SaveAnswersOutcome>`. See Decisions 1 | 2-7 |
| 10 | `FR/utils/parse-save-answers-body.ts`, `FR/server.ts` (create) | `parseSaveAnswersBody(json)`, as `parseSavePlanBody`; the server entry exports only it | 2 |
| 11 | `FR/utils/focus-title-when-gone.ts` (create) | Ref callback `(node: HTMLElement) => () => void`: its cleanup calls `focusPageTitle` when the focus is inside. Decisions 4 | 7 |
| 12 | `FR/requests/get-week-answers.ts` (create) | `getWeekAnswers(week, redirectIfEnded): Promise<ReadAnswersOutcome>`; texts with LF | 4 |
| 13 | `FR/requests/put-week-answers.ts` (create) | `putWeekAnswers(week, body, redirectIfEnded): Promise<PutAnswersOutcome>`; `keepalive` | 2, 3, 6 |
| 14 | `hooks/use-retry-button.ts` (modify) | Optional `focusTarget?: RefObject<HTMLElement or null>`; without it the page title, as today | 3 |
| 15 | `FR/hooks/use-opening.ts` (create) | `useOpening(): number`, raised in a `useLayoutEffect` cleanup | 4 |
| 16 | `FR/hooks/use-week-answers.ts` (create) | `useWeekAnswers({ week, isEnabled }): { outcome: ReadAnswersOutcome or undefined, retry, isPending }`. Decisions 2 | 4, 5 |
| 17 | `FR/hooks/use-answers-autosave.ts` (create) | `useAnswersAutosave({ week, outcome }): AutosaveSnapshot & { change, flush, retry }`: the mutation (PUT, and after `stale` the read #12), `receive` in an effect, `enter` / `leave` in a layout effect, `pagehide` and hidden `visibilitychange` to `flush`, `useRereadHold` in Waiting, Saving, Failed; `onLocked` refreshes with `useRefreshTransition`, not offline | 2-7 |
| 18 | `FR/hooks/use-your-reflection.ts` (create) | `useYourReflection({ week, status })`: joins #16 and #17; returns `isShown`, the view and what the card needs: `fields` once answers were read, else `error` for `failed`, else `loading` (also for `session_ended`). It keeps the last status that was not `null` (set during render) for the table under Route | 4, 5, 7 |
| 19 | `styles/components.css` (modify) | `.field-counter` (spec, Design) | 1 |
| 20 | `components/ui/description-field/index.tsx` (modify) | Its counter takes `numeric field-counter` | 1 |
| 21 | `FR/components/reflection-load-error/index.tsx` (modify) | Optional `inline`, passed to `StateBlock` | 4 |
| 22 | `RV/answer-field.tsx` (create) | `Field`, `Textarea`, count, limit status region; input through `cleanTextarea`, blur to `flush` | 1, 2 |
| 23 | `RV/retry-save.tsx` (create) | The Retry button with #14 and the `h2` as target. Its own component: the focus rule runs when it unmounts | 3 |
| 24 | `RV/save-status.tsx` (create) | Always mounted status region with icon and text, #23 beside it | 2, 3 |
| 25 | `RV/reflection-answers.tsx` (create) | The card of one opening: heading row, line or banner, then loading, load error or fields; nothing when not shown. `ref` #11 | 1-7 |
| 26 | `RV/your-reflection.tsx` (create) | `YourReflection({ week, status })`: only #25 with `key={opening}` | 4 |
| 27 | `RV/week-review-gate.tsx` (modify) | `YourReflection` after the two branches, always rendered, `status={review?.status ?? null}` | 1, 5, 7 |
| 28 | `features/i18n/messages/en.json`, `uk.json` (modify) | Spec, Strings | 1-7 |
| 29 | `features/auth/requests/post-sign-out.ts` (modify) | `keepalive` | 6 |
| 30 | `features/auth/hooks/use-log-out.ts` (modify) | After the lock: `setSigningOut(true)`, `await savesEnded()`, then the mutation; `setSigningOut(false)` on failure | 6 |
| 31 | `lib/api/get-week-answers.ts` (create) | `getWeekAnswers(week): Promise<Result<...>>` with the four fields of `WeekAnswersResponseDto`; `fields: []` | 4 |
| 32 | `lib/api/save-week-answers.ts` (create) | `saveWeekAnswers(week, body): Promise<Result<{ version: number }>>`; expects both `409` codes; `fields: []` | 2, 3 |
| 33 | `app/api/reflections/weeks/[week]/answers/route.ts` (create) | `GET` (`no-store`, `bffErrorResponse`) and `PUT` (`withSameOrigin`, `sessionFailureResponse`) | 2, 4 |

Files the spec's table does not name: #8, #11, #15, #18, #23, #25 (parts of its components and hooks, one
role each), #1 and #14 (a second copy avoided).

## Impact

- **Log out.** With no save running nothing changes but one microtask before the request. The wait holds no
  lock and shows nothing. The path from `pagehide` to `fetch` has only microtasks, no timer: TanStack
  starts the `mutationFn` after awaits only.
- **Requests.** One `GET` per opening and per page re-read; one `PUT` per pause in typing, at most 6,000
  characters, under the 64 KiB limit of `keepalive`; never two `PUT`s of one opening at once.
- **A second request, a retry, a changed row.** `version` refuses it; the read after `stale_write` decides.
- **Server entry.** `server-entries.spec.ts` follows type imports too, and `FR/types.ts` imports
  `@/features/i18n`, which reaches client files. #5 and #10 must not import `../types`; #6 imports from #5.
- **Failed or finalized review.** `WeekContent` and `WeekLoadError` stay as they are; `YourReflection` must keep
  its place in the fragment, or a failed re-read drops the text.
- **Unchanged:** `WeekReviewFallback` keeps three skeletons (the section has its own loading state);
  `RV/index.spec.tsx` does not render the gate; the Tab walk of `reflection-week.browser-spec.ts` ends at
  Goal Progress; `form-fields.spec.ts` and `description-field/index.spec.tsx` guard #2 and #20.
- **Setup only:** `RV/week-review-gate.spec.tsx` needs a `QueryClientProvider` and a `fetch` stub that answers the
  answers `GET` with `200` (a failed one adds a second Try again). No expectation changes.
- **Development mode** runs effects twice: `enter()` undoes `leave()`, and the browser checks run there.
- **At acceptance, not here:** the `reflections` row of the module map and Log out in web-patterns §11.
- **For the owner** (spec-review F5, F7; spec, Open points): text refused after a lost answer is sent again
  without an action; the `h2` takes the focus in every way Retry goes; text behind a running save is lost
  when the tab closes; Log out may wait 5 s. The plan follows the spec in all four.

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| 1 | React Compiler | No manual memoization; the store is made once with `useState(() => ...)`: #17 |
| 6 | Suspense | The review stays a gate read; the answers change in place, so TanStack Query (ADR-019); saves are `useMutation`: #16, #17, #27 |
| 7 | BFF errors | Mapping only in `lib/api`; failures as values; the `GET` leaves by the clear redirect, the `PUT` by the ended one; no toast (R4): #12, #13, #31-#33 |
| 8 | File roles | One role per file; parts flat in `RV`; `server.ts` for the route; `auth` and `reflections` share only `lib/utils/running-saves.ts`: all |
| 9 | Styles | `.field-counter` is the one new class, for `numeric text-right text-xs text-muted-foreground` of `DescriptionField` and the answers: #19, #20, #22. The rest is reused: `card section-card`, `.section-heading-row`, `.section-title`, `.skeleton`, `Banner` |
| 9a | Interactive elements | `Button keepFocus isLoading` with `useRetryButton`: #21, #23. **Exception (C7, spec Accessibility):** the focus goes to the section `h2`, in #14 and #23 |
| 10 | Localization | Both files in one change; `formatInteger` and `formatMessage` for the count: #22, #28 |
| 10a | Form primitives | `Field` with `Textarea`; length by `.refine` on UTF-16 units; reset on hide in a layout cleanup, by `key`: #5, #15, #22 |
| 11 | BFF session | `PUT` in `withSameOrigin`, body rebuilt by the schema; the `GET` ends no session: #33 |
| 12 | Tests | Vectors imported; fake timers; past weeks by `pastWeekData` |
| 13 | Browser navigation | `useRefreshTransition`, not offline; `useRereadHold`, no leave guard, no `reportDashboardSave()` (R11): #17 |

## Migration

None.

## Decisions

No new library, no new Next.js API; no ADR needed.

1. **One object, one save chain.** Sending runs as a loop: send, apply the outcome, send again while text was
   flushed during the save or a match left other text. The whole loop is one promise given to `trackSave`
   synchronously, so there is no gap between a save and its follow-up. `flush()` serves the timer, blur,
   `pagehide`, hidden and `leave()`: it sends waiting text, or marks it to follow the running save. The object
   keeps the texts sent with the present base version for C4. After `leave()` it does not call `onLocked`. The
   hook awaits `mutateAsync`; callbacks given to `mutate` do not run without an observer.
2. **An opening's own read** (spec, Open points). The query key ends with a `useId()` of #16, new for each `key` of
   #26, so no opening shares a query with another. Removing the query on leave or `isFetchedAfterMount` is
   not enough: the hidden `en` and the open `uk` page of one week would share it (language, then Back).
   The spec's key stays the prefix. The `queryFn` awaits `savesEnded()`, then reads. The wait is in the `queryFn` and not in #12,
   because the read after `stale_write` runs inside a tracked save and would wait for itself. A failure
   is data, as in `useImpactRead`, so Try again keeps its block while it reads; `networkMode: 'always'`.
   `useRouter().bfcacheId` is not used: it restores the state on Back
   (`01-app/02-guides/preserving-ui-state.md`).
3. **Hiding.** Next.js hides a left page with Activity and runs effect cleanups (same guide, Resetting stale
   status messages). `params` of the route is a promise
   (`01-app/03-api-reference/03-file-conventions/route.md`).
4. **Focus when the section goes.** React runs a ref cleanup while the node is still in the document; an effect
   of #25, which stays mounted, would run after the removal. The callback is a module function, so a
   render does not run it again.
5. **Session redirect.** The save passes `isSigningOut() ? false : redirect(body)`; the outcome is then `failed`. A
   `session_ended` outcome changes no state: the page is being replaced.
6. **Caret.** #7 sets the element's text and selection in the input handler, before the state, so React has
   nothing to write.

## AC → test matrix

Case names are rows of spec → Tests, whose assertions hold. New files unless marked.

| AC | Test level | Test file (`apps/web/`) | Cases |
| --- | --- | --- | --- |
| 1 | unit | `src/features/reflections/utils/answer-text.spec.ts` | half of an emoji; NUL, DEL, NEL dropped, tab and LF kept; CR + LF and CR to LF |
| 1 | unit | `src/features/reflections/schemas/save-answers-body-schema.spec.ts` | `reflectionAnswerVectors` for each answer; `version` 0 and 2147483647, and each refused one |
| 2, 3, 5, 6, 7 | unit | `src/features/reflections/utils/answers-autosave.spec.ts` | Save states: every row of the three tables; match with an earlier lost save; follow-up after `leave`; `enter` after `leave`; no `onLocked` after `leave` |
| 4, 6 | unit | `src/lib/utils/running-saves.spec.ts` | none running; one; one added during the wait; a rejected one; just under 5 s and at 5 s; `pagehide`; signing out set and cleared. Each case leaves the store empty |
| 1, 5, 7 | component | `.../reflection-view/week-review-gate.spec.tsx` (extend) | AC-1 section, with and without a plan; AC-7 finalized; failed review re-read keeps fields and text; **F10:** first review read failed: no section, no answers request |
| 1 | component | `.../reflection-view/your-reflection.spec.tsx` | count and limit (1,204; 1,999; 2,000); control characters and caret; stored CR + LF |
| 4 | component | same | opened again, all parts, also two locales of one week side by side in `<Activity>`; load error and Try again, page title focused |
| 5 | component | same | failed answers re-read; refresh begun before typing; newer `version` in place with focus, older one not |
| 4 | component | same | Session: the read's `session_expired` and `session_missing` |
| 2 | component | `.../reflection-view/your-reflection-saving.spec.tsx` | timer and blur; kept as typed (R9); one at a time |
| 3 | component | same | failure (`500`, network); lost answer; conflict; Retry focus |
| 5 | component | same | hold, with the real `PageRereadListener` |
| 6 | component | same | leaving: hide, unmount, `pagehide`, hidden; failed text not sent; late `500` |
| 7 | component | same | locked, online and offline, `en` and `uk`, Retry pressed, section kept when finalized |
| 3, 6 | component | same | Session: the save, the read after `stale_write`, a left page, signing out and its failure |
| 6 | hook | `src/features/auth/hooks/use-log-out.spec.tsx` (extend) | waits for a save and its follow-up; failed save; none running; 5 s; `pagehide`; `keepalive`; two calls send one |
| 4 | unit | `src/lib/api/get-week-answers.spec.ts` | BFF `GET`: four fields; another shape, unknown code, `400`, timeout are `unexpected`; both `401` codes |
| 2, 3 | unit | `src/lib/api/save-week-answers.spec.ts` | BFF `PUT`: body sent and `version` back; both `409` codes; another shape and unknown code are `unexpected`; nothing logged |
| 2, 3, 4 | route handler | `src/app/api/reflections/weeks/[week]/answers/route.spec.ts` | `GET`: `no-store`, `401` ends no session; `PUT`: `200 { version }`, `Origin`, refused body with no call, `409` passed on, `session_expired` ends the session, answer text in no response or log line |
| 1, 5 | browser | `e2e/reflection-answers.browser-spec.ts` | limit in the middle; caret during a page re-read |
| 6, 4 | browser | same | real exits: link, Back, language, Log out, full navigation. To sign in again, `signUp` (`e2e/sign-up.ts`) takes an optional `password`; it stays out of failure output |
| 3 | browser | same | NFR-005 keyboard, with and without Retry (stubbed `500`); Enter adds a line |
| 1-4, 7 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` (extend) | NFR-006: the seven states in `en` and `uk`; Load error, Saving…, Failed, Locked by a stubbed BFF route |

Levels that differ from the spec: the answer shapes and unknown codes of both BFF rows are tested in the
adapters, where the mapping is (§7); the 5 s limit and `pagehide` are proved in the store, and again in the hook
only for the sign-out request. No existing expectation changes, so no `update` row. Nothing is deferred to a
manual check; real Safari is US-08-01-ops.

## Checks

- `pnpm --filter @archipelago/web build`: the server and client boundary of the new `server.ts`.
- `pnpm db:up`, `pnpm dev`, then `caffeinate -d -u pnpm --filter @archipelago/web test:browser`; the whole
  suite, because Log out and the week page have checks of their own.
- `node scripts/pattern-check.mjs --gate`.
