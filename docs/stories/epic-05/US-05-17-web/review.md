---
artifact_type: review
story: US-05-17-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T20:20:22Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-17-web — Review

## Verdict

PASS. All checks pass, every AC has a passing test, and the three blocking findings of
version 1 (F1 to F3) are resolved.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `types.ts`: `LockReason` and its JSDoc now sit above `/** The one banner a Delete dialog shows, or none. */ DeleteNotice`. Each doc sits on its own type |
| F2 | resolved | `contribution-row-restriction.tsx`: one `data-table-tags` span picks `FinalizedBadge` / `GoalStatusBadge` / `LockBadge` + `ContributionRestoreAction`. The JSDoc says Restore shows for an archived row only |
| F3 | resolved | `goal-table/index.tsx:4` and `goal-details.tsx:6`: the import is in the `@/components/ui` group. `goal-details` keeps that group's existing order, which was not alphabetical |
| F4 | note, kept | The implementor declined (optional). Still optional |

## Checks

Base `d118e07`. Run from the repo root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached). api 132 files / 3057 tests. web 601 files / 10881 tests. Lint: 0 errors. 3 warnings, none in a file of the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 21 files / 347 tests |
| `node scripts/pattern-check.mjs d118e07` | 0 | nothing found (19 files, 53 checked for comment width) |
| plan → Checks: `grep -rn "features/goals/components/goal-status-badge" apps/web/src` | 1 | no match |
| Test hashes vs `tests.md` | — | 34/35 match. `delete-contribution-dialog.spec.tsx` differs only by the recorded repair (`lockReason: 'other'` in `stateOf`). This is a technical change to the mock's shape and is accepted. The moved badge spec equals the old one except its `describe` title. The old pair was deleted as planned |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `is-editable-contribution.spec`, `contribution-restriction.spec`, `contribution-row-restriction.spec` (en/uk), `contribution-table.spec` (Completed: badge, no button; reopened: Edit + Delete), `contribution-delete-action.spec`, moved `goal-status-badge` spec | yes |
| AC-2 | `to-update-contribution-outcome.spec`, `patch-update-contribution.spec`, `edit-contribution-states.spec` (one alert, Completed text en/uk, fields disabled, values kept, Close focused, no toast; `goal_archived` keeps `lockedText`), `contribution-edit-strings.spec` | yes |
| AC-3 | `to-delete-contribution-outcome.spec`, `delete-remove-contribution.spec`, `delete-contribution-states.spec` (en/uk, one alert, confirm gone, Cancel focused, re-read, no toast, row stays; other codes keep `lockedText`), `contribution-delete-strings.spec` | yes |
| AC-4 | `contribution-restriction.spec` (four combinations), `contribution-row-restriction.spec`, `contribution-table.spec`, `restore-contribution/index.spec` (Restore Goal → Completed, no button, title focused) | yes |
| AC-5 | `lock-reason-of.spec`, `to-reloaded-row.spec`, `use-edit-contribution-reload.spec`, `edit-contribution-states.spec`, `delete-contribution-states.spec` (Completed-only re-read → Completed text; finalized + Completed → today's text) | yes |
| AC-6 | `lib/api/update-contribution.spec`, `delete-contribution.spec`, `list-contributions.spec` (exact `goal`; missing or non-boolean `completed` → `unexpected`), `app/api/contributions/[id]/route.spec`, `route.spec` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | note | Readability | `apps/web/src/features/contributions/hooks/use-delete-contribution-state.ts:108-111` | The joint branch `goal_completed \|\| not_deletable` tests `kind` a second time inside it | Optional: write two `else if` branches |

Boundaries, security and contract: OK. Errors are mapped by `code` and listed in `expected`
(pattern 07). No NestJS body reaches the browser, and no session or cookie changes. A lock shows
no toast (FR-049). `lib/api` stays `server-only`. `GoalStatusBadge` in `components/ui` imports
only `@/features/i18n` (§8). No Next.js API, file convention or config was added. One deviation
from the plan: `ReloadedRow.locked.row` is now a `ContributionListItem`. This is justified,
because `lockReasonOf` needs `weekFinalized`. The badge order follows D-05-25 / D-05-26.

## Promote

- **P1**: `apps/web/docs/patterns/09-styles.md`, the bullet that ends "the Finalized one
  `FinalizedBadge` (`common.finalized`). (US-05-04-web)". Append: "A Goal status badge is
  `GoalStatusBadge` (`components/ui/goal-status-badge/`, `status: 'active' | 'completed'`;
  Completed `badge-info` with the check icon), also as the reason of a Completed Goal's read-only
  Contribution row (D-05-25). (US-05-17-web)". Index: no new row.
- **P2**: `docs/architecture/module-map.md`, web features table, `contributions` row. Replace
  "Restore of an archived Goal or Project from a row;" with "Restore of an archived Goal or
  Project from a row; a row of a Completed Goal is read-only with the Completed status badge and
  no action, one badge per row in the D-05-26 order, and `goal_completed` on Edit or Delete locks
  the dialog with a text that names Reopen (D-05-16, D-05-25; `isEditableContribution`,
  `contributionRestriction`);". Set the epic column to `EPIC-04, 05`. Status stays `delivered`.

## For the human

- Deferred to the epic's verification pass: none (`tests.md` has no Deferred manual checks).
- To confirm at the gate: the `uk` copy of the two `completedText` keys (spec → Strings, A1), and
  the waiver of "mockup first" (C2).
- Owner actions still open: the design update (D-05-21 item 4) and the amendment of the product
  documents for D-05-16 (context.md → Drift). The mockup note "keeps Edit and Delete" now
  contradicts the code.
- Coverage note: in AC-3 "row stays", the re-read still finds the row deletable. The real case is
  covered only in parts. In that case the re-read row is Completed and its opener is gone. The
  table spec covers the row. The focus moving to the title through `onCloseFocus` is existing
  code.
- US-05-18-web and US-05-19-web reuse `isEditableContribution`, `contributionRestriction`,
  `lockReasonOf` and `ContributionRowRestriction`. The latest rows on Goal Details still carry no
  Goal flags (spec → Open points).
