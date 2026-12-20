---
artifact_type: review
story: US-06-09-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-20T01:14:35Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-web/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/tests.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-web/implementation.md, version: 7 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-09-web — Review

## Verdict

PASS: every check passes, every AC has a passing test, and F4 is resolved (`pattern-check 732b43a`
prints nothing); F3, F5 and F6 are non-blocking.

## Rerun (implementation v7)

| Previous finding | Status |
| --- | --- |
| F4 (blocking, §8) | resolved: `Guard`, `Swap` in `features/focus/types.ts`; `guardWith`, `isHeldBlock` moved unchanged to `features/focus/utils/create-guard.ts` (pure, no React) and imported by the hook |
| F3, F5 (low) | still open, unchanged, non-blocking |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached from the implementor's v7 run; web build executed): web 674 files, 12582 tests; api 166 files, 3718 tests; web lint 0 errors, 3 warnings, none in the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs 732b43a` | 0 | nothing found (13 files of `apps/web/src`); `--gate`: nothing found |
| Next.js docs cited by the plan | — | `01-app/02-guides/preserving-ui-state.md`, `01-app/01-getting-started/05-server-and-client-components.md` exist; the diff adds no Next.js API |
| SHA-256 of the 11 test files vs `tests.md` v6 | — | all 11 match; Test repairs: none; no skip/only |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `weekly-plan-create.spec.tsx` "carried draft" (banner en/uk, rows, no request, not held, Confirm `version: 0`), Expected, server render + hydration; `index.spec.tsx` carry read on Create only; `use-plan-form.spec.tsx`; `carried-rows-of`, `get-carry-forward`, `require-carry-forward` specs | yes |
| 2 | `weekly-plan-create.spec.tsx` "inactive Goals", "re-read of the untouched page-opened carried draft" (same version archived, newer version, renamed Goal/Project, equal read, hold end after undo / failed Confirm), "holds the page re-read"; `carried-equal.spec.ts`; `reread-carry.spec.ts`; `use-lost-focus.spec.tsx` | yes |
| 3 | `weekly-plan-create.spec.tsx` "Start from Empty Plan"; `use-weekly-plan-create.spec.tsx` pending `startEmpty`, double press | yes |
| 4 | `weekly-plan-create.spec.tsx` "Cancel and Carry Forward Last Plan", "Activity", "during a save", "plan of a later re-read" | yes |
| 5 | `weekly-plan-guard.spec.tsx` carried draft; `use-plan-form.spec.tsx` `onDirtyChange` | yes |
| 6 | `index.spec.tsx` Create only; `require-carry-forward.spec.ts` no week read; `weekly-plan-create.spec.tsx` re-read to `carried: null` | yes |
| 7 | `weekly-plan-create.spec.tsx` "when a read fails or comes back" (first-load failure, recovery, failure under Empty and after Cancel, Activity), "Empty state across re-reads"; `reread-carry.spec.ts`; `index.spec.tsx` one Load error, redirect | yes |
| NFR-005, NFR-006 | deferred manual checks (`tests.md`) | — |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | low | Readability | `lib/api/get-carry-forward.ts` `toCarry` | `weekStart` is read from `body` before `toRead(body)` has proven it an object; a `null` body throws and the outer `catch` returns `unexpectedFailure`, so the result is right but rests on the catch | optional: return `null` when `read` is `null` before reading `weekStart` |
| F5 | low | Readability | `hooks/use-weekly-plan-create.ts` render-time block (after `isArrival`) | `(isArrival \|\| (seen.wasHeld && !isHeld)) && (isArrival \|\| read)` packs arrival and hold end into one condition | optional: name `isHoldEnd = seen.wasHeld && !isHeld` and `shouldReread` so the two triggers of the Re-read table read as such |

| F6 | low | Patterns (08-file-roles.md, util row "tested without rendering") | `features/focus/utils/create-guard.ts` | the two moved helpers have no spec of their own; they are covered through `use-weekly-plan-create.spec.tsx` and `weekly-plan-create.spec.tsx` (hold, hold end, repeated dirty report) | optional, later: a `create-guard.spec.ts` for `guardWith` (same object when unchanged) and each `isHeldBlock` branch |

F3, F5 and F6 are non-blocking.

## Promote

- **M1** — `docs/architecture/module-map.md`, web `focus` row: insert before "; later Weekly Focus parts":
  "; on a Create week the gate also reads `GET /focus/plans/{week}/carry-forward` (`requireCarryForward`, `lib/api/get-carry-forward.ts`, `server-only`) and the source week's range through `GET /weeks/of`, and hands the outcome to `WeeklyPlanCreate` (`null` = failed); the block owns the carry Load error, keeps the latest successful read and redraws an untouched page-opened carried draft from a differing read (`rereadCarry`, `carriedEqual`), while an edited, saving or click-opened form holds the page re-read; a carried plan opens `PlanForm` with `opening` (rows from `carriedRowsOf`, inactive Goals refused, leave guard against the opening) under an info `Banner` naming week and version; Start from Empty Plan and Cancel → Empty with Carry Forward Last Plan; an Activity return reopens the carried draft of the latest read; nothing stored before Confirm (US-06-09-web, BR-021, D-06-19, D-06-32)".
- The anchored sentence is given instead of the full row because the row is about 6 kB long. The rest of the row does not change.
- Patterns: none. Checked against 01, 06, 07, 08, 09, 09a, 10, 10a, 12, 13: no break left (F4 resolved). Render-time `setState` in the hook is React's "adjust state when a prop changes" pattern, allowed by 01. The spec's open point (pattern 13: a create form holds the re-read; the untouched page-opened carried draft does not) is how this feature works, not a rule for another feature: it stays in the code and M1.

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks.
- `pattern-check --gate` (run by TEST_FIRST / IMPLEMENTATION) missed the §8 lines of review v3's F4 that the base-commit mode found. Harness follow-up, outside this story.
- `use-weekly-plan-create.ts` is the densest file of the story: the Re-read table runs in render through `seen` / `isSameCarry`, and the form reports dirty and Saving back through `onDirtyChange` / `onSavingChange`. The "Maximum update depth" loop the owner saw is fixed by `guardWith` returning the same object; no dedicated regression test (implementation.md, F6).
- Gate reads stay sequential (`plan.md` → Decisions); one more round-trip on a Create week.
