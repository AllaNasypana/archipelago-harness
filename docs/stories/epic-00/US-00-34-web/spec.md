---
artifact_type: specification
story: US-00-34-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T10:57:57Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-34-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-34-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/clarification.md, version: 1 }
risk: normal
---

# US-00-34-web — Declare the shared ProjectOption type once in src/types

## Summary

`type ProjectOption = { id: string; name: string }` is declared twice, in `features/goals/types.ts`
and `features/contributions/types.ts`. It moves, unchanged in shape, to `src/types/project.ts`
next to `ProjectFilterOption`, and every user imports it from `@/types/project` (D-04-44,
D-05-01 item 6, web pattern 08 "Shared code"). Type-only: no runtime, UI, string or test
expectation changes.

## Acceptance criteria

- **AC-1** Given `apps/web/src/types/project.ts`, then it exports `ProjectOption = { id: string;
name: string }` with a one-line `/** */` comment, placed after `ProjectFilterOption`; and
  `features/goals/types.ts` and `features/contributions/types.ts` no longer declare
  `ProjectOption`. _(story AC-1, D-04-44, R1, R3)_
- **AC-2** Given every file under `features/goals/` and `features/contributions/` that names
  `ProjectOption` (the list in Design → Components), then it imports it with
  `import type { ProjectOption } from '@/types/project'`; no file re-exports `ProjectOption`
  (no `export type { ProjectOption }` anywhere outside `types/project.ts`), and no feature
  `index.ts` / `server.ts` exports it. _(story AC-2, D-04-44, pattern 08, R4)_
- **AC-3** Given the Create Goal form and the Add and Edit Contribution dialogs, then nothing
  visible changes: every existing web spec passes unchanged (no spec imports `ProjectOption` at
  base 4cc6d28, so no spec file changes), and `lint`, `typecheck`, `test` and `build` of
  `@archipelago/web` pass with no new lint warning. _(story AC-3, D-04-44, NFR-005, R5, R8)_

## Out of scope

- The existing re-exports of `ProjectFilterOption` in `features/goals/types.ts`
  (`export type { ProjectFilterOption }`) and `features/contributions/types.ts`
  (`as FilterProject`): AC-2 forbids a re-export of `ProjectOption` only (clarification → Out of
  scope).
- Aliasing `ProjectOption` to `CreatedProject` or deriving `ProjectFilterOption` from it: the
  three types keep distinct meanings; no speculative abstraction (R2, AGENTS.md §5).
- `toProjectOptions` in `features/contributions/utils/to-filter-options.ts`: an unrelated name.
- Every other import of the two `types.ts` files: only `ProjectOption` moves.
- New tests and a browser / manual check: a type move has no runtime and no visible change (R5,
  R6). Promotion at acceptance: pattern 08 "Shared code" already states the rule (R7).
- Sources check (`context.md` → Sources): D-04-44, D-04-44 Affects, D-05-01 item 6 and pattern
  08 "Shared code" are met by AC-1/AC-2; NFR-005 is met by AC-3 (behaviour unchanged, proven by
  the existing suites). FR-049/050/051, NFR-006/007 do not bind (context.md cross-cutting check).

## Design — web

| Section       | Content                                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| Route         | None: no route, page, layout or Next.js API changes (so no Next.js doc applies).                            |
| Components    | No component, hook or util is added or moved; only type declarations and type imports change (table below). |
| Form          | None: the Create Goal form and Contribution dialogs keep their schemas and behaviour.                       |
| UI states     | Unchanged.                                                                                                  |
| Design        | No mockup; no token or class change.                                                                        |
| Strings       | None added or changed.                                                                                      |
| BFF and data  | None: no route handler, request or api client call changes.                                                 |
| Accessibility | Unchanged (NFR-005): the markup of the touched components does not change.                                  |

### Files (under `apps/web/src/`)

| File                                                   | Change                                                                                                                                                                                       |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types/project.ts`                                     | add, after `ProjectFilterOption`: `/** A Project a form offers to pick: its id and name. */` + `export type ProjectOption = { id: string; name: string };`                                   |
| `features/goals/types.ts`                              | delete the `ProjectOption` declaration and its comment; add `import type { ProjectOption } from '@/types/project';` for `CreateGoalOrigin` (`kind: 'project'`)                               |
| `features/goals/utils/require-active-projects.ts`      | import `ProjectOption` from `@/types/project` instead of `../types`                                                                                                                          |
| `features/goals/utils/create-goal-origin.ts`           | split the import: `CreateGoalOrigin` stays from `../types`; `ProjectOption` from `@/types/project`                                                                                           |
| `features/goals/components/create-goal-form/index.tsx` | import `ProjectOption` from `@/types/project` instead of `../../types`                                                                                                                       |
| `features/goals/components/goal-fields/index.tsx`      | split the import: `CreateGoalField`, `CreateGoalFormInput` stay from `../../types`; `ProjectOption` from `@/types/project`                                                                   |
| `features/goals/hooks/use-create-goal-form.ts`         | drop `ProjectOption` from the `../types` import; import it from `@/types/project` (missing from story Notes; context.md → Drift)                                                             |
| `features/contributions/types.ts`                      | delete the `ProjectOption` declaration and its comment; add `import type { ProjectOption } from '@/types/project';` for `ContributionFormData.projects` and `ContributionFormState.projects` |
| `features/contributions/utils/offered-projects.ts`     | split the import: `FilterProject`, `GoalOption` stay from `../types`; `ProjectOption` from `@/types/project`                                                                                 |

The new import in each `types.ts` sits with the other `@/types/...` / `@/lib/...` type imports
at the top of the file. Feature `index.ts` and `server.ts` files are not touched (they do not
export `ProjectOption` today).

### Verification (no new test, R5)

| AC   | Proof                                                                                                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | `grep -rnE "type ProjectOption\b" apps/web/src` → exactly one line, in `types/project.ts`; `pnpm --filter @archipelago/web typecheck` passes                                                                                   |
| AC-2 | `grep -rn "ProjectOption\b" apps/web/src` → every `import` line names `'@/types/project'`; no `export type { ProjectOption` line; nothing in `features/goals/index.ts`, `features/contributions/index.ts` or any `server.ts`   |
| AC-3 | `pnpm --filter @archipelago/web prisma:generate`, then `pnpm turbo run lint typecheck test build --filter=@archipelago/web` pass; `lint` shows no warning for a changed file; `git diff --stat` shows no `*.spec.ts(x)` change |

## Open points

- The grep in AC-2 uses `\b`, so `toProjectOptions` / `ProjectOptions` are not matched; the
  `ProjectFilterOption` re-exports do not contain the token `ProjectOption\b` either.
- `story.md` Notes still omit `hooks/use-create-goal-form.ts` (clarification → Story changes);
  the Files table above includes it, so planning needs no story edit.
