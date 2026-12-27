---
artifact_type: implementation_report
story: US-08-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T19:22:50Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
---

# US-08-06-web - Implementation

The story is implemented; all its tests and the package checks pass. `tests.md` v2 updated the two
counter cases of `project-fields/index.spec.tsx` that version 1 of this report raised as
`test_gap`. No production or browser file changed since version 1.

## Changes

Paths under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/drop-control-characters.ts`, `form-fields.ts` | one home of the control-character rule | 1 |
| `lib/utils/running-saves.ts` | running saves, their 5 s / `pagehide` wait, "signing out" | 4, 6 |
| `FR/schemas/save-answers-body-schema.ts`, `utils/parse-save-answers-body.ts`, `server.ts` | the BFF body | 1, 2 |
| `FR/utils/answer-text.ts`, `answers-autosave.ts`, `week-answers-key.ts`, `focus-title-when-gone.ts` | entry rules, save states, query key, focus of a removed section | 1-7 |
| `FR/requests/get-week-answers.ts`, `put-week-answers.ts` | BFF calls, the save with `keepalive` | 2-4, 6 |
| `FR/hooks/use-opening.ts`, `use-week-answers.ts`, `use-answers-autosave.ts`, `use-your-reflection.ts` | opening, read, autosave, what the card shows | 2-7 |
| `FR/types.ts`, `constants.ts` | the story's types and constants | all |
| `RV/your-reflection.tsx`, `reflection-answers.tsx`, `answer-field.tsx`, `save-status.tsx`, `retry-save.tsx` | the card | 1-7 |
| `RV/week-review-gate.tsx` | `YourReflection` after both branches | 1, 5, 7 |
| `FR/components/reflection-load-error/index.tsx` | `inline` | 4 |
| `hooks/use-retry-button.ts` | optional `focusTarget` | 3 |
| `styles/components.css`, `components/ui/description-field/index.tsx` | `.field-counter` | 1 |
| `features/auth/hooks/use-log-out.ts`, `requests/post-sign-out.ts` | waits for the saves; `keepalive` | 6 |
| `lib/api/get-week-answers.ts`, `save-week-answers.ts`, `app/api/reflections/weeks/[week]/answers/route.ts` | adapters and BFF `GET` / `PUT` | 2-4 |
| `features/i18n/messages/en.json`, `uk.json` | the spec's strings (added by `TEST_FIRST`, unchanged) | 1-7 |

All stubs of `tests.md` are replaced.

## Deviations from the plan

- `WeekAnswers` and the hook and store types are in `FR/types.ts` (§8), not beside their code. So that
  `server.ts` still reaches no client file, `types.ts` takes `Locale` from `@/features/i18n/server`.
- `AUTOSAVE_DELAY_MS` added to `FR/constants.ts`.
- The 1 s timer is not cleared on leaving: a later `flush` finds nothing to send.

## Green run

On the current tree.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0 (replayed from cache); 805 of 805 files, 14842 tests passed, 0 failed; 3 lint warnings in untouched files |
| `pnpm --filter @archipelago/web test:int` | 23 files, 383 passed, 0 failed |
| `pnpm turbo run build --filter=@archipelago/web` | 3 of 3 tasks passed |
| `node scripts/pattern-check.mjs` and `--gate` | exit 0, nothing found |
| `pnpm format:check` | passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | exit 0, 435 passed (whole suite, Chromium, Firefox, WebKit) |

## Test repairs

None. No test file was edited.

## Notes for review

- `use-retry-button.ts` reads `focusTarget.current` when the effect runs, as
  `react-hooks/exhaustive-deps` asks: the heading is attached before Retry mounts.
- A save that finds the session gone leaves the store "saving": the page is being replaced.
- For the owner, unchanged from the plan: text waiting behind a running save is lost when the tab
  closes; Log out may wait 5 s.
- At acceptance (plan → Impact): the `reflections` row of the module map and Log out in
  web-patterns §11.
- Not checked here: real Safari (US-08-01-ops).
