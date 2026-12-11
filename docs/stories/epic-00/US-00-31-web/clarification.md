---
artifact_type: clarification
story: US-00-31-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T17:56:27Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
---

# US-00-31-web — Clarification

## Questions

`context.md` → **Questions for the human** is "None": D-04-35, D-04-39, D-04-40 and D-04-29 with
the importer map settle every placement (R1–R11). One repository answer rests on a reading the
human may veto, so it is put to them at close.

### Q1 [scope] — Is `goal-filter-bar` its own top-level folder?

- **Status:** answered
- **Question:** R11 gives `goal-filter-bar` its own top-level folder because
  `app/[locale]/(protected)/goals/(list)/page.spec.tsx` deep-imports it besides
  `goal-filter-gate/`. Keep that, or make it a part of `goal-filter-gate/` and rewrite that spec's
  import?
- **Why it matters:** 21 folders + 17 parts with the outside import unchanged byte-for-byte, or
  20 + 18 with one import outside the feature rewritten (AC-4 reading of US-00-29-web).
- **Recommended:** Keep R11: D-04-40 exempts only `src/test/` harnesses as importers, and AC-4 was
  read in US-00-29-web as "outside deep imports unchanged".
- **Answer:** "Own folder (Recommended)" — the option also confirmed the story changes below.
- **Decision:** `goal-filter-bar/` is a top-level folder (21 folders + 17 parts); the import in
  `goals/(list)/page.spec.tsx` stays byte-for-byte.

## Decisions

- C1 (Q1): `goal-filter-bar` gets its own top-level folder; R11 stands, the outside deep import
  is not rewritten.

## Assumptions

- None.

## Out of scope

- Moving the feature's `hooks/`, `utils/`, `requests/`, `schemas/`, `constants.ts`, `types.ts`
  (D-04-39).
- Any change to the Contributions slot of Goal Details (D-04-29) or to behaviour, markup, strings.
- Editing `docs/runbooks/keyboard-verification.md` in this story (R8: a Promote item at
  HUMAN_ACCEPTANCE).

## Needs an ADR

- None.

## Spec checklist

- The folder map: every top-level folder with its main component (`index.tsx`) and its flat parts
  (R1, R2, R11), no nested sub-folders (R6); 38 component files accounted for.
- Spec names and places: a main's spec is `index.spec.tsx`, a part's spec keeps its name (R3);
  `goal-clear-no-goals-yet.spec.tsx` beside `goal-list-empty-focus` in `goal-list-empty-gate/`
  (R4).
- Import rewrite rules: sibling top folder `../<name>`, role folders `../../hooks|utils|types|constants`,
  same-folder part `./<name>`, including the `vi.mock(...)` targets of the listed specs.
- `features/goals/index.ts` and `server.ts` unchanged byte-for-byte; the 37 callers through
  `@/features/goals` unchanged (AC-4); the one outside deep import unchanged byte-for-byte (C1).
- The guard: `features/goals/components` appended to `GUARDED_ROOTS` of
  `components/component-folders.spec.ts`, with its comment and `describe` title (AC-2).
- AC-3: no test expectation changes, only import paths; web `lint typecheck test build` with no
  new warning; how the review reads the diff (`git diff -M --stat`, R10).
- The Contributions slot stays a prop; `features/goals` imports nothing of
  `features/contributions` (R7).
- The stale runbook paths as a Promote item (R8).

## Story changes

Edits to story.md, applied (story.md v2):

- `epic_refs` changed to: `[D-04-35, D-04-36, D-04-37, D-04-39, D-04-40, D-04-29]` (R9).
- Notes: "Placement D-04-36 (to be confirmed)." changed to "Placement D-04-36." (R9).
- ACs unchanged.
