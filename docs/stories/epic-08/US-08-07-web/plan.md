---
artifact_type: implementation_plan
story: US-08-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T21:09:57Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-07-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
---

# US-08-07-web — Implementation plan

## Approach

The conflict is one more status of the autosave store (spec → Save states). The store already sends
nothing outside its events, so it also decides how the conflict starts, what Load changes and when the
review's Finalized locks it, all testable without rendering. Load is a refetch of the opening's answers
query whose result is handed to the store by the caller. A new component, mounted only in Conflict, owns
the press, so its unmount dismisses the toast and moves the focus with the existing hooks. No new route,
endpoint, schema, class or library.

**This revision (spec v3).** Changes #1, #2 and #4–#9 and their tests are in the working tree and stay
as they are. What remains: the `conflict.description` text (#3) and one browser case, the copy row of
the matrix.

## Changes

Paths under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

| # | File | What and why | AC |
|---|---|---|---|
| 1 | `FR/types.ts` (modify) | `AutosaveStatus` + `'conflict'`; `AnswersAutosave` + `takeLatest(read: WeekAnswers \| null): boolean` and `markFinalized(): void`; `UseAnswersAutosave` + `takeLatest`; `UseYourReflection` + `loadLatest: () => Promise<'failed' \| 'done'>` (`failed` = show the toast); new `UseLoadLatest = { buttonRef: RefObject<HTMLButtonElement \| null>; isLoading: boolean; load: () => void }` | 1, 2, 4, 5 |
| 2 | `FR/utils/answers-autosave.ts` (modify) | Start: a read of a `stale` outcome that matches no entry of `sent` drops the waiting and following flags, ends the retry, becomes `conflict` (`locked` when already marked finalized) and no follow-up; a `null` read stays `end('failed')`. `change` is refused in `conflict` too. `markFinalized`: remembers it and turns `conflict` into `locked`; every other state is left as it is; never calls `onLocked`. `takeLatest`: `false` and no change unless the status is `conflict` and the page was not left; else `true`, and a non-null read becomes the base (`takeBase`, whatever its `version`) with status `untouched` | 1, 2, 4, 5 |
| 3 | `features/i18n/messages/{en,uk}.json` (modify) | `reflections.week.answers.conflict.{title,description,load,loadFailed}`, texts of spec → Strings. The keys are there; only `description` changes, in both files, to the owner's text word for word | 1, 2, 4 |
| 4 | `FR/hooks/use-week-answers.ts` (modify) | Also returns `readAgain: () => Promise<ReadAnswersOutcome \| undefined>`: the `data` of `refetch()`. Keep its default `cancelRefetch: true`, so a running page re-read is replaced by a new request (R6). The session redirect and `networkMode: 'always'` of the query apply as they are | 2, 4 |
| 5 | `FR/hooks/use-answers-autosave.ts` (modify) | Takes `isFinalized: boolean`, passed to `markFinalized` in a layout effect (a Load ending between the commit and a passive effect would drop the typed text); returns `takeLatest`. The `useRereadHold` condition stays: `conflict` is not in it (C3) | 1, 2, 5 |
| 6 | `FR/hooks/use-your-reflection.ts` (modify) | `isFinalized` is `weekStatus === 'finalized'`. `loadLatest`: `readAgain`, then `takeLatest` with the answers, or `null` for a failed read; resolves `'failed'` only for a failed read that `takeLatest` accepted, else `'done'` (also `session_ended`, no outcome) | 2, 4, 5 |
| 7 | `FR/hooks/use-load-latest.ts` (create) | `useLoadLatest({ onLoad: () => Promise<'failed' \| 'done'>, headingRef }): UseLoadLatest`. Own busy state (not `isFetching`); a press clears the earlier toast, awaits `onLoad`, and on `'failed'` shows a `destructive` toast titled `conflict.loadFailed` through `useErrorToast`. `useRetryButton` with `focusTarget: headingRef` gives the ignored second press and the focus (C4) | 2, 4, 5 |
| 8 | `RV/draft-conflict.tsx` (create) | `DraftConflict({ onLoad, headingRef })`: calls `useLoadLatest`; `Banner tone="warning"` with title, description and, as `action`, `Button variant="outline" keepFocus isLoading` with `RefreshCw`, `className="h-auto min-h-10 py-2"` (spec → Design), as `components/ui/impact-error` composes it | 1, 2, 4 |
| 9 | `RV/reflection-answers.tsx` (modify) | In `conflict` renders `DraftConflict` under the description line, which stays; fields `isReadOnly` in `conflict` and `locked`. `save-status.tsx` needs no change: `conflict` matches no text and no Retry | 1, 2, 5 |

## Impact

- **Behaviour changed:** a refused save with other answers no longer reads Save Failed with Retry. The
  failed read, the match with an own save, `week_finalized`, leaving and Log out stay.
- **Existing tests:** the three `update` rows below. Setup only, for TEST_FIRST: the new component spec
  would be a third copy of the `serve` / `open` / `typeAndSave` / `window.location` setup, so move what it
  shares into `test/your-reflection-harness.tsx` and import it in
  `your-reflection-saving.spec.tsx`; `vi.mock` stays in each spec; no expectation changes.
- **Requests:** one `GET` of the answers per press of Load, nothing that grows with user data. Load is not
  a `useMutation` (spec → How Load reads). The `PUT` and both BFF handlers do not change.
- **Second request, retry, changed row:** a second press while busy is ignored; a save after Load carries
  the loaded `version`, and a newer one by then is a new conflict (R9, ADR-012); nothing is re-sent on its
  own (ADR-016 §6).
- **Could regress:** the lock must not reach a `failed` or `waiting` state of a week the review calls
  finalized ("keeps unsaved text when the review says finalized, until it is saved (AC-7)").
- **New banner text:** no test asserts the old wording (the specs read the message files), so no
  existing expectation changes for it. The text is longer: the 320 px row below covers it, run again.
- **F5** (spec-review) is resolved by that text. **F6:** the switch to Locked moves a focus on Load to
  the `h2`, as the spec states.
- **At acceptance:** the `reflections` row of the web features in the module map; the old banner text in
  `docs/design/mockups/epic-08-weekly-reflection/reflection.js` (spec → Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 1 | React Compiler | No manual memo; the store is read and changed only in handlers and effects (#5–#7) |
| 7 | BFF errors | The `GET` leaves on `session_*` by the clear route; one toast per press through `useErrorToast`; a failed save is not retried. `useStaleEdit` does not fit (spec → Design) (#4, #7) |
| 8 | File roles | Types in `types.ts`, state in the hook, rules in the util, the component only renders; `draft-conflict.tsx` is flat, one importer (#1, #2, #7, #8) |
| 9 | Styles | `Banner` and `Button` reused; `h-auto min-h-10 py-2` has no other use, so it stays in the component (#8) |
| 9a | Interactive elements | `keepFocus isLoading` with `useRetryButton`. Exception of this spec: the focus goes to the section `h2` through `focusTarget`, not to the page title (#7, #8) |
| 10 | Localization | Four keys in `en` and `uk` (#3) |
| 10a | Form primitives | Fields stay `Field` + `Textarea`, `readOnly` (#9). Exception to "Action buttons that keep focus": Load is a read, not a `useMutation`, which would hold the page refresh and reset the revision baseline (spec → How Load reads, AC-5); the second press is ignored by `useRetryButton` (§9a), no `useRef` lock of its own (#7, #8) |
| 13 | Browser vs Next.js | No navigation and no `router.refresh()` added: the review is not read again for the lock (#5) |

§12 (tests) binds the matrix below, not a Changes row.

## Decisions

- No new library, project-wide convention or ADR. No new Next.js API or config flag; the existing
  behaviour relied on, a page hidden by Activity under `cacheComponents`
  (`apps/web/node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`), is why `takeLatest`
  refuses a left page: a late failure would otherwise show a toast.
- One guard for a late result, in the store (#2), covering both Locked and page left; no second ref in the hook.

## AC → test matrix

`RV` and `FR` as above; `CONFLICT` = `RV/your-reflection-conflict.spec.tsx` (new), `STORE` =
`FR/utils/answers-autosave.spec.ts`, `SAVING` = `RV/your-reflection-saving.spec.tsx`.

| AC | Test level | Test file | Cases (incl. boundaries) |
|---|---|---|---|
| AC-1 | unit | `STORE` | other answers → `conflict`, text kept; text waiting, and text due to follow, kept and not sent; change, flush, retry, leave send nothing and change no text; a higher `version` read changes nothing; failed read with text waiting → `waiting`, sent with the old base |
| AC-1 | unit | update `STORE` | "matches no save sent with an older base version": `conflict`, not `failed` |
| AC-1 | unit | update `STORE` | "keeps the base version when the read %s": drop the case "gives other answers" (now the `conflict` cases above); "fails" unchanged |
| AC-1 | component | update `SAVING` | "never overwrites answers changed elsewhere": one `PUT`, server keeps "theirs", field keeps "mine" (the banner is `CONFLICT`'s) |
| AC-1 | component | `CONFLICT` | banner in `en` and `uk` in an alert, line above stays; three read-only enabled fields; no toast; after > 1 s, blur and hide no second `PUT`; a field in use keeps the focus; failed read → Save Failed with Retry, no banner, then Retry → banner and focus on the `h2` |
| AC-1 | component | `SAVING` (covered, no new case) | "counts a save the server already holds as saved on Retry (AC-3)", "saves text refused after a lost answer with the version read (AC-3, C4)" |
| AC-2 | unit | `STORE` | `takeLatest` in `conflict`: `untouched`, its texts, its `version` (also not higher) on the next save; an earlier sent save no longer matches; in another state: `false`, no change |
| AC-2 | component | `CONFLICT` | Load busy and focused, banner and read-only stay, second press sends no `GET`; then server answers editable, no banner or state; next change sent with the loaded `version`, Saved; after a page re-read that already read them, Load still requests and shows them, not busy during that re-read; answers changed again → banner back with the new text; focus on Load → `h2`, elsewhere stays |
| AC-3 | unit, component | `STORE`, `SAVING`, `RV/week-review-gate.spec.tsx` (covered) | "locks on a finalized week and sends nothing more (AC-7)"; "makes the fields read-only under a banner in %s, without Retry (AC-7)"; "shows in %s the dates and the status of a %s week (AC-1)" |
| AC-4 | unit | `STORE` | `takeLatest(null)`: `true` in `conflict`, nothing changes; `false` after leave and after the lock |
| AC-4 | component | `CONFLICT` | `500`, network error, offline: toast `en`, `uk`; banner, text, read-only stay; button ready and focused; next press removes the toast and, on success, shows the answers; page left while Load reads, then failure: no toast, reopened shows server answers and no banner |
| AC-4 | component | `CONFLICT` | `session_expired` of Load's read, with the conflict shown, after Locked, after the page was left: one clear-route replace each, no toast |
| AC-5 | unit | `STORE` | finalized marked before the conflict (during the save) and during it → `locked`, text kept, `onLocked` not called; a `failed` state stays; a later `takeLatest` changes nothing |
| AC-5 | component | `CONFLICT` | a refresh waiting for the save runs once when the conflict starts, a return to the tab runs one more; review finalized → finalized banner, no Load, text read-only, section stays; focus on Load → `h2`; earlier failure toast goes; review `null` keeps the conflict; Load running at the switch, ending with answers and with `500`: text and banner stay, no toast |
| AC-1 (text can be copied) | browser (`jsdom` has no real clipboard) | `apps/web/e2e/reflection-answers.browser-spec.ts` | new case: in Conflict, select all in the read-only field with the typed text, copy, paste into an editable field the test adds outside the section: exactly the typed text there, the read-only field unchanged |
| NFR-005 (AC-1, AC-2) | browser | `apps/web/e2e/reflection-answers.browser-spec.ts` | from the last Goal Progress link Tab to Load, then the three fields; Enter on Load → `h2`; Tab to the first field, type, Saved |
| NFR-006 (AC-1, AC-4) | browser | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `en`, `uk` at 320 px: Conflict, Load reading, Load failed (`GET` stubbed) with toast; label inside the button, toast inside the viewport |
| NFR-006 (AC-2, AC-5) | browser (covered) | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | "Your Reflection has no horizontal scroll at 320 px in any state (…)": Saved and Locked |

Browser conflict setup, one helper for both files (`apps/web/e2e/answers-conflict.ts`): `page.route` holds
only the page's `PUT` whose body has the typed text (`bffCall`'s own `PUT` passes), `bffCall` stores other
answers, then the held request continues. This keeps the 5 s revision poll from showing them first.

Copy case: `openPastWeek`, then `raiseConflict`. The typed text is one line without quotes or
backslashes (the helper matches it in the JSON body) and unique per run and browser, since parallel
projects may share a clipboard and stale content must not pass; add the paste target before the copy, so
copy and paste are consecutive steps. Keys are `ControlOrMeta`+A, C, V; no
clipboard permission or app code.

No red run for this revision: the banner specs read their texts from the message files, and the copy
case pins the existing `readOnly` behaviour, so it is expected to pass at once.

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/web`):
`caffeinate -d -u pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up`, `pnpm dev`; web-patterns §12), `pnpm format:check`,
`node scripts/pattern-check.mjs --gate`.
