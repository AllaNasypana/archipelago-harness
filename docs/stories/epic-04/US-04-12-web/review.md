---
artifact_type: review
story: US-04-12-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T16:38:19Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-12-web — Review

## Verdict

PASS. All checks pass, every spec AC has a passing test, and the blocking finding of version 1 (F1) is resolved. The manual 320 px and keyboard check is left for the human (F2).

## Previous round

| #   | Status   | Evidence                                                                                                                                                                                                                                                        |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `.readonly-field` was added to `styles/components.css` and is used by `contribution-form.tsx:90` and `goal-project-text.tsx:23`. `min-h-10` stays with each caller because `goal-project-text.spec.tsx:34` asserts it. That is justified in `implementation.md` |

## Checks

| Command                                          | Exit | Result                                                           |
| ------------------------------------------------ | ---- | ---------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                               |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | ok                                                               |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | ok                                                               |
| `pnpm format:check`                              | 0    | all formatted                                                    |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 2762 tests and web 8958 tests passed; lint (L1) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 17 files, 303 tests passed                                       |
| `node scripts/pattern-check.mjs ff9a738`         | 1    | 1 line, justified (L2)                                           |
| `grep -rn features/contributions …/goals` (plan) | 1    | no match, so the D-04-29 direction holds                         |
| Test file SHA-256 vs `tests.md`                  | —    | 10 of 11 equal; one recorded repair (L3)                         |

- **L1:** there are 3 lint warnings, in `priority-field.tsx`, `edit-goal.spec.tsx` and `edit-project.spec.tsx`. None of them is in the diff.
- **L2:** `goal-contributions-skeleton-body.tsx:25` (`hidden px-4 py-4 sm:table-cell`) was moved unchanged from the old skeleton. The §9 data-table exception covers it.
- **L3:** `use-contribution-form-fixed.spec.tsx` differs only at line 31 (`history.replaceState`). With that line removed, the file hashes to the `tests.md` value. The change is listed under Test repairs and is technical (test isolation), so it is accepted.

## AC coverage

The rows use the spec's ACs. `c/` = `features/contributions/`.

| AC   | Test                                                                                                   | Passing                |
| ---- | ------------------------------------------------------------------------------------------------------ | ---------------------- |
| AC-1 | `goal-add-state`, `to-goal-contribution-form`, view, gate, trigger and `contribution-form-fixed` specs | yes                    |
| AC-2 | `use-contribution-form-fixed.spec`                                                                     | yes                    |
| AC-3 | `goal-contribution-dialog.spec`, `goal-contributions.spec`                                             | yes                    |
| AC-4 | `goal-add-state`, gate, view, `goal-contribution-locked` and `goal-progress` specs                     | yes                    |
| AC-5 | `goal-contribution-dialog.spec` and the unchanged List specs                                           | yes; manual check (F2) |
| AC-6 | `goal-contribution-dialog.spec` (5 codes, focus, refresh, repeat, `h1`), gate spec                     | yes                    |

## Findings

| #   | Severity     | Part         | File:line                            | Finding                                      | Fix                     |
| --- | ------------ | ------------ | ------------------------------------ | -------------------------------------------- | ----------------------- |
| F2  | non-blocking | Manual check | `tests.md` → Manual check            | The 320 px and keyboard pass has no evidence | Human, Before accepting |
| F3  | non-blocking | Strings      | `contributions.form.goalUnavailable` | The text ends "Choose another goal" (D8)     | Human decision          |

- **F3:** a fixed-Goal dialog offers no other Goal. One option is to keep the text (C1). The other is to add fixed-Goal copy (`en` + `uk`) in a follow-up.

No issues were found in Boundaries, Security, Contract, Framework or Scope:

- `goals` never imports `contributions`, and `requireGoal` is exported through `index.ts`.
- The `@/lib/api/get-goal` imports are type-only, as in the existing `c/utils`.
- Only display data (the id and the names) reaches the client.
- The BFF is unchanged, and `200` and `201` are treated alike (US-04-16-api, D-04-24).
- Nothing sensitive is logged.
- `en` and `uk` have the new key.
- No new Next.js API is used.
- The changes stay in the web layer. The only file outside the plan, `goal-project-text.tsx`, is the F1 fix.

## Promote

- **P1** — in `apps/web/docs/patterns/09-styles.md`, after the `.inline-row` bullet, insert: "A muted hint line with a leading icon (the Completed locks of Goal Details) uses `.hint-line` (`components.css`: `flex items-start gap-2 text-sm text-muted-foreground`); the icon keeps `mt-0.5 size-4 shrink-0`. (US-04-12-web)"
- **P2** — in `09-styles.md`, after P1, insert: "A value shown as text where a field would be (a Goal's Project on Edit Goal, the fixed Goal of Add Contribution) sits in `.readonly-field` (`components.css`: `flex gap-2 rounded-md bg-muted px-3 py-2 text-sm`); the caller adds `min-h-10`, its alignment, and `focus-ring` when it takes focus. (US-04-12-web)"
- **P3** — in `docs/architecture/module-map.md`, change the Web features row `contributions` (status `delivered`, Introduced by `EPIC-04`; the other cells stay unchanged). In Covers, insert the following after `…; skeleton rows)` and before `; Edit, Delete, Restore: later EPIC-04 stories`: "; Add Contribution on Goal Details (`GoalAddContribution` owns a `FormDialog` above the section's Suspense; `GoalContributionsGate` reads `requireGoal` + `requireToday` from `goals`, and `goalAddState` gives an `outline` trigger in the section heading in every state, the muted Completed line (`.hint-line`, BR-010), or nothing when the Goal or Project is archived or today is unreadable; `GoalContributionDialog` is always mounted and shows the List's form with the Goal fixed as text; the form reports a saved entry only through `onSaved`, which the List's dialog wires to `SavedContributionContext`, so Goal Details shows no saved-status line; a Goal refusal shows under the fixed Goal and re-reads with `router.refresh()`)"

## For the human

**Before accepting (F2).** Open `/en/goals/<id>` for an Active Goal at 320 px width and check:

- Add Contribution spans the full width.
- The open dialog fills the width with a 16 px margin and scrolls inside.
- The page never scrolls horizontally.

Then check the keyboard:

- Tab to the button and press Enter. The focus lands on Hours.
- Tab moves through Close, Date, Hours, Minutes, Note, Cancel and Add Contribution. The Goal box is skipped and the focus stays inside the dialog.
- Esc on an untouched form closes the dialog, and the focus returns to the button.

Evidence: a screenshot at 320 px and a list of the keys pressed.

Then:

- **In the diff:** check the `onSaved` move (`use-contribution-form.ts`, `add-contribution-dialog.tsx`); the List should behave as before. The view now has one frame with the loading body inside it, so the opener stays mounted.
- **Residual risks:** the section gate's `requireGoal` can call `notFound()` / `forbidden()`, but the page gate throws first (spec → Open points). The save still reads the week for the List's saved line, which is unused here.
- **Decision:** F3.
