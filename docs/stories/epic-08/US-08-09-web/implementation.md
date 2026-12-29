---
artifact_type: implementation_report
story: US-08-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T23:14:23Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-27T23:11:35Z, from: REVIEW, key: implementation_issues }
---

# US-08-09-web — Implementation

A pending week has Finalize Week with its dialog; a finalized week is a banner, the review and the answers as text. All stubs of `tests.md` are gone.

## Feedback addressed

- **F1 (AC-6), fixed.** `FR/hooks/use-finalize-week.ts`, `judge`: `finalization.confirm()` now runs whenever `isFinalized`, just before `readAgain()`, so no earlier read can leave the answers marked as read. Nothing else in the code changed.
  Reproduced first with a temporary component spec, since removed: `204`, window focus, then a failed answers read. Two cases failed before the fix and pass after it: the focus read answered before the page re-read ended, and answered after the answers read had failed.
- **F2 (non-blocking), not changed.** The review allows accepting it.

## Changes

Paths under `apps/web/src`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-week-review.ts` | `timeZone`, `finalizedAt`, `reviewVersion`; no string version → `unexpected` | 1, 3, 4 |
| `lib/api/finalize-week.ts`, `app/api/reflections/weeks/[week]/finalize/route.ts` | new: api call; `POST` under `withSameOrigin` | 3, 5 |
| `FR/schemas/finalize-week-body-schema.ts`, `FR/utils/parse-finalize-week-body.ts`, `FR/server.ts` | BFF body | 3 |
| `FR/utils/finalize-state.ts`, `FR/requests/post-finalize-week.ts`, `FR/types.ts` | row state, browser call, types | 1, 3, 5 |
| `FR/hooks/use-week-answers.ts`, `use-your-reflection.ts` | read a finalized week too; hold, confirm, release; unread answers | 3–7 |
| `FR/hooks/use-finalize-week.ts` | new: confirmation, call, re-read, outcome, focus | 1–3, 5, 6 |
| `RV/finalize-week.tsx`, `finalize-dialog.tsx`, `final-answer.tsx`, `finalized-banner.tsx` | new: row, dialog, answer as text, page banner | 1–5 |
| `RV/reflection-answers.tsx`, `your-reflection.tsx`, `week-review-gate.tsx`, `answer-field.tsx` | text mode, locked banner title, row and banner placed, focus to title | 1, 4, 7 |
| `FR/utils/focus-title-when-gone.ts` | accepts `null`, as a `div` ref requires | 4 |
| `features/i18n/messages/en.json`, `uk.json` | new text of `answers.finalizedDescription` | 7 |

## Deviations from the plan

- `finalizeWeek` takes `FinalizeWeekData['body']` of the generated client, not `FinalizeWeekBody`: `lib` imports no feature (§8).
- The dialog's "locked" heading and list are wrapped in `.field-group`.

## Green run

Version 2, run after the last edit unless said.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 5/5 tasks; 812 files, 14994 tests passed; lint 0 errors, 3 warnings, none on lines of this story |
| `pnpm --filter @archipelago/web test:int` | 23 files, 383 passed |
| `pnpm turbo run build --filter=@archipelago/web` | version 1 only, not run again: 3/3 tasks; the finalize route is listed |
| `pnpm format:check` | passed |
| `node scripts/pattern-check.mjs` (and `--gate`) | nothing found |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (Chromium, Firefox, WebKit; dev server already running) | version 1 only, not run again in full: 480 passed, 8.1 min; the six marks on `sign-up-failure.browser-spec.ts` AC-4 are its expected failures |
| `caffeinate -d -u pnpm --filter @archipelago/web exec playwright test reflection-finalize.browser-spec.ts` | 9 passed (three browsers) |

## Test repairs

All from version 1; no test file changed in version 2.

| File | What changed | Why it is technical |
| --- | --- | --- |
| `test/finalize-week-harness.tsx` | `elsewhere()` finds the button by text, not by role and name | under an open dialog the button itself gets `aria-hidden` (the Toaster's live region makes Radix hide siblings one by one), so it has no accessible name: the query could not reach it |
| `test/finalize-week-harness.tsx` | teardown: one `tick` between `bff.releaseAll()` and ending the refreshes | a released call started its refresh after they were ended; the never-ended transition kept React pending in the following tests (10 failed in the file, passed alone) |
| `e2e/reflection-finalize.browser-spec.ts` | the Tab that wraps from confirm to Cancel is `Tab` in every browser (was `Alt+Tab` in WebKit) | the wrap is the dialog's handler, which ignores a Tab with Alt; spec → Accessibility says Tab; the expected focus is unchanged |

## Notes for review

- **No permanent test covers F1**: adding a case is not a test repair, so the suite would not catch the condition being narrowed again. The case would sit beside `never shows answers not read again as final (AC-6)` in `finalized-week.spec.tsx`: a window focus between `confirm()` and `reread()`, then a failed `GET`.
- A focus during the answers read itself starts no second read: `usePageReread` invalidates with `cancelRefetch: false`.
- WebKit, so probably Safari: **Option+Tab** from the last button of the dialog leaves the focus trap (focus goes to none of its buttons). `@radix-ui/react-focus-scope`, under the shared `ConfirmDialog`, ignores a Tab with Alt, so it applies to every confirmation; not changed here. For the Safari pass (US-08-01-ops) and the human.
- `useYourReflection` holds the section while finalizing: the status stays as before and the autosave gets no read; both arrive at `release()`.
- Not checked: real Safari, screen reader output.
