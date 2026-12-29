---
artifact_type: test_report
story: US-08-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T21:13:05Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-07-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
---

# US-08-07-web — tests

## Tests

`STORE` = `apps/web/src/features/reflections/utils/answers-autosave.spec.ts`, `CONFLICT` = `apps/web/src/features/reflections/components/reflection-view/your-reflection-conflict.spec.tsx` (new), `SAVING` = `…/reflection-view/your-reflection-saving.spec.tsx`, `KB` = `apps/web/e2e/reflection-answers.browser-spec.ts`, `NH` = `apps/web/e2e/no-horizontal-scroll.browser-spec.ts`.

| AC | Test file | Test name | Level |
|---|---|---|---|
| AC-1 | STORE | `save states: the conflict` (5 tests) | unit |
| AC-1 | STORE | matches no save sent with an older base version | unit, update |
| AC-1 | STORE | keeps the base version when the read fails (the "other answers" case dropped) | unit, update |
| AC-1 | SAVING | never overwrites answers changed elsewhere | component, update |
| AC-1 | CONFLICT | `Your Reflection conflict`: banner `en`, `uk`; focus in the field; failed read, then Retry | component |
| AC-1 (text can be copied) | KB | lets the text of a read-only field be copied in a conflict (new in v2; green on entry) | browser |
| AC-2 | STORE | `save states: Load`: takes the answers (versions 8, 3, 2); matches no save sent before; changes nothing while (4 states) | unit |
| AC-2 | CONFLICT | `Load the latest answers`: busy then answers; after a page re-read; banner again; focus on the button; focus elsewhere | component |
| AC-3 | STORE, SAVING, `week-review-gate.spec.tsx` | covered by the existing tests named in the plan's matrix | unit, component |
| AC-4 | STORE | accepts a failed read; refuses answers / a failure after the page was left | unit |
| AC-4 | CONFLICT | `failed Load`: 500 `en`, network `uk`, offline `en`; page left; `session_expired` ×3 | component |
| AC-5 | STORE | `save states: the review says finalized` (3 tests) | unit |
| AC-5 | CONFLICT | `conflict and finalization`: held refresh; switch; review fails; running Load ×2 | component |
| NFR-005 (AC-1, AC-2) | KB | loads the latest answers with the keyboard after a conflict | browser |
| NFR-006 (AC-1, AC-4) | NH | Your Reflection in a draft conflict has no horizontal scroll at 320 px (`en`, `uk`) | browser |
| NFR-006 (AC-2, AC-5) | NH | existing "… in any state …" (US-08-06-web), covered | browser |

Setup only (no expectation changed): `serve`, `open`, `typeAndSave` and the `window.location` setup moved from `SAVING` to `apps/web/src/test/your-reflection-harness.tsx` (`setUpReflectionPage`, which now also dismisses toasts). New helper `apps/web/e2e/answers-conflict.ts` (`raiseConflict`).

## Stubs

