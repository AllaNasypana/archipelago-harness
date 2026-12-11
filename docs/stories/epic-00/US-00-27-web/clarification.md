---
artifact_type: clarification
story: US-00-27-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T12:29:21Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
---

# US-00-27-web — Clarification

## Questions

### Q1 [scope] — Where the non-component files go

- **Status:** answered
- **Question:** Where do the non-component files go? (a) `button-variants.ts`,
  `field-surface.ts`, `popover-surface.ts` (shared by several components); (b)
  `field-label-id.ts`; (c) `toast-pause-context.ts`; (d) the eight `src/hooks` files used by one
  `ui` component only, `lib/utils/priority-badge-class.ts` and `lib/utils/calendar-date.ts`.
- **Why it matters:** D-04-35 leaves it to this story. Moving (a)/(b) changes import paths outside
  `ui` (AC-4); moving (d) touches `src/hooks` and `src/lib/utils` and collides with two lines of
  pattern 08 that D-04-35 does not supersede. The answer is the promoted rule for every later
  area story.
- **Recommended:** A hook or helper with one user moves into that component's folder (the owner
  asked for a `date-picker` folder holding everything that belongs to DatePicker); shared `.ts`
  files stay flat in `src/components/ui/`, paths unchanged.
- **Answer:** "У папку компонента (Recommended)" — the option: a hook or helper with one user
  moves into that component's folder (`date-picker/use-date-picker.ts`); shared `.ts` files stay
  flat in `components/ui`, their paths unchanged; two lines of pattern 08 are replaced by the new
  rule.
- **Decision:** D-04-37. Single-owner hooks and helpers move from `src/hooks` / `src/lib/utils`
  into their component's folder with their specs; the five shared `.ts` files stay flat;
  `date-picker-trigger.ts`, `select-trigger.ts` and the hooks used by features stay where they are.

### Q2 [acceptance] — What the AC-2 test flags and where it lives

- **Status:** answered
- **Question:** What does the AC-2 test count as "a component file placed directly in
  `src/components/ui`", and where does it live?
- **Why it matters:** If any `.tsx` at the root fails and `.ts` passes, Q1's flat shared `.ts`
  files are allowed by construction. Later area stories extend the same test.
- **Recommended:** Fail on any `.tsx` file (spec or not) directly in `src/components/ui`, naming
  it; one file `src/components/component-folders.spec.ts` with a list of guarded roots, plus a
  fixture-based negative case built like `server-entries.spec.ts`.
- **Answer:** "Будь-який плоский .tsx (Recommended)" — the option: the test fails on every
  `.tsx` file (component or test) directly in `components/ui` and names it; flat `.ts` files are
  allowed; one file `src/components/component-folders.spec.ts` with a list of roots.
- **Decision:** C1.

### Q3 [acceptance] — Specs that read files by literal path

- **Status:** answered
- **Question:** `src/styles/theme.spec.ts:236` and the "DatePicker source guards" of
  `date-picker.spec.tsx` read files by path. May those paths be rewritten, and must the DatePicker
  guard assert that every listed file exists?
- **Why it matters:** Without the change `theme.spec.ts` fails; the DatePicker guard silently
  checks fewer files (AGENTS.md §6).
- **Recommended:** Yes: treat a path to a moved file as an import path; rewrite both lists, keep
  the same files and assertions, and make the DatePicker guard expect that all listed files are
  read.
- **Answer:** "Переписати й вимагати (Recommended)" — the option: both path lists are rewritten
  to the new places, same files and checks; the DatePicker guard also fails when a listed file is
  missing.
- **Decision:** C2.

### Q4 [terminology] — Names of the index, its spec and the parts

- **Status:** answered
- **Question:** `date-picker/index.tsx` with `index.spec.tsx` or `date-picker.spec.tsx`? Do part
  files keep their names (`date-picker/date-picker-calendar.tsx`) or drop the prefix?
- **Why it matters:** Git rename detection, readability in editors, the promoted rule.
- **Recommended:** `index.tsx`; the main spec `index.spec.tsx`; parts and their specs keep their
  current file names.
- **Answer:** "index.spec, частини як є (Recommended)" — the option: `date-picker/index.tsx`
  with `date-picker/index.spec.tsx`; parts and their tests keep their names
  (`date-picker-calendar.tsx`).
- **Decision:** C3.

### Q5 [scope] — Docs that name `components/ui/<file>.tsx`

- **Status:** answered
- **Question:** Who updates the docs that name `components/ui/<file>.tsx` paths (patterns 03, 07,
  09, 09a, 10a; `module-map.md:76`; `apps/web/README.md`; the `apps/web/AGENTS.md` tree line)?
- **Why it matters:** After the move they point at files that no longer exist.
- **Recommended:** At this story's HUMAN_ACCEPTANCE promotion, together with pattern 08; the human
  edits `AGENTS.md`.
