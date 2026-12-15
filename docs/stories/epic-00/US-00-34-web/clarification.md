---
artifact_type: clarification
story: US-00-34-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T10:57:20Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-34-web/story.md, version: 2 }
---

# US-00-34-web — Clarification

## Questions

None asked. `context.md` lists no question for the human: D-04-44 fixes the target file, the name
and the shape, the story fixes the users and the "no re-export" rule, and the repository answers
the rest (`context.md` → Answered by the repository, R1–R8). The story was clear as written.

## Decisions

- None beyond D-04-44 and the story's ACs.

## Assumptions

- None.

## Out of scope

- The existing re-exports of `ProjectFilterOption` in `features/goals/types.ts` and
  `features/contributions/types.ts` (as `FilterProject`) stay as they are: AC-2 forbids a
  re-export of `ProjectOption` only.
- Aliasing `ProjectOption` to `CreatedProject` or deriving `ProjectFilterOption` from it (R2).
- `toProjectOptions` in `features/contributions/utils/to-filter-options.ts`: an unrelated name.

## Needs an ADR

- None.

## Spec checklist

- The declaration added to `src/types/project.ts` next to `ProjectFilterOption`, with its one-line
  doc comment (R3), and the two local declarations removed (AC-1).
- The full list of files whose import changes to `@/types/project`, including
  `features/goals/hooks/use-create-goal-form.ts` and the same-file users in both `types.ts`; no
  re-export of `ProjectOption` from a feature (AC-2).
- How AC-1 and AC-2 are proven without a new test: `typecheck` plus a grep that `ProjectOption` is
  declared only in `types/project.ts` and imported only from `@/types/project` (R5).
- AC-3: the existing suites unchanged except import paths; `prisma:generate` for web, then
  `lint typecheck test build` with no new warning (R8). No browser check (R6), nothing to promote
  (R7).

## Story changes

Edits to story.md, applied after confirmation:

- Notes, goals users: add `hooks/use-create-goal-form.ts` (it imports `ProjectOption`; AC-2
  already covers it, the list was incomplete — `context.md` → Drift).
