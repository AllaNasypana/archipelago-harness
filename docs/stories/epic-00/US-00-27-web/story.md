---
id: US-00-27-web
epic: EPIC-00
layer: web
title: Give each shared UI component its own folder
risk: normal
depends_on: null
brd_refs: [NFR-005]
epic_refs: [D-04-35, D-04-36, D-04-37]
version: 2
---

# US-00-27-web — Give each shared UI component its own folder

**As** a developer reading `apps/web` **I want** every shared UI component in its own folder with
its parts and tests **so that** I find all of a component in one place.

- **AC-1** Given `src/components/ui`, then every component has its own kebab-case folder named
  after it, with the main component in `index.tsx`, its spec in `index.spec.tsx`, and beside
  them, under their current file names, the components, hooks and helpers that only it uses and
  their tests (e.g. `date-picker/` holds `DatePicker`, its calendar, caption, day, month caption
  and weekdays parts, `use-date-picker.ts`, `calendar-date.ts` and their tests). A non-component
  file shared by several components stays flat in `src/components/ui` as a `.ts` file.
  _(D-04-35, D-04-37)_
- **AC-2** Given a `.tsx` file (component or test) placed directly in `src/components/ui`, then
  the repository test `src/components/component-folders.spec.ts` fails and names the file, and a
  fixture-based case proves it, as `src/features/server-entries.spec.ts` does for server entries.
  _(D-04-35)_
- **AC-3** Given every page, dialog and form of the app, then nothing visible or audible changes:
  every existing test passes with the expectations it had (moved with its file; only its import
  paths and literal paths to moved files changed, and the DatePicker source guard now also
  expects every listed file to exist), and `pnpm --filter @archipelago/web lint typecheck test
build` pass with no new warning. _(D-04-35, NFR-005)_
- **AC-4** Given a caller outside `components/ui`, then it imports a main component and a shared
  `.ts` file by the same path as before (`@/components/ui/<name>`); only paths to the parts,
  hooks and helpers that moved into a component's folder change. _(D-04-35, D-04-37)_

UI: no visible change. Strings: none.

Notes: area `src/components/ui` (46 files and 28 tests today) plus the files of `src/hooks` and
`src/lib/utils` that one `ui` component only uses (D-04-37). Justified size exception: a move of
every file of the area with its import rewrites and no behaviour change; Git shows renames. The
candidate questions are answered in `clarification.md` (Q1–Q5). Supersedes, for component
folders, "No `index.ts` inside subfolders" of web pattern 08 (D-04-35) and, for single-owner
files, its two lines on where hooks and helpers of `components/ui` live (D-04-37). Promote at
HUMAN_ACCEPTANCE: the rule in web pattern 08 (and its line in `web-patterns.md`), the stale
`components/ui/<file>.tsx`, hook and helper paths in patterns 03, 07, 09, 09a, 10a,
`module-map.md` and `apps/web/README.md`, and the `components/ui/` line of the structure tree in
`apps/web/AGENTS.md` (the human edits `AGENTS.md`). Later area stories (US-04-22-web,
US-00-28…31-web) follow it and extend the AC-2 test to their area.