- **Answer:** "При прийнятті історії (Recommended)" — the option: the paths are updated at
  HUMAN_ACCEPTANCE together with the rule in pattern 08, as Promote items of the review; the
  owner edits the tree line of `apps/web/AGENTS.md`.
- **Decision:** C4.

## Decisions

- D-04-37 (Q1): a non-component file with one user lives in that component's folder with its
  test; a shared one stays where it is — recorded in the epic's decisions.md.
- C1 (Q2): the AC-2 test is `src/components/component-folders.spec.ts`: for each guarded root
  (`src/components/ui` now) it fails on any `.tsx` file directly in the root, spec or not, and
  names it; flat `.ts` files pass; a fixture-based negative case proves the scanner as
  `server-entries.spec.ts` does. Later area stories add their roots.
- C2 (Q3): a literal path to a moved file counts as an import path: `theme.spec.ts` and the
  "DatePicker source guards" get the new paths with the same files and assertions, and the guard
  expects every listed file to exist.
- C3 (Q4): the main component is `index.tsx`, its spec `index.spec.tsx`; parts, moved hooks and
  helpers and their specs keep their file names.
- C4 (Q5): docs that name `components/ui/<file>.tsx`, `src/hooks/<moved hook>` or
  `lib/utils/<moved helper>` (patterns 03, 07, 08, 09, 09a, 10a, `web-patterns.md`,
  `module-map.md`, `apps/web/README.md`) are updated at this story's HUMAN_ACCEPTANCE as Promote
  items; the owner edits `apps/web/AGENTS.md`. The implementation writes no docs.

## Assumptions

- A1 (Q1): "one user" is counted over non-spec source files; a file whose only other reader is a
  spec or a source guard still has one user (`calendar-date.ts` → `date-picker/`,
  `select-search.ts` → `select/`).

## Out of scope

- `components/layout` and every `features/<feature>/components` (US-00-28…31-web, US-04-22-web).
- Hooks used by features (`use-form-dialog`, `use-form-dialog-state`, `use-form-dialog-value`,
  `use-error-toast`) and `lib/utils/date-picker-trigger.ts`, `select-trigger.ts`: they stay.
- Renaming parts, changing any component's code beyond import paths, docs edits.

## Needs an ADR

- None.

## Spec checklist

- The full move table: each of the 46 files and 28 specs of `components/ui` with its new path;
  the single-owner files leaving `src/hooks` and `src/lib/utils` (context.md table) with theirs.
- Which five `.ts` files stay flat and why (D-04-37); `dialog-overlay` in its own folder (R5).
- `component-folders.spec.ts`: guarded roots, what it reports, the fixture-based negative case (C1).
- The two specs with literal paths and the DatePicker guard's new existence expectation (C2).
- Import rewrites: inside `ui`, in `src/hooks` and for moved hooks and helpers; proof that
  `@/components/ui/<name>` and `vi.mock('@/components/ui/error-toast')` still resolve.
- UI states, strings, BFF calls: none; AC-3 checks (`lint`, `typecheck`, `test`, `build`).
- Promote list for the review: pattern 08 rule (D-04-35, D-04-37), stale doc paths (C4).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given `src/components/ui`, then every component has its own kebab-case folder
  named after it, with the main component in `index.tsx`, its spec in `index.spec.tsx`, and
  beside them, under their current file names, the components, hooks and helpers that only it
  uses and their tests (e.g. `date-picker/` holds `DatePicker`, its calendar, caption, day, month
  caption and weekdays parts, `use-date-picker.ts`, `calendar-date.ts` and their tests). A
  non-component file shared by several components stays flat in `src/components/ui` as a `.ts`
  file. _(D-04-35, D-04-37)_
- AC-2 changed to: Given a `.tsx` file (component or test) placed directly in
  `src/components/ui`, then the repository test `src/components/component-folders.spec.ts` fails
  and names the file, and a fixture-based case proves it, as `src/features/server-entries.spec.ts`
  does for server entries. _(D-04-35)_
- AC-3 changed to: Given every page, dialog and form of the app, then nothing visible or audible
  changes: every existing test passes with the expectations it had (moved with its file; only
  its import paths and literal paths to moved files changed, and the DatePicker source guard now
  also expects every listed file to exist), and `pnpm --filter @archipelago/web lint typecheck
test build` pass with no new warning. _(D-04-35, NFR-005)_
- AC-4 changed to: Given a caller outside `components/ui`, then it imports a main component and a
  shared `.ts` file by the same path as before (`@/components/ui/<name>`); only paths to the
  parts, hooks and helpers that moved into a component's folder change. _(D-04-35, D-04-37)_
- Notes: the area now includes the single-owner files of `src/hooks` and `src/lib/utils`
  (D-04-37); the candidate questions are answered (clarification Q1–Q5); `epic_refs` gains
  D-04-37; the Promote list gains the stale doc paths (C4).
