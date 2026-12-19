---
artifact_type: review
story: US-06-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T23:14:19Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
verdict: PASS
---

# US-06-08-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, the diff follows spec and plan, no blocking finding.

## Checks

Base `9e2719f`; logs in the session scratchpad.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | services up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web 668 test files passed, api 166; lint 0 errors, 3 warnings, none in a file of the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs 9e2719f` | 0 | nothing found (16 files checked for comment width) |

## AC coverage

Paths under `apps/web/src/features/focus/`; G = `components/week-tab-gate/weekly-plan-guard.spec.tsx`.

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | G: Create and Edit (number, order only) ask on a link, Stay keeps, Discard closes and pushes once, draft gone on reopen; Back opens the dialog; tab and Previous week held; `use-week-calendar.spec.tsx` (calendar); `use-plan-form.spec.tsx` arming; sidebar, language, Log out by the existing shared specs (spec → Tests) | yes |
| AC-2 | G "prevents beforeunload for a changed draft and not after Cancel" | yes |
| AC-3 | G Cancel, untouched Create, row added and removed, Goal removed and added back, D-02-25 for create and edit; `use-plan-form.spec.tsx` `leave` awaited before `onCancel`, `onConfirmed`, `onPlanExists`, `edit.onSaved` | yes |
| AC-4 | G "returns the focus to the control that started the exit after Stay"; initial focus, Esc / outside by `unsaved-changes-dialog/index.spec.tsx`; Back → title by `use-leave-guard-state.spec.tsx` | yes |
| AC-5 | G conflict before and after the re-read (opened version), Reload asks nothing; `use-plan-form.spec.tsx` Reload awaits `leave`, stale keeps the guard; `use-weekly-plan-edit.spec.tsx` `remarkSentinel` after the conflict re-read | yes |
| AC-6 | G pending save, `goals_refused`, `week_refused`, `failed` still ask; sentinel remark in `use-weekly-plan-create.spec.tsx`, `use-weekly-plan-edit.spec.tsx` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Patterns | `hooks/use-weekly-plan-edit.ts` remark effect | The page edit form keeps the sentinel through `409 stale_write` and calls `remarkSentinel()` instead of `dropSentinel()` — against `08-file-roles.md` §8's page-form sentence. Named and justified in spec → Design (re-read is `router.refresh()`, draft kept per C2) and plan → Patterns; approved at SPEC_REVIEW. | Promote P1 so the rule matches. |
| F2 | non-blocking | Test repairs | `hooks/use-plan-form.spec.tsx`, `plan-form.spec.tsx`, `weekly-plan-edit.spec.tsx` | Counts in implementation.md → Test repairs are short: `plan-form.spec.tsx` has 6 `waitFor` hunks (row says 5), `weekly-plan-edit.spec.tsx` 4 Cancel + 1 Reload (says 3 + 1), `use-plan-form.spec.tsx` 4 guard wrappers (names 3; the "while a save is pending" helper is unnamed). Ruled recorded: each extra hunk is the listed kind in a listed file, and none changes an expectation, count or case. Hashes of `use-plan-form.spec.tsx`, `use-weekly-plan-create.spec.tsx`, `weekly-plan-guard.spec.tsx` differ from tests.md; the harness snapshot keeps hashes only, so the TEST_FIRST content is not recoverable and the two untracked files could not be diffed. Checked instead: case counts match the red run (guard 21, new `usePlanForm` describe 9 = 7 red + 2 green on entry, create spec 2) and the only differences named (`afterEach` resolving `reading`, braced `beforeEach`) are teardown / setup. | None for this story; list every hunk next time. |
| F3 | non-blocking | Correctness | G, conflict | AC-5 "the re-read brings a newer version (warning stays)" has no direct link-asks assertion; it holds by code (`edit.current` is the opened version, `use-weekly-plan-edit.ts`), and the Reload test lands v3 with the guard armed. | Optional: add the newer-version branch to the conflict test in a later story. |

Other parts hold: after a save the form stays mounted and dirty until the re-read lands, but the guard object is built once (`useState` in `use-leave-guard-state.ts`), so `useUnsavedChangesGuard` does not re-arm after `leave()` (AC-3 c); §8 (logic in hooks, `onDiscard` in `types.ts`, UI files only pass props), §9 (no class or token added), §1 (edge effects with refs, no manual memo), §10a, §12 (real provider in component specs, `fakeLeaveGuard` in hook specs), §13 (own exits `await leave()` before refresh). No string, BFF, request or session change; no security surface touched. Next.js doc paths cited in the plan exist (`use-router.md`, `preserving-ui-state.md`); no new Next.js API.

## Promote

- **P1** — `apps/web/docs/patterns/08-file-roles.md`, the leave-guard paragraph (line 51): replace "A dialog whose re-read is `router.refresh()` keeps the sentinel instead and calls `remarkSentinel()` when the re-read ends, because the refresh strips the marker from the history entry. (US-05-03-web)" with "A form, on a page or in a dialog, whose re-read is `router.refresh()` keeps the sentinel instead and calls `remarkSentinel()` when the re-read ends, because the refresh strips the marker from the history entry. (US-05-03-web, US-06-08-web)". Index line unchanged.
- **Module map** — `docs/architecture/module-map.md`, web `focus` row (status `delivered`): insert before "; later Weekly Focus parts": "; `PlanForm` (Create and Edit) arms the shared leave guard while its draft differs from what it opened with (Create: any row; Edit: `planChangeOf` not `unchanged`), lets it go (`leave()`) before Cancel, Reload Current Plan and a stored save, keeps it through a pending save, refusals and the conflict; Discard closes the form through `onDiscard`; the owner hooks call `remarkSentinel()` when a page re-read ends (US-06-08-web, D-02-23, D-02-24, D-02-25)".

## For the human

- Look at `hooks/use-plan-form.ts` (arming and the awaited `leave()` calls) and the two remark effects in `use-weekly-plan-create.ts` / `use-weekly-plan-edit.ts`.
- Residual risk (spec → Open points, D-02-26): Back during a pending focus re-read asks, but Next may drop that refresh.
- US-06-09-web changes Create's "changed" to compare with the carried rows.
- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
