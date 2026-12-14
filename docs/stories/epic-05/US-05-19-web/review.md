---
artifact_type: review
story: US-05-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T22:20:58Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-19-web — Review

## Verdict

PASS: every check passes, every AC has a passing test, and the rerun on `implementation.md` v2
resolves F1 (and F2); no blocking finding remains.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match Prettier |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web 608 files, 11052 tests passed; api 132 files, 3057 tests passed; web build ran (cache miss), passed |
| `pnpm --filter @archipelago/web test:int` | 0 | 21 files, 347 tests passed |
| `node scripts/pattern-check.mjs 45eaabe` | 1 | the same 2 §8 lines as v1, both covered by the topic's exception (Patterns below) |
| lint warnings | — | 3, all outside the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`); none on the story's lines |
| test hashes vs `tests.md` | — | all 15 match after the v2 round; no test repairs, as `implementation.md` states |
| files changed since v1 | — | only `goal-contributions-gate.tsx` and `use-edit-contribution-reload.ts` (diffs read; F1, F2) |
| moved specs vs `45eaabe` | — | `edit-contribution/index.spec.tsx` and `…-dialog.spec.tsx` identical; `…-states.spec.tsx` differs by one rewrapped comment; `contribution-edit-gate/index.spec.tsx` changes import and `vi.mock` paths only |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-contribution-table.spec.tsx` "Edit action"; `contribution-edit-action/index.spec.tsx`; `goal-contributions-edit.spec.tsx` (en/uk open); `goal-contributions-gate.spec.tsx` | yes |
| AC-2 | `goal-contributions-edit.spec.tsx` "the dialog" (prefill, Goal and Project as text, Date focus, Tab trap, `aria-hidden`, outside pull-back, `it.each` Esc / outside click / close control, Cancel, cross-week); existing `use-edit-contribution-form.spec.tsx`, `day-total-warning.spec.tsx`, `use-cross-week-line.spec.tsx` | yes |
| AC-3 | `goal-contributions-edit.spec.tsx` "save" (one PATCH with `version`, re-read of rows and total, no toast, focus on Edit or page title) | yes |
| AC-4 | `goal-contributions-edit.spec.tsx` "a refused save" (each refusal, 404, 500 and timeout); `use-edit-contribution-reload.spec.tsx` section `handleWeekFinalized` | yes |
| AC-5 | `goal-contributions-edit.spec.tsx` "row in the five"; `use-edit-contribution-reload.spec.tsx` section cases; `to-reloaded-latest-row.spec.ts` | yes |
| AC-6 | `goal-contributions-edit.spec.tsx` "row left the five" (en/uk, one PATCH, no question); `use-edit-contribution-state.spec.tsx` `handleLeft`; reload `left` → `onLeft` | yes |
| AC-7 | list cases of `use-edit-contribution-reload.spec.tsx`, `goal-contributions-delete-refused.spec.tsx`, `goal-contributions-delete.spec.tsx`, `contribution-table.spec.tsx`, moved `edit-contribution/*.spec.tsx`: unchanged and green | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Readability | `components/goal-contributions/goal-contributions-gate.tsx:23` | v1: the section's row source `{ goalId: id, to: today ?? '' }` was written twice. v2 declares `const latest` once and passes it to `EditContribution` and `DeleteContribution`; `goal-contributions-gate.spec.tsx` green. | — |
| F2 | non-blocking, **resolved** | Readability | `hooks/use-edit-contribution-reload.ts:56` | v1: the `reread` doc named only "the list". v2: "`true` when the re-read settled the conflict (new state, gone or left); else `false`." | — |

No new finding in the v2 diff.

Patterns: §01 (no memo hooks; `section` is a plain value), §03 (local dialog), §05 (`EditContributionContext`
reused, nesting Edit → Delete → view), §07 (direct `showErrorToast` in the owner hook, as
`handleDeleted` does), §08 (two-importer components moved to their own folders, dialog and form flat
in `edit-contribution/`, types only in `types.ts`), §09 (no new class; `.data-table-actions`
reused), §09a (`ghost` `icon` `button type="button"`, named, `aria-haspopup`), §10 (no new key),
§12 (dialog checks in the new spec; toast mocked), §13 (leave guard unchanged): all hold. The two
pattern-check §8 lines (`contribution-edit-action/index.tsx:15`, `edit-contribution/index.tsx:15`)
come from the script comparing the component name with the basename `index`. §8 says "the
component in `index.tsx`" of a folder named after it, and each folder is named after its component,
so the topic's exception covers both. US-05-18-web's review treated the same hit this way.
Framework: no Next.js API, file convention or flag added. Boundaries and security: no BFF, `lib/api`,
api-client, cookie or schema change; the new toast carries only a UI string. Contract: the
`PATCH` outcomes used match US-05-14-api AC-1 and AC-3 (`goal_completed` lock). Scope: `apps/web`
only.

## Feedback addressed

Rerun on `implementation.md` v2: F1 resolved, F2 resolved (Findings); checks re-run, verdict
PASS. AC coverage, Patterns, Promote and For the human unchanged.

## Promote

- P1 — `docs/architecture/module-map.md`, row `contributions` (status `delivered`, EPIC-04, 05):
  replace "the Contributions section of Goal Details with Add and, per row, the list's Delete (the
  owner's stale lookup reads the section's five newest entries; …" with "the Contributions section
  of Goal Details with Add and, per row, the list's Edit and Delete (both owners' stale lookup reads
  the section's five newest entries; an Edit conflict whose entry left them closes the dialog with
  the error toast `contributions.edit.stale.title`, C1; …". Keep the rest of the row as it is.
- P2 — `docs/design/README.md` → EPIC-04 → From Goal Details (line 475): "Actions: the list's
  Delete;" → "Actions: the list's Edit and Delete;" (D-05-17 is already cited there).

No pattern topic: the row-source parameter is how this feature works (code and module map).

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
- Mockup 07 still says "no row actions". Redrawing it is an owner action (D-05-21 item 4,
  mockup-first waived as for US-05-18-web).
- Script gap: `pattern-check.mjs --gate`, which the implementor ran, reported 0 lines, while the
  `<base_commit>` run reported the 2 §8 `index.tsx` hits. The `index` basename false positive
  could be taught to the script (owner, `scripts/`).
- Residual risk: the C1 close depends on `onSettled` invalidation being awaited before `classify`
  (spec → Components). The section spec proves it with a fake `fetch`. The real timing is left to
  the epic pass.
