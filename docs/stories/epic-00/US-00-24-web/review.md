---
artifact_type: review
story: US-00-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T09:14:46Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-24-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, the diff follows the spec and plan, and there are no blocking findings. The real-browser landing still needs the human's keyboard pass (see "For the human").

## Checks

| Command                                          | Exit | Result                                                                                                                               |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                            |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                                                         |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 102 files passed, web 419 files passed; web lint 0 errors, 3 warnings in earlier files (none in this story's files) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 15 files, 287 tests passed                                                                                                           |

Test repairs: the SHA-256 of all 8 test files matches `tests.md`, so there were none.

## AC coverage

Paths under `apps/web/src/features/goals/`.

| AC   | Test                                                                                                                                                                                                                                                                                                          | Passing                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| AC-1 | `components/goal-clear-filters-link.spec.tsx` (link marks on a click or Enter, a modified click marks nothing, `scroll={false}`); `goal-filter-bar.spec.tsx` "Clear filters focus" (en/uk mark, modified click); `goal-list-filtered-empty.spec.tsx`; `hooks/use-goal-filters.spec.tsx` (Status focused once) | yes                           |
| AC-2 | `goal-filter-bar.spec.tsx`: after the clear, Status, then Project, then Priority; no Clear link; no `status`/`alert` role                                                                                                                                                                                     | yes                           |
| AC-3 | `use-goal-filters.spec.tsx` (Back href: no focus, mark gone); `use-no-goals-yet-focus.spec.tsx` (other href, second mount)                                                                                                                                                                                    | yes                           |
| AC-4 | `use-no-goals-yet-focus.spec.tsx`; `goal-list-empty-focus.spec.tsx`; `goal-list-empty.spec.tsx` (en/uk); `goal-clear-no-goals-yet.spec.tsx`                                                                                                                                                                   | yes (jsdom; ordering, see F1) |

## Findings

| #   | Severity     | Part        | File:line                                           | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Fix                                                                                                                                              |
| --- | ------------ | ----------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Correctness | `components/goal-clear-no-goals-yet.spec.tsx:19-41` | The transition spec (plan Decisions, spec Open points) does not test the risk it was written for. The bar's effect runs once, with the old href, before the mark is set. The bar is then removed without ever rendering `/en/goals`. A bar that re-renders with the new `useSearchParams` before the gate unmounts it is never exercised, so the test passes by construction. Whether the bar can take the mark before `useNoGoalsYetFocus` in AC-4 is still unproven. | Confirm in the real browser (Before accepting, step 3). If the focus stays on `body`, add plan change #7 (`lastGoalFilterFocus`) in a follow-up. |
| F2  | non-blocking | Correctness | `tests.md` → keyboard pass row                      | The real-browser landing and the Tab step into the list are left to a "manual, elsewhere" row (US-04-15-ops). It has no steps or evidence here, so per the Manual checks contract it is not made. Automated tests cover the same ACs.                                                                                                                                                                                                                                  | The human does it at HUMAN_ACCEPTANCE (Before accepting).                                                                                        |

Patterns checked: 01 (no memo hooks; the only effect is `useMountEffect` in a hook), 04 (Clear stays a `Link` with `scroll={false}`; the URL is the only source), 06 (no change to the page or its Suspense), 08 (the link's one-line guarded `onClick` matches `PillLink`; the effect is in a hook; an inline props literal has precedent in `features/`), 09 (no new class set), 09a (`focusPageTitle()` is reused, no `tabindex`), 12 (queries by role and name). Framework: `Link` `scroll` is in `next/dist/docs/01-app/03-api-reference/02-components/link.md` → `scroll` and is not deprecated. Security: no BFF, session, string or data change. Scope: only `features/goals` files, as planned.

## Promote

- **P1** — `apps/web/docs/patterns/04-url-filters.md`, after the bullet "A list read on the server (no TanStack Query) changes its filter with `Link`s…". Insert:

  > - Clear filters removes itself, so after it the focus moves to the first filter control of the bar (Status on the Goals List). When the cleared page has no bar (no item in the Workspace), the focus moves to the page title (`focusPageTitle()`). Clear is a `Link` with `scroll={false}` that marks the target on a plain click (not on a modified click, as `PillLink` does). The mark is taken once, only for the cleared `href`, so Back moves no focus. (US-00-24-web, D-03-48)

  Index line in `web-patterns.md` row 04: no change (the summary still holds).

- Module map: no change. The `goals` web row describes pages and filters, not focus details.

## For the human

**Before accepting** (the keyboard pass, not recorded in `tests.md`; real browser, `pnpm dev`):

1. With Goals in the Workspace, open `/en/goals?status=active`. Tab to Clear filters in the bar and press Enter. The URL becomes `/en/goals`, the page does not jump, and the focus ring is on the Status select. Tab then goes to Project, Priority, then the list.
2. Open `/en/goals?view=archived` (or a filter with no result). Activate the Clear filters link in the empty block, once with the keyboard and once with the pointer. The focus lands on Status.
3. In a Workspace with no Goal, open `/en/goals?view=archived` and activate Clear filters. "No goals yet" shows and the focus is on the page title `h1`, not on `body` (F1).
4. After step 1, press Back. The earlier filters return and the focus is not moved to Status.
5. Cmd/Ctrl+click Clear filters. It opens a new tab, and the current tab's focus is unchanged.

Other items:

- Design README → Foundations → Filters gets the same rule as P1 (stories never write `docs/design/`; story Notes).
- Runbook GL-6 changes its expectation in US-04-15-ops (D-04-11).
- US-04-09-web moves the mark, `GoalClearFiltersLink` and the empty-page focus part to `src/hooks/` / shared code (D-04-15).
