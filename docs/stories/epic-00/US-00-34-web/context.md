---
artifact_type: context
story: US-00-34-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T10:55:17Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-34-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-00-34-web — Context

## Story in one line

A type-only move in `apps/web`: `type ProjectOption = { id: string; name: string }`, declared
twice (in `features/goals/types.ts` and `features/contributions/types.ts`), is declared once in
`src/types/project.ts` and imported from `@/types/project` by every user; no runtime, UI or string
change (D-04-44, D-05-01 item 6, web pattern 08 "Shared code").

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-44

> - **Decision:** `type ProjectOption = { id: string; name: string }` is declared in both
>   `features/goals/types.ts` and `features/contributions/types.ts`, although a type of two
>   features belongs in `src/types/` (web pattern 08). It is not fixed in this epic (EPIC_REVIEW
>   F12): it moves to `src/types/project.ts`, next to `ProjectFilterOption`, in EPIC-05.

#### D-04-44 — Affects

> - **Affects:** `apps/web/src/types/project.ts`, `features/goals/types.ts`,
>   `features/contributions/types.ts`

### docs/stories/epic-05/decisions.md

#### D-05-01 item 6

> 6. The duplicate `ProjectOption` (D-04-44) moves in a foundation story of its own
>    (US-00-34-web), before the first web story of this epic.

### apps/web/docs/patterns/08-file-roles.md

#### Shared code

> - Shared code: a hook, type or util used by ≥2 features moves to `src/hooks/`, `src/types/` or
>   `src/lib/utils/` — not before.

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

Cross-cutting check (context-builder table): the story adds no form, dialog, menu, table, visible
element, error, notification, data change or log line, so FR-049, FR-050, FR-051, NFR-006 and
NFR-007 do not bind it. NFR-005 is quoted because `brd_refs` names it: it binds only as "the Create
Goal form and the Add / Edit Contribution dialogs keep their current accessible behaviour" (AC-3),
which the existing tests prove. No EPIC-05 AC, ADR decision or design correction applies: the
story changes no behaviour, endpoint, string or screen.

## Existing code

| What                                         | Where (under `apps/web/src/`)                                                                                                                                                                                     | Use                                                                                                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CreatedProject`, `ProjectFilterOption`      | `types/project.ts`                                                                                                                                                                                                | target file; add `ProjectOption` next to `ProjectFilterOption` (AC-1), with a `/** */` line as the others have                                                         |
| `ProjectOption` (goals), line 29             | `features/goals/types.ts`                                                                                                                                                                                         | delete; `CreateGoalOrigin` (same file, `kind: 'project'`) then imports it from `@/types/project`                                                                       |
| `ProjectOption` (contributions), line 27     | `features/contributions/types.ts`                                                                                                                                                                                 | delete; `ContributionFormData.projects` and `ContributionFormState.projects` (same file) then import it from `@/types/project`                                         |
| goals users                                  | `utils/require-active-projects.ts`, `utils/create-goal-origin.ts`, `components/create-goal-form/index.tsx`, `components/goal-fields/index.tsx`, **`hooks/use-create-goal-form.ts`** (all under `features/goals/`) | switch the `ProjectOption` import to `@/types/project` (AC-2). `use-create-goal-form.ts` is missing from the story's Notes but imports it (line 24)                    |
| contributions user                           | `features/contributions/utils/offered-projects.ts`                                                                                                                                                                | imports `FilterProject, GoalOption, ProjectOption` from `../types`; `ProjectOption` moves to `@/types/project`, the other two stay                                     |
| Specs                                        | none imports `ProjectOption` (grep, base 4cc6d28)                                                                                                                                                                 | AC-3: no spec changes expected; if one must, only its import path                                                                                                      |
| Feature entry points                         | `features/goals/index.ts`, `features/contributions/index.ts`, `server.ts`                                                                                                                                         | do not export `ProjectOption` today; nothing to change                                                                                                                 |
| Existing re-exports of `ProjectFilterOption` | `features/goals/types.ts:50` (`export type { ProjectFilterOption }`), `features/contributions/types.ts:157` (`as FilterProject`)                                                                                  | out of scope: AC-2 forbids a re-export of `ProjectOption` only; these stay as they are (stage contract "While working": existing code not needed by the story is left) |
| `toProjectOptions`                           | `features/contributions/utils/to-filter-options.ts`                                                                                                                                                               | unrelated name (filter `Select` options); not touched                                                                                                                  |

## Answered by the repository

| #   | Question                                                                           | Answer                                                                                                                                                                                                                                               | Source                                     |
| --- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| R1  | Where does the type go and under which name?                                       | `src/types/project.ts`, name `ProjectOption`, shape `{ id: string; name: string }`                                                                                                                                                                   | D-04-44, AC-1                              |
| R2  | Alias it to `CreatedProject` (same shape) or derive `ProjectFilterOption` from it? | No: D-04-44 moves the type as it is; the three types keep distinct meanings; no speculative abstraction                                                                                                                                              | D-04-44; root AGENTS.md §5 (concise code)  |
| R3  | Which doc comment does the shared type get?                                        | The two local comments are feature-specific; the shared one says only what it is, e.g. "A Project a form offers to pick: its id and name." Spec decides wording                                                                                      | `src/types/project.ts` comment style       |
| R4  | Does a feature keep a re-export for the old path?                                  | No, for `ProjectOption`                                                                                                                                                                                                                              | AC-2                                       |
| R5  | Tests to add?                                                                      | None: a type move has no runtime; AC-1/AC-2 are proven by `typecheck` plus a grep that `ProjectOption` is declared only in `types/project.ts` and imported only from `@/types/project`; AC-3 by the unchanged suites and `lint typecheck test build` | ADR-001 §2 (logic tests), pattern 12, AC-3 |
| R6  | Manual / browser check?                                                            | None: nothing visible changes; ADR-021 is Proposed, not binding                                                                                                                                                                                      | story "UI: no visible change"; ADR-021     |
| R7  | Anything to promote at acceptance?                                                 | No: pattern 08 "Shared code" already states the rule                                                                                                                                                                                                 | pattern 08                                 |
| R8  | Web Prisma client before typecheck / test / build                                  | Run `pnpm --filter @archipelago/web prisma:generate` first                                                                                                                                                                                           | root AGENTS.md §6                          |

## Questions for the human

None. D-04-44 fixes the target file, name and shape; the story fixes the users and the "no
re-export" rule; the repository answers the rest (R1–R8).

## Needs an ADR

None.

## Drift

`story.md` Notes list the goals users without `hooks/use-create-goal-form.ts`, which also imports
`ProjectOption` (line 24). AC-2 ("every file … that used either local type") covers it; the
Notes are incomplete, not contradictory.

## Mockups (web)

None: no visible change.
