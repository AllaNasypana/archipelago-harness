---
id: US-00-34-web
epic: EPIC-00
layer: web
title: Declare the shared ProjectOption type once in src/types
risk: normal
depends_on: null
brd_refs: [NFR-005]
epic_refs: [D-04-44]
version: 2
---

# US-00-34-web — Declare the shared ProjectOption type once in src/types

**As** a developer reading `apps/web` **I want** the Project option type of two features declared
once in `src/types` **so that** a change to it is made in one place.

- **AC-1** Given `src/types/project.ts`, then it exports `ProjectOption` (an `id` and a `name`,
  both strings) next to `ProjectFilterOption`, and neither `features/goals/types.ts` nor
  `features/contributions/types.ts` declares it any more. _(D-04-44)_
- **AC-2** Given every file of `goals` and `contributions` that used either local type, then it
  imports `ProjectOption` from `@/types/project`; no feature re-exports it under the old path.
  _(D-04-44; web pattern 08: a type of two features lives in `src/types/`)_
- **AC-3** Given the Create Goal form and the Add and Edit Contribution dialogs, then nothing
  visible changes: every existing test passes with the expectations it had (only import paths
  changed), and the web `lint typecheck test build` pass with no new warning. _(D-04-44, NFR-005)_

UI: no visible change. Strings: none.

Notes: carried over from EPIC-04 (EPIC_REVIEW F12, D-04-44). Users today: `goals` — `types.ts`,
`utils/require-active-projects.ts`, `utils/create-goal-origin.ts`, `components/create-goal-form`,
`components/goal-fields`, `hooks/use-create-goal-form.ts`; `contributions` — `types.ts`,
`utils/offered-projects.ts` (and their specs). First web story of the epic; no story depends on it.
