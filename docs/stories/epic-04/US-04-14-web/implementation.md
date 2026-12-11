---
artifact_type: implementation_report
story: US-04-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T08:51:03Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-11T08:49:54Z, from: REVIEW, key: implementation_issues }
---

# US-04-14-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/contributions/`.

## Changes

| File                                                                     | Change                                                                                                                  | AC      |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------- |
| `lib/api/list-contributions.ts`                                          | `project.id` required and kept by `toRow`; doc comment fixed                                                            | 2, 3, 4 |
| `F/requests/get-contribution-list-page.ts`                               | guard also requires string `project.id`                                                                                 | 2, 3, 4 |
| `F/types.ts`                                                             | stub types kept; added `RestoreRow` (used by the hook and `RestoreContributionValue`)                                   | 1-6     |
| `F/utils/contribution-restriction.ts`                                    | finalized, both, project, goal, null                                                                                    | 1, 2, 6 |
| `F/requests/post-restore-goal.ts`, `post-restore-project.ts`             | POST restore, outcomes as values; goal `409 project_archived`; `401` via `redirectIfEnded`                              | 3-5     |
| `F/hooks/use-restore-contribution-state.ts`                              | owner state: sync lock, `visit`, 3 invalidations, `useTransition` + `router.refresh()`, edge effect, toasts, focus      | 3-5     |
| `F/hooks/use-restore-contribution.ts`                                    | `use(context)`, throws outside the owner                                                                                | 3       |
| `F/components/restore-contribution.tsx`                                  | owner provides the context                                                                                              | 3       |
| `F/components/contribution-restore-action.tsx`                           | outline `sm` button, `isLoading keepFocus` on own `rowId` + `target`, other pending `disabled keepFocus`, click ignored | 1-3     |
| `F/components/contribution-row-restriction.tsx`                          | hook-free tags line: badge + Restore button unless finalized                                                            | 1, 2, 6 |
| `F/components/contribution-table.tsx`                                    | inline Finalized badge replaced by `ContributionRowRestriction`                                                         | 1, 2, 6 |
| `F/index.ts`; `app/[locale]/(protected)/contributions/(list)/layout.tsx` | export; `RestoreContribution` wraps `ContributionList` inside `DeleteContribution`; doc comment                         | 3       |
| `features/i18n/messages/en.json`, `uk.json`                              | 8 keys `contributions.list.restriction.*` (inserted, no reformat)                                                       | 1-4     |

Stubs of `tests.md` are all filled; none left.

## Deviations from the plan

- Edge focus (spec Behavior step 5): after `restored` and `project_archived` the focus goes to
  the page title without the `isConnected` check. The edge can run before the re-read rows
  render, so the clicked button is still connected and unmounts later, leaving focus on `body`.
  Both outcomes always replace the button (restored entity; goal → Restore Project). Only
  `unexpected` keeps the `isConnected` rule (AC-3, AC-4, pattern 9a).
- `RestoreRow` added to `types.ts` (pattern-check §8: no type outside `types.ts`).
- The action also ignores a click while any Restore is pending (`keepFocus` leaves the button
  clickable), as the spec's "click ignored" and the action spec require.

## Green run

| Command                                    | Result                                                   |
| ------------------------------------------ | -------------------------------------------------------- |
| `pnpm --filter @archipelago/web test`      | exit 0; 557 files, 9730 passed, 0 failed (v2 rerun)      |
| `pnpm --filter @archipelago/web typecheck` | exit 0 (v2 rerun)                                        |
| `pnpm --filter @archipelago/web lint`      | exit 0; 3 warnings, none in my files (v2 rerun)          |
| `pnpm --filter @archipelago/web test:int`  | exit 0; 18 files, 319 passed (incl. `route.int-spec.ts`) |
| `pnpm --filter @archipelago/web build`     | exit 0                                                   |
| `pnpm format:check`                        | exit 0                                                   |
| `node scripts/pattern-check.mjs`           | nothing found (v2 rerun)                                 |

Lint warnings (pre-existing, untouched): `components/ui/priority-field.tsx:37`,
`features/goals/components/edit-goal.spec.tsx:41`, `features/projects/components/edit-project.spec.tsx:36`.

## Test repairs

| File                                                | Change                                                                                        | Why technical                                                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `F/components/contribution-restore-action.spec.tsx` | `beforeEach(() => restore.mockReset())` became a block body                                   | the arrow returned the mock, which Vitest runs as teardown with no args, calling `restore` with no event |
| `F/hooks/use-restore-contribution-state.spec.tsx`   | held `invalidateQueries` mock kept only the last resolver; now collects all and resolves them | mock's shape: 3 invalidations run, one resolver could not finish the others; expectations unchanged      |

## Notes for review

- Manual check of `tests.md` (keyboard, focus after success, 320 px): not made here, no browser;
  stays **not met** for HUMAN_ACCEPTANCE (browsers: US-04-15-ops).
- `ContributionRowRestriction` reads `getMessages(locale)` like `ContributionTable` (hook-free);
  only the action uses `useI18n`.
- Pattern-check: no exception used. `badge-neutral whitespace-nowrap` set lives only in `contribution-row-restriction.tsx`.
- The edge focus rule (Deviations) is the one departure from the spec text.

## Feedback addressed

- F1: `project_archived` now moves focus to the page title like `restored`; `isConnected` only
  for `unexpected` (hook edge effect; Deviations updated).
- F2: `module-map.md` row removed from Changes; it is untouched (review P1 carries it).
- F3, F4: non-blocking, no change.
- v2 reran `test`, `typecheck`, `lint`, pattern-check; `test:int`, `build`, `format:check` are
  from v1 (only the hook changed; `prettier --check` on it passes).
