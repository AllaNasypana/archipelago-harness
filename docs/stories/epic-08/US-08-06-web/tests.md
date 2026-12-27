---
artifact_type: test_report
story: US-08-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T19:15:38Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T19:14:08Z, from: IMPLEMENTATION, key: test_gap }
---

# US-08-06-web - Tests

## Feedback addressed

Both in `src/features/projects/components/project-fields/index.spec.tsx`: spec → Design moves `text-right text-xs text-muted-foreground` into `.field-counter`.

| Finding | Changed |
| --- | --- |
| TG1 | `right-aligns the counter with tabular numerals` expects `numeric`, `field-counter` |
| TG2 | `draws the counter muted while the Description is within its limit` expects `field-counter`; the check for no `text-destructive` stays |

No other test changed: the 16 hashes of version 1 are the same.

## Tests

Paths under `apps/web/`; `FR` = `src/features/reflections`, `RV` = `FR/components/reflection-view`. Test names carry their AC tag.

| AC | Test file | Test name (`describe` or cases) | Level |
| --- | --- | --- | --- |
| 1 | `FR/utils/answer-text.spec.ts` | `cleanAnswer`, `cleanTextarea` | unit |
| 1 | `FR/schemas/save-answers-body-schema.spec.ts` | `the body schema`: `reflectionAnswerVectors` per answer, `version` | unit |
| 2, 3, 5, 6, 7 | `FR/utils/answers-autosave.spec.ts` | `save states: events / reads / the read after stale_write / leaving` | unit |
| 4, 6 | `src/lib/utils/running-saves.spec.ts` | `running saves` | unit |
| 1, 5, 7 | `RV/week-review-gate.spec.tsx` | `WeekReviewGate Your Reflection` | component, update |
| 1, 4, 5, Session | `RV/your-reflection.spec.tsx` | count and limit; entry; opened again; load error; page re-reads; session of the read | component |
| 2, 3, 5, 6, 7, Session | `RV/your-reflection-saving.spec.tsx` | timer and blur; failed save; focus of Retry; hold; leaving; locked; session of a save | component |
| 6 | `src/features/auth/hooks/use-log-out.spec.tsx` | `useLogOut with saves running` | hook, update |
| 4 | `src/lib/api/get-week-answers.spec.ts` | `getWeekAnswers` | unit |
| 2, 3 | `src/lib/api/save-week-answers.spec.ts` | `saveWeekAnswers` | unit |
| 2, 3, 4 | `src/app/api/reflections/weeks/[week]/answers/route.spec.ts` | `GET answers`, `PUT answers` | route handler |
| 1, 4, 5, 6, NFR-005 | `e2e/reflection-answers.browser-spec.ts` | limit in the middle; caret; link, Back, language; full navigation and Log out; keyboard | browser |
| 1-4, 7 (NFR-006) | `e2e/no-horizontal-scroll.browser-spec.ts` | `Your Reflection has no horizontal scroll … in any state` (en, uk) | browser, update |
| 1 (Design) | `src/features/projects/components/project-fields/index.spec.tsx` | the two counter cases of Feedback addressed | component, update |

Shared helpers: `src/test/answers-bff.ts` (stateful fake BFF: hold, reply, stored version) and `src/test/your-reflection-harness.tsx` (page, real `PageRereadListener`, fake clock with a `jest` global for Testing Library).

Other changes to existing files, no expectation changed:

- `week-review-gate.spec.tsx`: a `QueryClientProvider` and a `fetch` stub for the answers read.
- `e2e/sign-up.ts`: `signUp` takes an optional password; new `signIn`; both keep it out of failure output.

What the tests fix beyond the plan (for IMPLEMENTATION):

- `types.ts`: outcomes are told apart by `kind` (`answers`, `session_ended`, `failed`, `saved`, `stale`, `finalized`); `AutosaveSnapshot.status` is `untouched | waiting | saving | saved | failed | locked`.
- The autosave spec drives "the second ends" with `flush()`; the 1 s itself is asserted in the component spec. A `session_ended` outcome leaves the status `saving`. Text flushed during a save is sent after a failure too (plan, Decision 1).
- The load error title is asserted as text: an `inline` `StateBlock` has no heading.

## Stubs

Files created only so tests compile (removed or filled by IMPLEMENTATION).

| File (`apps/web/src/`) | Stub |
| --- | --- |
| `lib/utils/running-saves.ts` | four functions throw `not implemented` |
| `features/reflections/utils/answer-text.ts`, `answers-autosave.ts` | planned signatures, throw |
| `features/reflections/schemas/save-answers-body-schema.ts` | `WeekAnswers` type; a schema that throws |
| `features/reflections/types.ts` | added `AnswerField`, the two outcome types, `AutosaveStatus`, `AutosaveSnapshot` |
| `features/reflections/components/reflection-view/your-reflection.tsx` | returns `null` |
| `lib/api/get-week-answers.ts`, `save-week-answers.ts` | signatures, throw |
| `app/api/reflections/weeks/[week]/answers/route.ts` | `GET`, `PUT` throw |
| `features/i18n/messages/en.json`, `uk.json` | `reflections.week.answers`, the spec's Strings in full (the browser specs read them; keep) |

## Red run

From version 1, before the code; this round is under Green on entry.

`pnpm --filter @archipelago/web test`: 11 files failed, 794 passed; 222 tests failed, 14619 passed. The 222 are exactly the new cases below.

