---
artifact_type: review
story: US-04-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T08:53:16Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-14-web — Review

Paths under `apps/web/src/`; `F/` = `features/contributions/`.

## Verdict

PASS. Every check passes, every AC has a passing test, and the v1 blocking finding is resolved.
The manual keyboard / 320 px check is left for the human at acceptance.

## Previous findings (v1)

| #   | Status   | How                                                                                                                       |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `F/hooks/use-restore-contribution-state.ts:110-111`: `project_archived` now moves the focus to the title, like `restored` |
| F2  | resolved | `implementation.md` Changes no longer lists `module-map.md`; the file is untouched (P1 carries it)                        |

## Checks

| Command                                          | Exit | Result                                                        |
| ------------------------------------------------ | ---- | ------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                     |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                     |
| `pnpm format:check`                              | 0    | all files formatted                                           |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 2865, web 9730 tests (557 files)             |
| lint warnings                                    | —    | 3, all pre-existing, none in the diff                         |
| `pnpm --filter @archipelago/web test:int`        | 0    | 18 files, 319 tests (incl. contributions `route.int-spec.ts`) |
| `node scripts/pattern-check.mjs f701735`         | 0    | nothing found (16 files)                                      |
| plan grep `badge-neutral whitespace-nowrap`      | 0    | one hit, `F/components/contribution-row-restriction.tsx:27`   |

## AC coverage

Spec files under `F/`: R = `utils/contribution-restriction.spec.ts`, RR =
`components/contribution-row-restriction.spec.tsx`, T = `components/contribution-table.spec.tsx`,
A = `components/contribution-restore-action.spec.tsx`, L = `components/restore-contribution.spec.tsx`
(live), H = `hooks/use-restore-contribution-state.spec.tsx`, Q = `requests/post-restore-*.spec.ts`.

| AC     | Test                                                                                    | Passing       |
| ------ | --------------------------------------------------------------------------------------- | ------------- |
| AC-1   | R, RR, T (Restore block, narrowed Edit/Delete cases), A (names en/uk)                   | yes           |
| AC-2   | R, RR, T; L "Restore Project first, then Restore Goal", "updates every row of it"       | yes           |
| AC-3   | H (lock, 3 keys, pending to refresh end, no toast, title focus, already restored); L; Q | yes           |
| AC-4   | H failures block, focus cases; L warning / destructive toasts; Q (409)                  | yes           |
| AC-5   | H three session codes; Q 401 ×4                                                         | yes           |
| AC-6   | R (finalized wins); T "keeps only the Finalized badge"; L "finalized row stays"         | yes           |
| Manual | keyboard, focus, 320 px (`tests.md`)                                                    | not made (F3) |

Test repairs: 20 of the 22 files in `tests.md` match their SHA-256. The two that differ,
`F/components/contribution-restore-action.spec.tsx` (`beforeEach` block body) and
`F/hooks/use-restore-contribution-state.spec.tsx` (held-invalidation mock that collects every
resolver, ~l.138), are listed under `implementation.md` → Test repairs. Both are untracked, so
there is no base to diff against. Neither file has changed since the v1 review (mtime 08:25Z and
08:26Z). The repaired case still asserts that `pending` is set and that `refresh` is not called
before the invalidations finish. Both repairs are technical; no expectation changed.

## Findings

| #   | Severity     | Part         | File:line                                      | Finding                                                                                                                                                                                                                                                                                                                                    | Fix                                                                                                           |
| --- | ------------ | ------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| F3  | non-blocking | Manual check | `tests.md` Manual                              | Not met, no evidence. Automated tests cover AC-1, 3, 6                                                                                                                                                                                                                                                                                     | Human, Before accepting                                                                                       |
| F4  | non-blocking | Design       | `use-restore-contribution-state.ts:110`        | For `restored` and `project_archived`, the focus goes to the title without the `isConnected` check (spec Behavior step 5). This matches AC-3 / AC-4, since both outcomes always replace the button. It is justified under `implementation.md` → Deviations                                                                                 | None                                                                                                          |
| F5  | non-blocking | Tests        | `use-restore-contribution-state.spec.tsx` ~280 | "moves the focus to the page title when the clicked button is gone" removes the button before `end()`, so it also passed with the v1 code. No automated test tells the F1 fix apart. The gap shows only when the edge runs before the rows re-render. AC-4 is still covered by a passing test, and manual step 2 below exercises this path | Optional, later: add a `project_archived` case that keeps the button connected and expects focus on the title |

Reviewed without finding:

- Business rules stay in NestJS.
- The requests reach only the delivered same-origin BFF routes. They send no body, never reject or log, and map `401` only through `useSessionEndedRedirect` (pattern 7).
- No tokens, IDs or names are logged.
- Types are in `types.ts` (§8).
- `ContributionRowRestriction` is hook-free; the action has `useI18n` plus the context hook (§8).
- No class set is copied, and the badge set has one home (§9).
- Buttons use `isLoading keepFocus` / `disabled keepFocus`, and the click is ignored while pending.
- The `aria-label` starts with the visible label (§9a).
- Every string comes from `en` + `uk` through `formatMessage` (§10).
- No `useMemo` / `useCallback` (§1).
- `router.refresh()` runs in `useTransition` (§13; `next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`).
- `project.id` matches `ContributionProjectDto` (US-04-05-api).
- Scope is `apps/web` only.

## Promote

- **P1** — `docs/architecture/module-map.md`, `contributions` web row. Replace the trailing
  clause `; Restore: later EPIC-04 stories` with
  `; Restore from a row (`RestoreContribution`, a fourth owner inside `DeleteContribution`around the list; a row of an open week whose Goal or Project is archived shows "Goal archived" / "Project archived" / "Goal and project archived" and one outline Restore Project (first) or Restore Goal button in its tags line, named with the entry's Goal or Project; BFF`POST /api/projects/[id]/restore`or`/api/goals/[id]/restore`at once, no confirmation; the clicked button pending and other Restores`aria-disabled`until`['contributions']`, Goals List and Projects are invalidated and `router.refresh()`ends; no success toast, focus to the page title;`project_archived`warning toast, else`errors.unexpected`; a finalized row keeps only its Finalized badge)`.
  The rest of the row and the status `delivered` stay unchanged.

No pattern to promote. The owner-above-rows shape repeats `DeleteContribution` and pattern 5.
The focus rule is pattern 9a.

## For the human

**Before accepting** (manual check of `tests.md`, F3). On `/en/contributions`, with an archived
Goal row and an archived Project row in an open week:

1. Tab reaches the Goal link, then the Restore button. Enter and Space each restore.
2. After a success, the focus is on the page title and no toast shows.
3. Archive the Project in another tab, then Restore Goal. The "project was archived" warning
   toast shows and the focus is on the page title (F5).
4. At 320 px, the badge and the button wrap under the Goal name, with no horizontal page scroll.

Record notes and a screenshot at 320 px. The three-browser pass is US-04-15-ops (D-04-11).

What to look at:

- `use-restore-contribution-state.ts`: the edge effect and the `visit` / lock refs mirror `useGoalState`.
- `contribution-table.tsx`: the Finalized badge now renders through `ContributionRowRestriction`.

Residual risk: the edge can run before the rows re-render (F4, F5). Moving the focus straight to
the title covers both outcomes that replace the button. Only `unexpected` still depends on
`isConnected`, and there the button stays.
