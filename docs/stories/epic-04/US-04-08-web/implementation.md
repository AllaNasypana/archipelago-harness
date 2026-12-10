---
artifact_type: implementation_report
story: US-04-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T21:10:11Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T21:08:48Z, from: REVIEW, key: implementation_issues }
---

# US-04-08-web — Implementation

`F/` = `apps/web/src/features/contributions/`, `W/` = `apps/web/src/`. Plan numbers in brackets.

## Feedback addressed

| Finding | Change |
| ------- | ------ |
| F1 (blocking) | New pure util `F/utils/entry-message-values.ts` → `entryMessageValues(locale, { durationMinutes, date, goal: { name } }): { duration, date, goal }`. `contribution-delete-action.tsx` and `delete-contribution-dialog.tsx` call it; their `formatDuration` / `formatCalendarDate` imports are gone. `contribution-edit-action.tsx` untouched (outside the plan). Covered by the existing component specs (labels and dialog description, en/uk); no test added or changed. |
| N1–N4 | Non-blocking, left for the human as the review says. |

## Changes

| File                                                       | Change                                                                                                            | AC  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --- |
| `F/utils/to-delete-contribution-outcome.ts` [#2]           | `Map` code → outcome; other input → `unexpected`                                                                   | 4–7 |
| `F/utils/entry-message-values.ts` (review F1)              | `{duration, date, goal}` values of a message naming an entry                                                       | 1–2 |
| `F/requests/delete-remove-contribution.ts` [#3]           | `DELETE`, no body; `204` → `deleted`; `401` via `redirectIfEnded`; never rejects                                   | 3–7 |
| `W/lib/api/delete-contribution.ts` [#4]                   | Authenticated `DELETE`, `no-store`, timeout; `204` ok; `apiFailure` with eight codes, `fields: []`                 | 4–7 |
| `W/app/api/contributions/[id]/route.ts` [#5]              | `DELETE` under `withSameOrigin`: `204`, `sessionFailureResponse`, no context or throw → unexpected                 | 4–7 |
| `W/components/ui/button-variants.ts` [#6]                 | `destructive` variant; `shadow-sm` compound covers `default` and `destructive`                                     | 3   |
| `F/hooks/use-delete-contribution-state.ts` [#7]           | Dialog, row, notice, lock ref, mutation with `onSettled` invalidation, outcomes, `toReloadedRow`, opener, reset    | 2–7 |
| `F/hooks/use-delete-contribution.ts` [#8]                 | `use(Context)`; throws without the owner                                                                           | 1   |
| `F/components/delete-contribution-dialog.tsx` [#10]       | `ConfirmDialog`, `.consequence-list`, one `Banner` per notice, Cancel first, `destructive` confirm unless `locked` | 2–7 |
| `F/components/delete-contribution.tsx` [#11]              | Owner: context around `children`, dialog after                                                                     | 1–7 |
| `F/components/contribution-delete-action.tsx` [#12]       | `ghost icon` button named by duration, date, Goal; `null` unless editable                                          | 1   |
| `F/components/contribution-table.tsx` [#13]               | Delete after Edit in `.data-table-actions`                                                                         | 1   |
| `W/app/[locale]/(protected)/contributions/(list)/layout.tsx` [#15] | Gate child is `DeleteContribution` around the list                                                          | 1   |
| `W/features/i18n/messages/en.json`, `uk.json` [#16]       | `contributions.delete`, 13 keys                                                                                    | 1–7 |

`F/types.ts` [#1] and `F/index.ts` [#14] were final from TEST_FIRST. All stubs are filled. No generated file
edited. Next.js doc: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`.

## Deviations from the plan

- `F/utils/entry-message-values.ts` is not in the plan; added for review F1.
- Opener is a ref in the hook, not `useFormDialogState` (its `handleOpenChange` only opens).
- `onOpenChange(false)` is a no-op while busy, so Cancel calls it directly.
- A `useEffect` on `[notice, isBusy]` focuses Cancel when `notice === 'locked'` (Cancel is still disabled in the render that sets it).
- The request handles `401` itself (plan #2/#3); the util's `session_*` rows follow the spec table and are unused by it.

## Green run

After the F1 change:

| Command                                                          | Result                                                                                           |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm turbo run lint typecheck test --filter @archipelago/web`   | exit 0; 5/5 tasks; 548 files, 9566 passed, 0 failed                                              |
| `pnpm --filter @archipelago/web lint`                            | exit 0; 3 warnings, none in changed files (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `node scripts/pattern-check.mjs fac46a9`                         | exit 0; 17 files, 0 lines                                                                        |
| `pnpm exec prettier --check` (the three F1 files)                | clean                                                                                            |

Not re-run after F1 (no route, request or server file changed): `test:int` (round 1: 18 files, 319 passed), `build` (round 1: exit 0).

Manual check M-1 (320 px, keyboard): not made; needs a real browser, left for HUMAN_ACCEPTANCE.

## Test repairs

- `F/components/contribution-delete-action.spec.tsx`, `beforeEach`: `() => open.mockReset()` became a block body.
  Technical: the arrow returned the mock, which Vitest runs as a cleanup hook; it called `open()` with no
  arguments and the click test's `event.currentTarget` threw. No expectation changed.

## Notes for review

- `entryMessageValues` has no own spec: the review asked for none; both callers' specs assert the resulting text.
- Spec F1 kept: a `stale_write` re-read lacking the row because of the URL filter takes the silent deleted exit.
- The lock ref is released in `finally`, after the awaited re-read (AC-3); `isBusy` is the mutation's `isPending`.
- Activity reset drops an outcome of an earlier visit via a `visit` counter, as `use-goal-state`.
- Pattern 9a line for `destructive` is promoted at HUMAN_ACCEPTANCE.
