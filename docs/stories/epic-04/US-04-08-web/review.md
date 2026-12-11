---
artifact_type: review
story: US-04-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T21:11:24Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-08-web — Review

`F/` = `apps/web/src/features/contributions/`.

## Verdict

PASS — every check passes, every AC has a passing test, and F1 of the previous round is resolved;
the remaining findings are non-blocking and go to the human.

## Previous round

| Finding | Status   | Evidence                                                                                                                                                                                         |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1      | resolved | `F/utils/entry-message-values.ts` (pure, one job) is used by `contribution-delete-action.tsx` and `delete-contribution-dialog.tsx`; neither imports `formatDuration` / `formatCalendarDate` now |

## Checks

| Command                                           | Exit | Result                                                   |
| ------------------------------------------------- | ---- | -------------------------------------------------------- |
| `pnpm db:up`                                      | 0    | postgres, mailpit up                                     |
| `pnpm --filter @archipelago/api prisma:generate`  | 0    | generated                                                |
| `pnpm --filter @archipelago/web prisma:generate`  | 0    | generated                                                |
| `pnpm format:check`                               | 0    | clean                                                    |
| `pnpm turbo run lint typecheck test build`        | 0    | 12/12 tasks; web 548, api 126 test files passed; note a  |
| `pnpm --filter @archipelago/web test:int`         | 0    | 18 files, 319 tests passed                               |
| `node scripts/pattern-check.mjs fac46a9`          | 0    | 17 files, 0 lines                                        |
| grep `.skip`/`.only`/`.todo`/`.fails` story specs | 1    | none                                                     |

a. Web lint: 3 warnings, none in the diff (`priority-field.tsx`, `edit-goal.spec.tsx`,
`edit-project.spec.tsx`).

Test hashes: 16 of 17 match `tests.md`. `contribution-delete-action.spec.tsx` differs (untracked):
its `beforeEach` has a block body (`open.mockReset();`), the repair recorded in
`implementation.md` → Test repairs. Technical; no expectation changed. No test file changed in
this round.

## AC coverage

Specs under `F/components/` unless a path is given; all passing.

| AC  | Test                                                                                                                                      | Passing       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | `contribution-delete-action.spec.tsx`, `contribution-table.spec.tsx`, `(list)/layout.spec.tsx`, `use-delete-contribution.spec.tsx`        | yes           |
| 2   | `delete-contribution.spec.tsx` (content en/uk, focus, Tab wrap, `aria-hidden`, return), `delete-contribution-dialog.spec.tsx`             | yes; M-1 open |
| 3   | `delete-contribution.spec.tsx` (pending, one request, busy through re-read), `button.spec.tsx`, `theme.spec.ts`                           | yes           |
| 4   | `delete-contribution.spec.tsx` (`204` / `404`: re-read, close, title focus, no toast)                                                     | yes           |
| 5   | `delete-contribution-states.spec.tsx` (three codes, api wins, close focus)                                                                | yes           |
| 6   | `delete-contribution-states.spec.tsx` (gone / locked / fresh / unchanged)                                                                 | yes           |
| 7   | `delete-contribution-states.spec.tsx`, outcome util, request, `lib/api/delete-contribution.spec.ts`, `route.spec.ts`, `route.int-spec.ts` | yes           |

## Findings

