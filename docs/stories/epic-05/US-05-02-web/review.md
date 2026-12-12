---
artifact_type: review
story: US-05-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T17:38:13Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-02-web — Review

Paths under `apps/web/src/`; `gate/` = `features/goals/components/goal-details-gate/`. Diff base `8ad4a19`.

## Verdict

PASS. Every check passes and every AC has a passing test. There are no blocking findings; the
Chrome keyboard and 320 px check is left for the human at acceptance (F1).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 581 files / 10294 tests, api 131 / 3053 |
| lint warnings in diff files | — | none (3 warnings, all in untouched files: `priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 20 files / 337 tests (incl. `progress/route.int-spec.ts`) |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (plan) | 0 | 20 / 337 |
| `node scripts/pattern-check.mjs 8ad4a19` | 0 | nothing found; 0 width lines |
| `grep -rn NOTE_MAX apps/web/src` (plan) | — | no import from `contributions/constants` left |
| Test file SHA-256 vs `tests.md` | — | all 15 identical; no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-view-state.spec.ts` (`canUpdateGoalProgress`); `gate/update-progress-trigger.spec.tsx`; `gate/goal-progress.spec.tsx`; `gate/goal-progress-history.spec.tsx`; `gate/goal-details.spec.tsx` (eligible, at 100, five ineligible, empty history, after Reopen, 3 updated cases) | yes |
| AC-2 | `gate/update-progress-dialog.spec.tsx` (opening: URL, Goal + Project + %, slider/field, counter, first focus, sync, Tab wrap, inert page, `en`/`uk`); `parse-progress-text.spec.ts` (`progressVectors.progress`); `progress-dialog-strings.spec.ts` | yes |
| AC-3 | dialog spec (save: higher/lower/100/from 100/0, body, invalidations + refresh, focus to section button / `h1`, Ctrl+Enter, double press, close after settle); `use-update-progress-form.spec.tsx`; `patch-update-goal-progress.spec.ts` | yes |
| AC-4 | dialog spec (500, network, timeout, 400, 403, 404, 409, 422 → banner, values kept, Save focused; same `version` on retry; `session_*` redirect); hook spec; request spec | yes |
| AC-5 | dialog spec (closers × changed/unchanged, change kinds, `040`, Stay/Discard, Cancel, saving inert, Enter path, Note newline); hook spec (guard armed per case, page leave) | yes (+ manual, F1) |
| AC-6 | `update-goal-progress-schema.spec.ts` (vectors, `version` bounds, `note`); `parse-update-goal-progress-body.spec.ts`; `lib/api/update-goal-progress.spec.ts`; `progress/route.spec.ts`; `progress/route.int-spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness (manual) | `tests.md` → Manual check | The Chrome keyboard and 320 px check (D-05-06, NFR-005, NFR-006) is `not met`, with no evidence. Automated tests cover the same ACs. | The human makes it at acceptance: see **Before accepting**. |
| F2 | non-blocking | Readability | `gate/goal-details.tsx:112,118` | `canUpdateGoalProgress(goal)` is called twice for the two triggers. This is a style preference: the file already calls `canCompleteGoal` inline. | Optional: one `const canUpdate` above the JSX. |

Reviewed without findings:
- **Boundaries and security:** `withSameOrigin` is on the route. The body is rebuilt from three keys and sent to NestJS only after it validates. The adapter is `server-only` and never logs. No token reaches a response, and the int-spec asserts it. `session_*` ends the session through `sessionFailureResponse`.
- **Contract:** `UpdateGoalProgressRequestDto` and `UpdateGoalProgressData['url']` come from the generated client. Errors match `dependency_spec` → Errors under C1. The Zod and `parseProgressText` specs import `progressVectors` (ADR-004).
- **Patterns:**
  - §1: no memo hooks.
  - §3: one local `FormDialog` owner, and the form mounts per opening.
  - §7 and §11: errors are mapped once, in `lib/api`.
  - §8: the form is UI only, and `OpenUpdateProgressForm` has its own flat file. The types are in `types.ts`. `NOTE_MAX` moved to `lib/utils`, now that two features use it.
  - §9: `.section-heading-row` is new; `readonly-field` + `min-h-10 items-start` follows its rule.
  - §9a: `focus-ring` is on the range; Save has `keepFocus` and `isLoading`.
  - §10: `en` + `uk`, `formatPercent` (ADR-020).
  - §10a: sync lock, `leave()`, `request(close)`.
  - §13: `router.refresh()` only.
- **Framework:** `route.md` and `use-router.md` exist at the cited paths.
- **Deviations** in `implementation.md` (`opening` returned by the hook, the separate open-part file, `initialFocus`): each one is justified and keeps the spec.

## Promote

- **P1** — `apps/web/docs/patterns/09-styles.md`, after the `.split-row` bullet:
  "- A section heading row with an action beside it (Update Progress, Add Contribution) uses
  `.section-heading-row` (`components.css`: `flex flex-wrap items-center justify-between gap-3`);
  the action takes `w-full xs:w-auto` when it must fill the row below 360 px. (US-05-02-web)"
  No new index line (topic §9 exists).
- **P2** — `docs/architecture/module-map.md`, row 67 (`goals`, web), full replacement:
  "| `goals`         | Goals List page (BFF `GET /api/goals`, URL filters `view`/`status`/`projectId`/`priority`), Goal Details page (Archive, Mark as Completed, Restore and Reopen via BFF `POST /api/goals/[id]/archive`, `/restore`, `/complete`, `/reopen`; Update Progress is a local `FormDialog` over the Progress section and the empty history, saving through BFF `PATCH /api/goals/[id]/progress`, then `router.refresh()` and the history invalidated; its Progress History section is a TanStack paged read of BFF `GET /api/goals/[id]/progress-events`, ADR-019; its Contributions section is a slot from `contributions`, D-04-29), Create Goal page (`/goals/create`, also from a Project via `?projectId=`) and its reusable form (D-01-09), Edit Goal page (`/goals/[id]/edit`, BFF `PATCH /api/goals/[id]`); the Deadline `DatePicker` starts at the api's today (D-04-16, D-04-18); later Goals pages | delivered | EPIC-03, 05   |"

## For the human

**Before accepting** (F1, `tests.md` → Manual check), in Chrome:
1. Open an Active Goal. Tab to Update Progress and press Enter. Is a focus ring visible on the slider, and then on the numeric field?
2. Tab goes slider → field → Note → Cancel → Save Progress → Close, and Shift+Tab goes back. The arrows move the slider. Enter goes slider → field → Note and never saves. Ctrl/Cmd+Enter saves.
3. At 320 px, the button is full width and neither the page nor the dialog scrolls horizontally.

Give one observation for each group (ring, Tab/Enter path, 320 px); a bare "met" is not evidence.

Also:
- **Look at:** `hooks/use-update-progress-form.ts`. Its `onSettled` returns the invalidations, so the dialog closes only after the history refetch. That is why the focus lands on `h1` after a save from the empty history (C2).
- **Residual risk (spec Open points):** suppose a save commits but the answer is lost. The retry then gets `409` and shows the failure banner, while the page already shows the saved value. US-05-03-web brings the stale state that fixes this. Until US-05-06-web, an unchanged or invalid value is sent and shows the same banner.
- **Follow-up:** `goal-contributions-frame.tsx:17` and `project-goals-section.tsx:42` still copy the `.section-heading-row` set. The spec left them as they are; folding them in is a small later change.
