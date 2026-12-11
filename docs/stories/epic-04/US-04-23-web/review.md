---
artifact_type: review
story: US-04-23-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-12-11T15:22:03Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/plan.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/tests.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/implementation.md, version: 6 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
verdict: PASS
---

# US-04-23-web — Review

## Verdict

PASS — every check passes, every AC of spec v3 (O2) is covered by a passing test, and F1 of
version 5 is fixed; one manual check (AC-6, 320 px) is left for the human.

## Previous blocking findings

| #             | Status   | Evidence                                                                                |
| ------------- | -------- | --------------------------------------------------------------------------------------- |
| F1 (review 5) | resolved | `fc/types.ts:21-24`: `GoalOption` doc is a 3-line `/** */` block, every line ≤ 100 cols |

## Checks

Base commit `7009539`. The diff has 19 changed files and 3 untracked files, all in `apps/web/src`.

| Command                                          | Exit | Result                                                  |
| ------------------------------------------------ | ---- | ------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres and mailpit up                                 |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | ok                                                      |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | ok                                                      |
| `pnpm format:check`                              | 0    | all matched files use Prettier code style               |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 2865 tests; web 9790 tests (560 files) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 18 files, 319 tests                                     |
| `node scripts/pattern-check.mjs 7009539`         | 0    | nothing found (7 files checked)                         |

- **Lint.** api: 0 warnings. web: 3 warnings, all outside the diff (`priority-field/index.tsx:37`,
  `edit-goal.spec.tsx:41`, `edit-project.spec.tsx:36`).
- **Plan check.** `test -- features/contributions features/i18n` is covered by the full web run.
- **Test repairs.** The SHA-256 of all 13 files in `tests.md` matches; `implementation.md` →
  Test repairs: none.

## AC coverage

`fc/` = `apps/web/src/features/contributions/`. "Form spec" = `fc/components/contribution-form/index.spec.tsx`. "Hook spec" = `fc/hooks/use-contribution-form-project.spec.tsx`.

| AC   | Test                                                                                                                                                                                                                                                                                                               | Passing                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| AC-1 | `offered-projects.spec.ts`; `to-goal-options.spec.ts` (name, suffixed pair, template, archived and case-only: no suffix); `require-contribution-form.spec.ts` (`projects`, order, `null`, redirect, locale template); form spec (above Goal, focus, order, "Run — <Project>" before and after a choice); hook spec | yes                              |
| AC-2 | Form spec (narrowed in order, one-Goal Project, same-named pair); hook spec                                                                                                                                                                                                                                        | yes                              |
| AC-3 | Form spec (Goal first fills Project, trigger "Run — Career"); hook spec                                                                                                                                                                                                                                            | yes                              |
| AC-4 | Form spec (other Project clears Goal and error, no "All"); "Goal stays" in the hook spec only (spec-review F3)                                                                                                                                                                                                     | yes                              |
| AC-5 | `use-contribution-form.spec.tsx` (re-read drops or keeps the Project); hook spec                                                                                                                                                                                                                                   | yes                              |
| AC-6 | `contribution-form-strings.spec.ts`; form spec (label, no marker, search, Enter, Ctrl/Cmd+Enter, Tab)                                                                                                                                                                                                              | yes; 320 px manual not made (F3) |
| AC-7 | Form spec (Esc, outside, close ask; Cancel not; `sentBody`; `goal_required`); `contribution-form-fixed.spec.tsx:62`, `edit-contribution-dialog.spec.tsx:62`: no combobox                                                                                                                                           | yes                              |

## Findings

| #   | Severity     | Part        | File:line                                                                                        | Finding                                                                                                            | Fix                                       |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| F2  | non-blocking | Readability | `src/test/contribution-form-harness.tsx:39`, `fc/hooks/use-contribution-form-project.spec.tsx:1` | TEST_FIRST comments of 142 and 101 columns; hashed files, not a test repair                                        | Rewrap when next touched                  |
| F3  | non-blocking | Correctness | `tests.md` → Manual checks                                                                       | 320 px check (AC-6) has no evidence; jsdom covers the rest                                                         | Human makes it (Before accepting)         |
| F4  | non-blocking | Readability | `fc/types.ts:27`                                                                                 | `ProjectOption {id,name}` duplicates `features/goals/types.ts:29` (pattern 08 → Shared code); the spec put it here | Decide (For the human)                    |
| F5  | non-blocking | Readability | `fc/components/contribution-form-view/index.tsx:100`                                             | `(value) => handleProjectChange?.(value)` exists only because the three Project keys are separate optionals        | Optional: one `project?: {…}` state later |

**O2.** `toGoalOptions(goals, template)` drops Goals of archived Projects, counts exact names among
the offered Goals, and labels a repeated name with `goalOption` ("{goal} — {project}"); any other
Goal gets its name. `requireContributionForm` passes the request locale's template; `goalOption`
is in `en.json`, `uk.json` and `EXPECTED`. The label is computed once on the server.

**Boundaries.** No new BFF call. `requireAllProjects` is a cached server-gate read through the
`@/features/goals` `index.ts` (ADR-019 amendment); the file keeps `server-only`.

**Security.** No security surface changed: no tokens, cookies, logging or new routes.

**Save path.** The Project is hook state outside react-hook-form, so the body cannot carry it
(D-04-32, R4). `hasChanges` adds `projectId !== ''` (D-04-41); fixed mode returns no Project.

**Patterns.** §1 no memo hooks, `projectId` and narrowed `goals` derived in render; §8 file roles
hold, `offeredProjects` a pure util; §9, §9a shared `Select` + `Field`, no new class; §10 keys in
`en`, `uk`, `EXPECTED`; §10a optional field unmarked, a cleared Goal loses its error; §12 initial
focus and Tab order re-asserted.

**Framework.** No Next.js API, file convention or config flag is used.

## Promote

None. The Project select is a detail of the Add dialog; the `contributions` web row of
`docs/architecture/module-map.md` already names the Add dialog.

## For the human

**Before accepting.** Make the AC-6 check of `tests.md`:

1. Sign in and open Contributions.
2. Set the viewport to 320 px wide.
3. Open Add Contribution with Projects and Goals whose names are 60+ characters, including two
   Goals of one name in two Projects (one suffixed label).
4. Open the Project list, then the Goal list, and choose one of each.
5. Note whether the page scrolls horizontally; screenshot the dialog and the open Project list.

Report what you saw. The real-browser keyboard re-run is US-04-26-ops.

**Also look at:**

- **O2 choices (spec → Feedback addressed), open to your objection:** names compared exactly (a
  case-only difference is not suffixed); only offered Goals compared (a same-named Goal in an
  archived Project adds no suffix); the separator is the delivered em dash "—", not "-".
- **Docs drift.** O2 is not in `decisions.md`, README → EPIC-04 → Form dialog or mockup 06; the
  last two still draw "Goal — Project" on every option and no Project select. Add to backlog →
  Open questions (spec Open points).
- **F4.** (a) keep the two identical `ProjectOption` types; (b) a later story moves it to
  `src/types/project.ts`, next to `ProjectFilterOption`.
- **Residual risk (A1, accepted).** A failed Projects read now also hides Add Contribution.