| #   | Severity     | Part        | File:line                                | Finding                                                                                                                    | Fix                                                                                  |
| --- | ------------ | ----------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| N1  | non-blocking | Readability | `contribution-delete-action.tsx`         | Repeats `contribution-edit-action.tsx` but for message key, icon and Edit's `open` gate (plan: mirror it)                  | Keep two files, or one `ContributionRowAction` (label key, icon, gate): human's call |
| N2  | non-blocking | Patterns    | `delete-contribution-dialog.tsx:11-15`   | Prop typed `ReturnType<typeof useDeleteContributionState>`: the render-only file depends on the hook's whole return        | Accept, or `DeleteContributionDialogProps` with the fields read (pattern 08)         |
| N3  | non-blocking | Correctness | `to-delete-contribution-outcome.ts`      | `session_*` rows unreachable: the request handles every `401` first; the spec table asks for them                         | None                                                                                 |
| N4  | non-blocking | Correctness | `tests.md` M-1                           | Manual check (320 px `en`/`uk`, keyboard pass) not made; AC-2 is covered by automated tests                               | Human makes it: For the human → Before accepting                                     |
| N5  | non-blocking | Readability | `contribution-edit-action.tsx`           | Still builds the same values inline (pre-story, outside the plan); `entryMessageValues` now exists for it                 | A later story touching Edit may switch to it                                         |

Clean (unchanged since round 1): BFF boundary (browser → `DELETE /api/contributions/[id]` →
`server-only` `lib/api`, token only via `getLiveAccessToken`, nothing logged); `withSameOrigin` and
`sessionFailureResponse` (patterns 11, 07); no body read, `id` encoded; outcomes by `code` (07);
local `ConfirmDialog` (03); throwing `use(Context)` hook (05); no memo hooks (01); `destructive`
only in `buttonVariants`, tokens with contrast pairs (09, 9a); `en` + `uk` (10); `DELETE` export
per `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`;
the new util is pure and in `utils/` (08); no generated file edited; scope inside `apps/web`.

## Promote

- **P1** — `apps/web/docs/patterns/09a-interactive-elements.md`, the `buttonVariants` paragraph,
  lines 15–16: replace "`variant` is `default` (primary fill), `outline`, `ghost` or `danger`
  (destructive text action);" (the text breaks across the two lines) with "`variant` is `default`
  (primary fill), `outline`, `ghost`, `danger` (destructive text action) or `destructive` (filled,
  white on `--destructive`, `--destructive-active` on hover and press, with the trash icon: the
  confirm of an action that removes data; Archive keeps `default`; D-04-05, US-04-08-web);".
  Index line unchanged.
- **Module map** — `docs/architecture/module-map.md`, web `contributions` row (status `delivered`,
  epic column unchanged): replace the closing "; Delete, Restore: later EPIC-04 stories" with
  "; Delete Contribution (`DeleteContribution`, a third owner inside `ContributionEditGate` around
  the list; a Delete icon action on rows of an open week whose Goal and Project are not archived,
  also while the api's today is unreadable; a `ConfirmDialog` naming the entry and its
  consequences with the filled `destructive` confirm; BFF DELETE /api/contributions/[id] with no
  body; `204` or `contribution_not_found` closes after the `['contributions']` re-read with the
  title focused and no toast; `week_finalized` / `project_archived` / `goal_archived` lock the
  dialog to Cancel; `stale_write` re-reads the shown list and names the entry as re-read with the
  "changed somewhere else" banner; every other failure is the dialog banner, nothing retried);
  Restore: later EPIC-04 stories".

## For the human

**Before accepting** — manual check M-1 (`tests.md`; AC-2, story AC-5; not made):

1. `pnpm dev`, `/en/contributions` with a Goal named `W` × 80; DevTools 320 px, open Delete: no
   horizontal page scroll, Goal name wrapped, actions stacked with Cancel last. Repeat in `/uk/`.
2. Keyboard: Tab to the row's Delete, Enter (focus on Cancel), Esc (focus back on the row button),
   reopen, Tab to Delete, Enter (row gone, focus on the page title).

Then:

- Spec open point: a `409 stale_write` whose re-read lacks the row only because the Edit moved it
  outside the URL filter takes the silent "deleted" exit while the entry still exists (AC-6).
  Kept by design; decide whether a later story changes it.
- N1, N2, N5: composition and naming choices, options above.
- Worth a look: `F/hooks/use-delete-contribution-state.ts` (lock ref released in `finally` after
  the awaited re-read; `visit` counter drops an outcome of a hidden visit; `useEffect` focuses
  Cancel once the locked state renders it enabled).
