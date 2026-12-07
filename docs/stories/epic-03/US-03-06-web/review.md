---
artifact_type: review
story: US-03-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T19:40:46Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-06-web — Review

## Verdict

PASS. Every check passes and every AC has a passing test. The one blocking finding of v1 (F1, pattern 09) is resolved. Manual check M1 still has no evidence, so the human makes it before accepting.

## Checks

The diff base is `8ec7c99`, plus untracked files. Paths below are under `apps/web/src/`.

| Command                                          | Exit | Result                                                                                                                                                                                         |
| ------------------------------------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | containers up                                                                                                                                                                                  |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                                      |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                                      |
| `pnpm format:check`                              | 0    | all files formatted                                                                                                                                                                            |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (8 cached). api: 93 files / 1917 tests. web: 364 files / 6064 tests. Lint: 0 errors, 3 warnings (F3). `web:build` was a cache miss and ran fresh: this is the first build after F1 |
| `pnpm --filter @archipelago/web test:int`        | 0    | 13 files / 275 tests, incl. `app/api/goals/[id]/route.int-spec.ts`                                                                                                                             |

Plan → Checks: `server-entries.spec.ts` passes (web test run).

Test hashes: all 28 files match `tests.md`. The six fixture repairs (`version: 1` only) are the ones reviewed in v1 and listed under implementation.md → Test repairs. Since v1, only `features/goals/components/edit-goal.tsx` and `edit-goal-fallback.tsx` changed (`find -newer` over `apps/web/src` and `packages`).

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                          | Passing                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| AC-1 | `goal-view-state`, `edit-goal-href`, `goal-edit-link`, `goal-details`, `goal-table`, `goal-list-gate`, `goal-project-text`, `goal-fields`, `edit-goal-form` specs                                                                                                             | yes                           |
| AC-2 | `update-goal-schema` (3 shared vector sets imported), `goal-resolver`, `parse-update-goal-body`, `to-update-goal-outcome`, `edit-goal-return-target`, `edit-goal-return-schema`, `patch-update-goal`, `lib/api/update-goal`, `route`, `route.int`, `use-edit-goal-form` specs | yes; browser `badInput` is M1 |
| AC-3 | `edit-goal`, `use-stale-edit`, `use-edit-goal-form`, `get-goal`, `list-goals` specs                                                                                                                                                                                           | yes                           |
| AC-4 | `use-edit-goal-form`, `edit-goal-form`, `edit-goal-gate` specs                                                                                                                                                                                                                | yes                           |
| AC-5 | `use-edit-goal-form`, `edit-goal-form`, `edit-goal` (D-02-25) specs                                                                                                                                                                                                           | yes (jsdom); real keys are M1 |
| AC-6 | `edit-goal-gate`, `edit-goal-fallback`, `page`, `edit-goal-strings` specs + parity spec                                                                                                                                                                                       | yes; 320 px is M1             |

## Findings

| #   | Severity                | Part          | File:line                                                                 | Finding                                                                                                                                                                              | Fix                                       |
| --- | ----------------------- | ------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| F1  | resolved (was blocking) | Patterns (09) | `features/goals/components/edit-goal.tsx:30`, `edit-goal-fallback.tsx:17` | Copied form-card sets replaced by `card form-card` and `cn('card form-card', 'flex flex-col gap-6')` (as `create-goal-fallback.tsx`); `.form-card` is in `styles/components.css:59`. | Done                                      |
| F2  | non-blocking            | Manual check  | `tests.md` M1                                                             | No real-browser evidence for partly typed Deadline, real Enter / Ctrl+Cmd+Enter, 320 px; jsdom covers the logic.                                                                     | Human makes M1 (below).                   |
| F3  | non-blocking            | Readability   | `features/goals/components/edit-goal.spec.tsx:41`                         | Lint warning: unused `_goal`.                                                                                                                                                        | Optional.                                 |
| F4  | non-blocking            | Readability   | `features/goals/components/goal-project-text.tsx:8`                       | Props typed inline, not `<Component>Props`.                                                                                                                                          | Optional: `GoalProjectTextProps`.         |
| F5  | non-blocking            | Styles (09)   | `features/goals/components/goal-project-text.tsx:20,27`                   | Label/hint `<p>` repeat the `Label`/`Field` hint sets; `Label` is a `<label>`, wrong for non-control text; sets already repeat in existing code.                                     | Later: `.field-label` if a third appears. |
| F6  | non-blocking            | Readability   | `features/goals/utils/goal-resolver.ts:18`                                | `as FieldErrors<Input>` cast, justified in implementation.md → Deviations.                                                                                                           | None.                                     |

