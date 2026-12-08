---
artifact_type: implementation_report
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T22:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
---

# US-04-21-web — Implementation

## Changes

Paths under `apps/web/src/`. No new file.

| File                                             | Change                                                                                                                      | AC         |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `features/i18n/messages/en.json`, `uk.json`      | `errors.goal_deadline_before_today`                                                                                         | AC-4       |
| `features/goals/utils/to-create-goal-outcome.ts` | the code joins the `field_errors` branch                                                                                    | AC-4       |
| `features/goals/utils/to-update-goal-outcome.ts` | same; `stale_write` stays `stale`                                                                                           | AC-4       |
| `hooks/use-date-picker.ts`                       | returns `earliest` (value if before `min`, else `lowest`); internal `openDay` (min's day when the value is before it); clamps and auto-focus use them | AC-2, AC-6 |
| `components/ui/date-picker.tsx`                  | passes `earliest`; `min` doc comment                                                                                        | AC-2       |
| `components/ui/date-picker-calendar.tsx`         | prop `earliest`; `startMonth` from it; `disabled` still `before lowest`                                                     | AC-1, AC-2 |
| `components/ui/date-picker-caption.tsx`          | `earliest` replaces `lowest` (Previous limit, Select clamps)                                                                | AC-2       |
| `features/goals/components/goal-fields.tsx`      | Deadline `DatePicker` gets `min={today}`                                                                                    | AC-1       |
| `lib/api/create-goal.ts`, `update-goal.ts`       | `[422, 'goal_deadline_before_today']` expected; failure gets `fieldErrors.deadline`                                         | AC-4       |

AC-3 and AC-5 need no code (existing Clear; layout classes kept).

## Deviations from the plan

None.

## Green run

All from `apps/web`.

| Command                                     | Result                                      |
| ------------------------------------------- | ------------------------------------------- |
| `pnpm exec vitest run` (whole package)      | exit 0; 426 files, 7539 passed, 0 failed    |
| `pnpm lint`                                 | exit 0; 0 errors, 3 warnings (pre-existing, none in changed files) |
| `pnpm typecheck`                            | exit 0                                      |
| `pnpm exec prettier --write` on changed non-spec files; `--check` on repaired specs | clean |

Not run: `test:int` (needs DB and `apps/web/.env`), `pnpm build`, M1.

## Test repairs

| File                                                                              | What changed                                                                                                          | Why technical                                                                                                                  |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `features/goals/components/create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx`  | `DAY.uk` regex `${day} червня 2026` -> `(^\|\D)${day} червня 2026`                                                    | Selector: unanchored, so "9 червня 2026" also matched the 19th and 29th and `findByRole` found several buttons (the `en` form already cannot clash). Same day, same expectation. |

## Notes for review

- M1 (320 px screenshots, `en`/`uk`) is `not met`: no browser here; the human makes it at HUMAN_ACCEPTANCE.
- The 422 `fieldErrors` block is written twice (create and update adapters), like the existing `goal_name_taken` block; no third use, so not extracted.
- Pattern self-check: no new class set, no type outside `types.ts`, no new import past an `index.ts`, no `useMemo`/`useCallback`.
