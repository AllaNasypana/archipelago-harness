---
artifact_type: review
story: US-06-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T19:22:22Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/context.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-14-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-14-web — Review

Diff: `git diff 103ee8e -- apps packages infra .github` plus untracked files (working tree); commit
ca523d3 (harness checker) is not part of the story and was not reviewed.

## Verdict

PASS — every check passes, every AC is covered by a passing test, the one test repair is technical, and no blocking finding.

## Checks

| Command | Exit | Result |
| - | - | - |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web lint 0 errors, 3 warnings, all in files outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs 103ee8e` | 0 | nothing found (32 changed files) |

Test hashes: 22 of 23 match `tests.md`. `first-goal-step.spec.tsx` differs; with the UUID
constant `P1` put back to `p-1` the file hashes exactly to the recorded value, so the change
is the recorded technical repair only (`createGoalSchema` needs a UUID). `create-goal-gate/index.spec.tsx`
(not in the hash table): only the `vi.mock` path changed, as recorded. The three moved specs differ
from their originals by the import path, plus the planned expectation update in
`first-project-step.spec.tsx` (plan → Impact).

## AC coverage

| AC | Test | Passing |
| - | - | - |
| AC-1 | `first-goal-step.spec.tsx` (form in the step), `onboarding/goal/page.spec.tsx`, `create-goal-form/index.spec.tsx` (focus option, defaults, EPIC-03 cases) | yes |
| AC-2 | `first-goal-step.spec.tsx` (creating), `use-first-goal-step.spec.tsx` | yes |
| AC-3 | `use-first-project-step.spec.tsx`, `use-first-goal-step.spec.tsx` (goal.projectId wins), `first-project-step.spec.tsx`, `mark-entry-for-reload.spec.ts`, `next-history-contract.spec.ts` | yes |
| AC-4 | `review-project-step.spec.tsx` (unchanged, PATCH with version, stale), `use-edit-project-form.spec.tsx` (onSaved), `first-project-step-gate/index.spec.tsx`, `project/page.spec.tsx`, `first-project-title.spec.ts`; browser Back after a save: deferred | yes |
| AC-5 | `review-project-step.spec.tsx` (Back href), `create-first-project-link/index.spec.tsx`, `welcome/page.spec.tsx`, `wizard-hrefs.spec.ts` | yes |
| AC-6 | `first-goal-step.spec.tsx`, `review-project-step.spec.tsx` (Skip/Back, Stay, Discard), `use-locale-toggle.spec.tsx`, existing leave-guard cases of both forms | yes |
| AC-7 | `wizard-project-param.spec.ts`, `require-wizard-project.spec.ts`, both gate specs, `review-project-step.spec.tsx` (archived toast → Dashboard) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | - | - | - | - | - |
| N1 | non-blocking | Readability | `first-project-step-gate/review-project-step.tsx` (`returnHref={backHref}`) | `returnHref` stays required on `EditProjectForm` although with `onSaved` + `backAction` it is never read; the wizard passes the Back href only to satisfy the type (noted in implementation.md). | Optional: make `returnHref` optional when `onSaved` is given, or leave as is. |

Reviewed with no finding: boundaries (gates are server components; `require-wizard-project.ts` is
`server-only`; client code imports `@/features/goals/client` and `@/features/projects/client`;
no new BFF route, no token or session id in client code); concurrency (PATCH carries the read
`version`, `409 stale_write` path unchanged, no retry per ADR-016 §6; unchanged Save and Continue
sends nothing and is guarded by `isLocked`/`hasLeft`); data access (step 2: two parallel reads,
step 1: one cached read); Edit Project and Create Goal defaults unchanged (their specs green);
en + uk keys for every new string; no new class or raw colour; Next APIs used (`redirect` with
`RedirectType.replace`, `generateMetadata` with `searchParams`) exist in the installed docs cited
by the plan. §13 exception: `mark-entry-for-reload.ts` calls `window.history.replaceState({ _N: true })`
outside §13's table; it lives in a `utils/` helper, runs in a create/save callback, is named in
implementation.md → Notes for review (plan D1), and the installed `next/dist/client/components/app-router.js`
(lines 67–68, 289, 305) behaves as the canary asserts — the exception holds; promoted as P1.

## Promote

- **P1** — `apps/web/docs/patterns/13-browser-navigation.md`, table, new row after "Remove a one-time value from the URL":
  | Make Back to a wizard step re-read its saved record (D-06-35) | `markEntryForReload(href)` (`features/onboarding/utils`): `window.history.replaceState({ _N: true }, '', href)` before the `router.push` | `router.replace` before a push is dropped; a state with `_N` and no `__NA` makes a traversal reload the page, so Back shows the current values and `version`; `next-history-contract.spec.ts` fails on an upgrade that changes this (US-06-14-web) |
- **Module map** — `docs/architecture/module-map.md`, replace the `onboarding` row:
  | `onboarding` | Optional onboarding wizard under `(onboarding)/onboarding/`: `WizardFrame` (wide `AuthFrame` with the logo, Skip Setup as a `GuardedLink` to the Dashboard, language toggle), `WizardProgress` (three steps, `aria-current`); step 1 `/onboarding/project` reuses `CreateProjectForm` and, with `?project=<id>`, `EditProjectForm` ("Review your first project", Save and Continue: no PATCH when unchanged) through `@/features/projects/client`; step 2 `/onboarding/goal?project=<id>` reuses `CreateGoalForm` through `@/features/goals/client` with the Project locked; each step marks its own entry with the saved ids (`markEntryForReload`) before it pushes the next, so Back reopens it as the edit form and no second record is created; Welcome carries `?project=` to Create First Project; an unusable `project` leaves to the Dashboard; no onboarding state (D-01-09, D-01-23, D-06-05 (c), D-06-35, D-06-36, US-06-13-web, US-06-14-web) | delivered | EPIC-06 |

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks.
- Look at `mark-entry-for-reload.ts` and the canary spec: the history mechanism depends on Next.js
  internals (`_N` / `__NA`); a Next upgrade that changes them fails the canary, not users.
- Step 2's Continue opens `/onboarding/weekly-focus`, which is Not Found until US-06-15-web (R6).
- README → EPIC-06 → Onboarding wizard "redirects" sentence still needs the owner's correction (context → Drift).