Made in version 1, before implementation; `IMPLEMENTATION` has since filled the two methods. `conflict.description` in `en.json` and `uk.json` still has the old wording: spec v3 → Strings replaces it (plan → Changes #3, `IMPLEMENTATION`). No test turns red for it, because the specs read the message files.

| File | What |
|---|---|
| `apps/web/src/features/reflections/utils/answers-autosave.ts` | `takeLatest` and `markFinalized` throw `not implemented` |
| `apps/web/src/features/reflections/types.ts` | `AutosaveStatus` + `conflict`; `AnswersAutosave` + the two signatures |
| `apps/web/src/features/i18n/messages/{en,uk}.json` | `reflections.week.answers.conflict.*`, the texts of spec v2 |

## Red run

Version 1, before implementation:

`pnpm --filter @archipelago/web test`: exit 1; 42 failed, 14839 passed (806 files, 3 failed). `typecheck` passes; `lint` has no finding in the story's files.

| Test (file) | Fails at |
|---|---|
| STORE: older base version; starts on a read of other answers; sends nothing and changes no text | `expected 'failed' to be 'conflict'` |
| STORE: keeps text waiting | `expected 'waiting' to be 'conflict'` |
| STORE: keeps text due to follow at once | `expected 'saving' to be 'conflict'` |
| STORE: waits after a failed read and finds the conflict | `expected 'failed' to be 'conflict'` (second refusal) |
| STORE: takes the answers read (8, 3, 2); matches no save sent before the Load | stub `takeLatest` |
| STORE: changes nothing while untouched, waiting, failed, locked | stub `takeLatest` |
| STORE: accepts a failed read; refuses answers after left; refuses a failure after left | stub `takeLatest` |
| STORE: locks when the conflict starts after it; turns a conflict into the lock; leaves a failed save | stub `markFinalized` |
| SAVING: never overwrites answers changed elsewhere | the save state: `Save Failed` shown, expected none |
| CONFLICT: reads Save Failed when the read fails | after Retry: no conflict banner |
| CONFLICT: runs a refresh held by the save once | after the refused save: no conflict banner |
| CONFLICT: the other 19 (banner `en`, `uk`; field focus; 5 Load; 3 failed Load; page left; 3 session; switch; review fails; 2 running Load) | no conflict banner |

`caffeinate -d -u pnpm exec playwright test reflection-answers no-horizontal-scroll -g "US-08-07-web"` (in `apps/web`, against the running `pnpm db:up` + `pnpm dev`): 9 failed (3 tests × Chromium, Firefox, WebKit), each with no button "Load the latest answers", after `raiseConflict` had received the `409`.

Beyond the red run: `STORE`, `CONFLICT` and `SAVING` passed (395 of 395 in `features/reflections`) against a throwaway implementation in a scratch copy, since deleted. With the toast clear on press removed from that implementation, the three "failed Load" cases fail. The browser steps after the banner had not run then.

## Green on entry

Added in version 2. The copy case pins the `readOnly` behaviour already in the working tree, so no red run exists for it (plan v2 → AC → test matrix). `caffeinate -d -u pnpm exec playwright test reflection-answers -g "text of a read-only field"` (in `apps/web`): 3 passed (Chromium, Firefox, WebKit); with `--repeat-each=3`, 9 passed.

It can fail: with a `copy` listener that calls `preventDefault` added to the field inside the test, then removed, 3 failed at the paste target's `toHaveValue`. Disabling the blurred field instead fails only Firefox and WebKit: Chromium still copies it.

Not run here: the other browser and unit cases. The 320 px case needs its run with the longer text after Changes #3. Web `lint` (3 warnings, none in the story's files), `typecheck` and `pattern-check --gate` pass.

## Test file hashes

Version 2. Six differ from version 1 by the technical repairs of `implementation.md` → Test repairs; `reflection-answers.browser-spec.ts` also has the new case.

| Test file | SHA-256 |
|---|---|
| `apps/web/src/features/reflections/utils/answers-autosave.spec.ts` | `b9ff2ef8cfeb0d8c26be01b87dfcf1364f97f44ed0a50e97dcdec7fd8dd7d353` |
| `apps/web/src/features/reflections/components/reflection-view/your-reflection-conflict.spec.tsx` | `42f8292234bc643adeaf4466328edd60afd45875bbd53a9bc57d7b02d8c5e3bf` |
| `apps/web/src/features/reflections/components/reflection-view/your-reflection-saving.spec.tsx` | `bc47931969e683620996a740c07884390c8593988ceb5d2090237bcea5d4b11b` |
| `apps/web/src/test/your-reflection-harness.tsx` | `f43eb2f872467e94e551d1189e28b370a2050e1fc76b69cdbef6cfeeec6584d9` |
| `apps/web/e2e/answers-conflict.ts` | `e5ee99c5aa975575d0f27b4830da96e24539513a98ebadab8576bb4d08d8e556` |
| `apps/web/e2e/reflection-answers.browser-spec.ts` | `28d6f0701512255bfd39395b3df43e404cde8127ca68cf30655add3c977adee3` |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `331c3a392e60a1a5fecb967a1de06596fa3cdada2eb5f6551bffedcf5b424b0a` |
