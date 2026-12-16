---
artifact_type: review
story: US-06-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-16T22:31:56Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
  - { path: docs/stories/epic-06/US-06-07-web/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/tests.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-07-web — Review

## Verdict

PASS. Every check passes, every AC has a passing test, and F4, F5 and F6 are fixed in the code.
No blocking finding is left. F3 is a choice for the owner.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files in Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web 665 files / 12306 tests, api 158 / 3599 passed; web lint 0 errors, 3 warnings, none in this story's files (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files / 379 tests passed |
| `node scripts/pattern-check.mjs a57a1cc` | 0 | nothing found (24 files changed, 39 checked) |
| Test hashes vs `tests.md` v3 | — | all 15 match; no other test file changed |

## AC coverage

Paths under `apps/web/src/features/focus/`; `WTG` = `components/week-tab-gate/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `utils/plan-change.spec.ts`; `utils/plan-rows-of.spec.ts`; `hooks/use-plan-form.spec.tsx` edit rows; `WTG/plan-form.spec.tsx`; `WTG/weekly-plan-edit.spec.tsx`; `WTG/edit-plan-button.spec.tsx`; `hooks/use-weekly-plan-edit.spec.tsx` (Cancel to the title on `null` Goals); `WTG/index.spec.tsx` week change drops the Edit / Create form | yes |
| AC-2 | `weekly-plan-edit.spec` save; `use-weekly-plan-edit.spec` saved; `requests/put-save-plan.spec.ts`; `lib/api/save-weekly-plan.spec.ts`; `utils/parse-save-plan-body.spec.ts`; `app/api/focus/plans/[week]/route.spec.ts` `PUT`; `use-plan-form.spec` and `plan-form.spec` saving freeze (create and edit) | yes |
| AC-3 | `plan-change.spec` order_only; `plan-form.spec` hint; `weekly-plan-edit.spec` order-only; `use-weekly-plan-edit.spec` same-version close | yes |
| AC-4 | `plan-rows-of.spec` `retained`; `use-plan-form.spec` retained / removed not offered; `plan-form.spec` retained badge and warning | yes |
| AC-5 | `src/hooks/use-stale-edit.spec.tsx` baseline, `onSubmitStart`; `use-weekly-plan-edit.spec` opened-version conflict, `open()` clean, late stale / saved; `weekly-plan-edit.spec` late 409 after hide; `use-plan-form.spec` lock, Save focus; `plan-form.spec` conflict | yes |
| AC-6 | `utils/plan-refusal-of.spec.ts`; `put-save-plan.spec`; `weekly-plan-edit.spec` refused, `null` re-read keeps the draft; `index.spec` `null` re-read; `use-plan-form.spec` toasts; `plan-form.spec` status lines | yes |
| AC-7 | `index.spec` eligible read for a plan, none for past / finalized, closed `null` one Load error; `weekly-plan-edit.spec` closed `null` | yes |
| Strings | `features/i18n/messages/plan-edit-strings.spec.ts` | yes |

## Findings

Previous round: F4 **resolved**, F5 **resolved**, F6 **resolved**. F3 is unchanged and non-blocking.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Patterns | `hooks/use-weekly-plan-edit.ts`; web-patterns §7 | §7 says an edit page keys its form by `version`. This inline block does not key its form. It locks the draft under the `Banner` instead, which the spec allows. | Promote P1, or leave §7 as it is. |

Checked in the diff:

- F4: `usePlanFormRow(row, isEdit, isDisabled, registerHandle)` returns `warning`. The refused
  text comes first, then the retained text, then `null`. `plan-form-row.tsx` renders
  `{warning ? <p id={refusedId}>…</p> : null}`, and `describedBy` uses `warning`.
- F5: `usePlanForm` returns `isStale`. `plan-form.tsx` has no local `isLocked` and no
  `edit?.isStale`. The rows, the Select and the `Banner` read `isStale`; `edit && isStale` only
  narrows the type for Reload.
- F6: `EditSession` is in `features/focus/types.ts`, and `pattern-check` prints nothing.

Test repairs: the six repairs in `implementation.md` are setup, mock and query-order changes, and
all 15 hashes match `tests.md` v3. The F4–F6 round changed no test file.

Owner's items, checked in the diff:

- 1: `key={view.weekStart}` is on both `WeeklyPlanCreate` and `WeeklyPlanEdit` (`WTG/index.tsx`).
- 2: `edit.onStale` calls `stale.onStale(opened.version)`, and `useStaleEdit` takes `baseline`.
- 4: the hook holds the Goals (`held`), and the gate renders the block even when Goals are `null`.
- 5: `open()` calls `onSubmitStart`, and `isLive()` makes a late outcome only re-read.
- 6: the field is `readOnly`, Remove has `keepFocus` and is `disabled`, the Select is `disabled`,
  `add` / `remove` / `change` return early, and the focus moves from Add a goal to Save.

Security: no change since v1. `PUT` is in `withSameOrigin`, the token is read server-side, and
`plan-refusals.ts` and `save-weekly-plan.ts` are `server-only`. The browser gets an empty `200`,
and nothing is logged.

Framework: `03-file-conventions/route.md` and `04-functions/use-router.md` (`refresh()` keeps
`useState`; `bfcacheId` is stable on a search-param change, which is why the week key is needed)
exist under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`.

## Promote

- **P1** (only if the owner accepts F3): in `apps/web/docs/patterns/07-bff-errors.md`, `409
  stale_write` bullet, after "…locks the dialog (Close only). (US-05-03-web)" insert: "An inline
  edit block on a read page (server-rendered prop) does not key its form either: on `409` it
  calls `useStaleEdit(version).onStale(openedVersion)` (`router.refresh()`) and keeps the opened
  draft locked under the conflict `Banner`; Reload closes the form to the read view. (US-06-07-web)".
  No new index line.
- **Module map**, web `focus` row (status `delivered`): before "; later Weekly Focus parts" insert
  "; on a plannable, non-finalized week with a plan the gate also reads the eligible Goals and
  renders `WeeklyPlanEdit` keyed by week (Load error while closed when that read fails). Edit Plan
  swaps the read view for the same `PlanForm` in edit mode (`edit` prop: rows from the opened
  version, unchanged / order-only / substantive, retained inactive Goals with a warning). Save
  sends `PUT /api/focus/plans/[week]` (`withSameOrigin`, `lib/api/save-weekly-plan.ts`, empty
  `200`) with the opened `version`, then `router.refresh()`, closes and focuses the page title;
  `409 stale_write` locks the draft under the conflict `Banner` judged against the opened version
  (US-06-07-web)".

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks
  (320 px edit form and conflict banner, → US-06-16-ops).
- `use-stale-edit.ts` is shared. `onStale(baseline?)` and the `onSubmitStart` that drops the toast
  check do not change other callers, which pass no baseline, and their specs are green.
- Accepted residual risk (spec → Open points): a conflict re-read that makes the week
  unplannable or the plan unreadable unmounts the edit block.
- The leave guard (FR-050) is US-06-08-web.