Boundaries and security were checked, with no findings:

- `PATCH /api/goals/[id]` is wrapped in `withSameOrigin`. It forwards only the five parsed keys (never `projectId`) and answers `{ id }`. Failures go through `sessionFailureResponse` or `bffErrorResponse`.
- `lib/api/update-goal.ts` is `server-only`. It makes one call with a timeout, with no retry and no log. It maps `goal_name_taken` to `fieldErrors.name` (pattern 07). The codes match the dependency spec, including D-03-25.
- No token or session value reaches client code. The int-spec asserts it.
- The return target uses fixed destinations only (pattern 04).
- The gate redirect uses `RedirectType.replace` (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/redirect.md`). Every doc path the plan cites exists.
- `useStaleEdit` moved to `src/hooks`, because two features use it (pattern 08).

## Promote

- **P1**: In `apps/web/docs/patterns/07-bff-errors.md`, in the `409 stale_write` bullet, insert this text after "The same `version` again shows `errors.unexpected` and keeps the input.":
  "The edit page holds the banner flag and the re-read with `useStaleEdit(version)` (`src/hooks/use-stale-edit.ts`) above the keyed form; it is not rebuilt per feature. (US-03-06-web)"
  The index row does not change.
- **Module map**: in `docs/architecture/module-map.md`, replace the `goals` web-feature row with:
  `| \`goals\` | Goals List page (read on the server, ADR-019, URL filters \`view\`/\`status\`/\`projectId\`/\`priority\`, Archived and filtered empty states, Edit row action on editable Goals), Goal Details page (read on the server, Edit action), Create Goal page (from the list or from a Project via \`?projectId=\`) and its reusable form (\`onCreated\`, D-01-09), Edit Goal page (\`/goals/[id]/edit\`, BFF \`PATCH /api/goals/[id]\`, returns to its origin per D-03-26, archived Goal or Project → Details, \`stale_write\` banner); later Goals pages, Update Progress, Progress History | delivered | EPIC-03, 05 |`

## For the human

**Before accepting** (M1, which has no evidence yet). In a real browser, on `/goals/[id]/edit`:

1. Open a Goal with no Deadline. Type only a day in the date field and press Save. Expect `calendar_date` under Deadline and nothing sent. Then leave by the back link and check that no question is asked.
2. Press Enter in Name and in Priority: focus moves to the next field. Press Enter in Description: it adds a line. Press Enter in Deadline: focus moves to Save. Press Ctrl/Cmd+Enter: the form submits.
3. At 320 px, check that the form and the Goals List row actions have no horizontal scroll. The pencil is visible and View is hidden.

Capture screenshots at 320 px and of the error.

In the diff, look at:

- `goal-fields.tsx`: the discriminated `project` prop keeps Create's registration order.
- `use-edit-goal-form.ts`: a twin of `useEditProjectForm`.

Residual risk: D-02-26 is an accepted gap. Back during the stale re-read leaves without asking.

Follow-ups for later stories:

- `GoalEditLink` / `ProjectEditLink` are near twins: share one if a third appears.
- US-03-07 and US-03-08 add the other actions next to Edit on Details.