| File | Failing | Where each fails |
| --- | --- | --- |
| `answer-text.spec.ts` | 8 of 8 | stub call: `cleanAnswer`, `cleanTextarea` |
| `save-answers-body-schema.spec.ts` | 76 of 76 | stub schema throws |
| `answers-autosave.spec.ts` | 29 of 29 | stub call: `createAnswersAutosave` |
| `running-saves.spec.ts` | 7 of 7 | stub call |
| `get-week-answers.spec.ts` | 11 of 11 | stub call |
| `save-week-answers.spec.ts` | 7 of 7 | stub call |
| `route.spec.ts` (answers) | 14 of 14 | stub call: `GET`, `PUT` |
| `use-log-out.spec.tsx` | 7 of 7 new | 6 at the `running-saves` stub; "at once when no save runs": expected `keepalive: true`, received none |
| `week-review-gate.spec.tsx` | 8 of 8 new | region "Your Reflection" / "Ваша рефлексія" (7) or textbox "What went well?" (1) not found |
| `your-reflection.spec.tsx` | 16 of 16 | textbox or heading not found (13); second answers `GET` count: 0 for 2 (1); clear-route `replace` not called (2) |
| `your-reflection-saving.spec.tsx` | 39 of 39 | textbox or region not found |

Browser (`pnpm exec playwright test`, Chromium, Firefox, WebKit, against the running `pnpm dev`):

| Command filter | Result | Where each fails |
| --- | --- | --- |
| `reflection-answers` | 15 failed of 15 | textbox "What went well?" not found (`toBeEditable`) |
| `no-horizontal-scroll -g US-08-06-web` | 6 failed of 6 | status "Loading…" of the section not found |
| `sign-up` (changed helper) | 42 passed | - |

`lint` (3 warnings in files this story does not touch), `typecheck` and `node scripts/pattern-check.mjs --gate` pass.

Limit of this run: the component and browser cases stop at the missing section, so their assertions about it have not run against any code. Checked with throwaway specs, since deleted: the fake clock with `user-event`, the re-read listener and a TanStack read after a 5 s wait; in all three browsers, the steps that need no section (week link, sidebar link, Back, language switch, Log out, `signIn`, `insertText` against `maxlength`).

## Green on entry

| Test | Why it passes |
| --- | --- |
| TG1, TG2 (`project-fields/index.spec.tsx`) | `DescriptionField` already takes `numeric field-counter`. Not run against the old markup; its class list at `4afe1fd` had no `field-counter`, which both cases now expect |

`pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 805 files and 14842 tests passed; the same 3 lint warnings in untouched files. `node scripts/pattern-check.mjs --gate`: nothing to fix. Integration and browser tests were not run again: no production or browser file changed.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/test/answers-bff.ts` | 348783a7dc5dbe72dce5c49386f2ac40a336acf539983fde3cb186469a90b889 |
| `apps/web/src/test/your-reflection-harness.tsx` | d83c3e3907dd806710c730c04a72cb0ea4cfab40056e913d654e0504b2c1b694 |
| `apps/web/src/features/reflections/components/reflection-view/your-reflection.spec.tsx` | 1fe7c0405260e5a6f89ee78429951c4edc545afb83ad17bd1d18601e89650b0e |
| `apps/web/src/features/reflections/components/reflection-view/your-reflection-saving.spec.tsx` | ce1467e6abecf942ce408e34a3c6ab1ad2e81f6e3741c6dbe8a956889eb8fdf7 |
| `apps/web/src/features/reflections/components/reflection-view/week-review-gate.spec.tsx` | 48ab948266a9321c5a529b09463940b162f926b3ec9020b11f3006090dceb90c |
| `apps/web/src/features/reflections/utils/answer-text.spec.ts` | bd2e5d2f685f1854508cbc8370fcc39744901ff255bd9e9830bd1002d6021ccf |
| `apps/web/src/features/reflections/utils/answers-autosave.spec.ts` | 08f07bb61d65ce6fdea65656d9cdc1edca716bb530bfdba56564d2caff9b550d |
| `apps/web/src/features/reflections/schemas/save-answers-body-schema.spec.ts` | 0765173f10628eec97a4566d9d8373154254196f7b99a43f4229eed32f617c22 |
| `apps/web/src/features/auth/hooks/use-log-out.spec.tsx` | 6db90e33239aa435d3e14c1b34f1c268bee70b34ce942413f006e47b1e3eb72a |
| `apps/web/src/lib/utils/running-saves.spec.ts` | 711ea6f56993d2196ebb30b552404d113614a68db30e27c2a16a30fe3cc62736 |
| `apps/web/src/lib/api/get-week-answers.spec.ts` | a1ebab5716b5585ec6dcc11633cd9ec1227b51c632315a0f97448133be243b93 |
| `apps/web/src/lib/api/save-week-answers.spec.ts` | 36e1d2d6482cb410240c54ca4a593a8fc77e190bf3313befedb4b41bc8d023df |
| `apps/web/src/app/api/reflections/weeks/[week]/answers/route.spec.ts` | 8216784e77ea743073ec493a5b9d5babf36c76156b4f03ecc483ab59740fcbf0 |
| `apps/web/e2e/reflection-answers.browser-spec.ts` | 40bcd265f99b948717043aa94a0a1cfa60f8ef51c83fbd8ce401445c79a7e301 |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | a7a695222121eb8da2a98d586517170c8d4f38c36f9a725fea3b26f7889e14b5 |
| `apps/web/e2e/sign-up.ts` | b21a74a122b25c97321bf9f473c9e739cef9e205e76b77dd4e3e009a34a4fa8d |
| `apps/web/src/features/projects/components/project-fields/index.spec.tsx` | a38e06df8836920170a4a94a0e24eae281d95c107c4fd0960ba2a6ba9b8b0fef |
