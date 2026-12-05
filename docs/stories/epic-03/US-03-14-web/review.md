---
artifact_type: review
story: US-03-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-05T21:15:51Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/tests.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/implementation.md, version: 2 }
verdict: PASS
---

# US-03-14-web — Review

## Verdict

PASS. All checks are green, every AC has a passing test, the diff matches the plan (4 source files) and the spec, and there is no blocking finding.

## Checks

| Command                                          | Exit | Result                                                                     |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres and mailpit healthy                                               |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                  |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                  |
| `pnpm format:check`                              | 0    | "All matched files use Prettier code style!"                               |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 102 files / 2088 tests, web 388 files / 6659 tests passed |
| `pnpm --filter @archipelago/web test:int`        | 0    | 13 files / 275 tests passed                                                |
| plan Checks: `grep -rn initialId apps/web/src`   | n/a  | 0 matches (no dead prop left)                                              |

## Test repairs

The SHA-256 of all 4 test files matches `tests.md`, and `implementation.md` lists no Test repairs. No `.skip`, `.only` or `.todo` was added. The removed test names are exactly the rewrites listed under spec "Tests changed on purpose" (D-03-36), plus the 3 `page.spec.tsx` cases from tests.md TG-1.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                                              | Passing                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| AC-1 | `create-goal-form.spec.tsx` "shows the Project as en/uk text… no focusable element", "renders a Project name as text…", server HTML + hydration "locked"; keyboard "tabs Name to Priority on a locked Project"; `goal-fields.spec.tsx` Progress by `showProgress`; `page.spec.tsx` 3 locked cases (back link); "Cancel goes to the return target" | yes                                                                                                           |
| AC-2 | `create-goal-form.spec.tsx` "sends the locked Project id… by the button / Ctrl+Enter / Cmd+Enter" (one request, `/en/goals/g-1`, no toast), "Enter in Name moves to the Priority group…", leave guard "asks nothing for a locked Project alone…"; hook spec: id sent with no registered control, "does not arm for the lock alone"                | yes                                                                                                           |
| AC-3 | Unchanged manual-select, unusable-id banner, no-project block, gate and wizard cases; hook: no `initialProjectId` → `lockedProject` undefined                                                                                                                                                                                                     | yes                                                                                                           |
| AC-4 | `create-goal-form.spec.tsx` "from a locked Project (D-03-38)": 4 cases (select of the remaining Projects, error, `aria-invalid`, focus, values kept, no toast; Cancel to origin; local refusal then created in the chosen Project; none left); hook spec unlock + none-left cases                                                                 | yes                                                                                                           |
| AC-5 | `wrap-anywhere` on the long name (form spec and `goal-project-text.spec.tsx`); i18n parity test; no new key                                                                                                                                                                                                                                       | yes (markup/class level only; real 320 px viewport not tested, deferred to US-03-15-ops and the manual check) |

## Findings

| #   | Severity     | Part        | File:line                          | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                        | Fix                                                                   |
| --- | ------------ | ----------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| F1  | non-blocking | Correctness | `tests.md` → manual check          | The manual browser check (lock from Project Details, Tab Name → Priority, archive in another tab → select, error, focus) is `not met` and has no evidence. Automated tests cover AC-1, AC-2 and AC-4.                                                                                                                                                                                                                                          | The human makes the check at HUMAN_ACCEPTANCE (see Before accepting). |
| F2  | non-blocking | Readability | `goal-fields.tsx:65`               | The removed comment explained why the select carries `defaultValue` (it puts the placeholder in the server HTML; RHF owns the value after hydration). `defaultValue=""` is still needed for SSR but no comment explains it now.                                                                                                                                                                                                                | Optionally keep a one-line comment saying why.                        |
| F3  | non-blocking | Correctness | `use-create-goal-form.ts:40,72-76` | `refusedProjectIds` is not cleared by the Activity reset (lines 92-101). The lock is now derived from it, so a kept page reopened with the same `?projectId=` after a refusal and a create elsewhere stays unlocked with that Project omitted. The gate normally re-resolves an archived id to `unavailable` (the key changes and the form remounts), so this only happens if a stale RSC payload is reused. The behavior predates this story. | None in this story; see residual risks.                               |

Patterns checked: 01 (derived lock, no memo hooks; `useEffect` with full deps), 06, 07 (no BFF change; `project_archived` handled by its code only), 08 (logic in the hook, components render; `ProjectOption` from `types.ts`), 09 and 09a (no new class or token; the locked text has no focusable element), 10 (no new string), 10a (`Field`/`Select` reused; Activity reset unchanged), 12 (queries by role and name, with markup checks only where role queries cannot apply), 13 (leave guard and Cancel unchanged). Framework: the diff uses no Next.js API, file convention or config flag, as the plan states. Boundaries and security: nothing changed. The lock is presentational, the server stays the authority (NFR-002, GOAL-AC-40), and the Project name is rendered as text (BR-032). Scope: 4 `apps/web/src/features/goals` sources and 4 specs, all in the web layer.

## Promote

None for patterns. The module-map `goals` web row ("Create Goal page (from the list or from a Project via `?projectId=`)") still holds as written.

## For the human

**Before accepting:** make the manual check from `tests.md` (evidence: screenshot).

1. Open Project Details of an Active Project and press Create Goal. The Project is shown as text with the hint "A goal's project can't be changed." and Progress 0% is shown. Tab goes from Name to Priority. Fill the form and create: Goal Details opens, with no toast.
2. Open the form again from the same Project and type a Name. Archive that Project in another tab, then submit. The text becomes the Project select (placeholder selected, the archived Project is not listed), "This project was archived. Choose another project." is shown under it, the focus is on it, and the other values are kept. Cancel and the back link still go to the archived Project.
3. Repeat step 2 at 320 px width (also in `uk`): there is no horizontal scroll and a long Project name wraps.

What to look at:

- `use-create-goal-form.ts` (`lockedProject`, `isInitialRefused`, the focus effect) and the `create-goal-form.tsx` switch between text and select.

Due at HUMAN_ACCEPTANCE:

- The D-03-36 Promote (context.md → D-03-36) changes the design README sentence for EPIC-03 "Create from a Project" and the From Project state of mockup 06. This is outside the pattern Promote above.

Follow-ups:

- US-03-15-ops rewrites runbook rows GF-1 and GP-2 and checks 320 px in a real browser.
- US-00-21-web applies Enter on the select that remains for AC-3 and AC-4.

Residual risk: F3 (stale `refusedProjectIds` on a reused kept page). This is low risk and predates the story.
