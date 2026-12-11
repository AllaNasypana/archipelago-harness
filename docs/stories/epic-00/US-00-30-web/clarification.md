---
artifact_type: clarification
story: US-00-30-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T17:39:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
---

# US-00-30-web — Clarification

## Questions

None asked: `context.md` → **Questions for the human** is "None". D-04-35, D-04-39 and D-04-40
with the importer map (`context.md` → Answered by the repository, R1–R8) settle every placement;
the story and the packet leave no gap.

## Decisions

- None at story level; the placements follow R1–R2 of `context.md` (14 top-level folders, 12 flat
  parts).

## Assumptions

- None.

## Out of scope

- Moving the feature's `hooks/`, `utils/`, `requests/`, `schemas/` (D-04-39).
- Editing the stale doc paths of R6 (`09a-interactive-elements.md`, `12-tests.md`): Promote items
  at HUMAN_ACCEPTANCE, as in US-00-27-web.
- Any behaviour, markup, string or test-expectation change.

## Needs an ADR

- None.

## Spec checklist

- The target tree: the 14 top-level folders and the 12 flat parts with their owner folder (R1,
  R2), each main as `index.tsx`.
- Spec names: `index.spec.tsx` for a main, the part's own name for a part; 25 specs (R3).
- `features/projects/components` appended to `GUARDED_ROOTS` of
  `apps/web/src/components/component-folders.spec.ts`, with its comment and `describe` title
  (AC-2).
- Import rewrites: `../hooks|types|utils` → `../../…`, sibling folders `../<name>`, same-folder
  parts `./<name>`, including the `vi.mock` paths listed in `context.md` → Existing code.
- `features/projects/index.ts` and `server.ts` unchanged byte for byte; no caller outside the
  feature changes (AC-4).
- No visible change: existing tests keep their expectations; web `lint typecheck test build`
  pass with no new warning (AC-3); the diff reads as renames (`git diff -M --stat`).
- No nested sub-folders (D-04-40); role folders stay (D-04-39).

## Story changes

Edits to story.md, applied after confirmation:

- `epic_refs` changed to: `[D-04-35, D-04-36, D-04-39, D-04-40]`.
- AC-1 reference changed to: _(D-04-35, D-04-40)_.
- Notes: "Placement D-04-36 (to be confirmed)." changed to: "Placement D-04-36. Parts sit flat in
  their owner's folder (D-04-40); the feature's hooks and utils stay in its role folders
  (D-04-39)."
