---
artifact_type: clarification
story: US-00-33-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T23:17:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
---

# US-00-33-web — Clarification

## Questions

### Q1 [acceptance] — How AC-3 is proven

- **Status:** answered
- **Question:** How is AC-3 ("the only flat file of `components/ui` is `toast-pause-context.ts`;
  nothing left at the four old paths") proven: by a new assertion in
  `component-folders.spec.ts` that the flat files of `components/ui` are exactly
  `['toast-pause-context.ts']`, or by typecheck/build plus the review's file listing only?
- **Why it matters:** the story Notes say the guard "checks flat `.tsx` only and needs no
  change"; kept that way, AC-3 has no automated proof and a later shared `.ts` could reappear
  there unnoticed. Adding the assertion goes beyond that Note.
- **Recommended:** one assertion in the existing guard (no new file), since D-04-46 states the
  end layout.
- **Answer:** "Add a guard assertion (Recommended)"
- **Decision:** `component-folders.spec.ts` gets one assertion: the flat files of
  `src/components/ui` are exactly `['toast-pause-context.ts']`. No new spec file.

## Decisions

- C1 (Q1): AC-3 is proven by one new assertion in the existing guard
  `src/components/component-folders.spec.ts` (flat files of `src/components/ui` are exactly
  `['toast-pause-context.ts']`); the story Note "needs no change" is corrected.

## Assumptions

- None.

## Out of scope

- Any change to the content of the moved files, to `toast-pause-context.ts` or its importers.
- A re-export at an old path.
- A flat-file check for the other guarded roots: the new assertion covers `components/ui` only.
- Edits to patterns 08, 09, 09a, 10a and `apps/web/AGENTS.md` in the story stages: they are
  promoted at HUMAN_ACCEPTANCE (D-04-46 Amends).
- `docs/design/` (`mockup.js` copies).

## Needs an ADR

- None.

## Spec checklist

- Move table: the four files, old path → new path, exports unchanged (AC-1, AC-2).
- Import rule for the new paths: `@/styles/<name>`, `@/lib/utils/field-label-id`; no relative
  path out of a component folder; every importer listed by area with its count.
- The guard assertion of C1: where it sits in `component-folders.spec.ts` and what it lists
  (AC-3).
- No visible change: existing tests keep their expectations, only import paths change; web
  `lint typecheck test build` with no new warning (AC-4).
- Tailwind still generates the moved class strings from `src/styles/*.ts` (context R10): how
  it is checked.
- The promote list for HUMAN_ACCEPTANCE (patterns 08, 09, 09a, 10a, `apps/web/AGENTS.md`).

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given `src/components/ui`, then its only flat file is
  `toast-pause-context.ts`, at its path; nothing is left at the four old paths (no file, no
  re-export); the repository guard (`src/components/component-folders.spec.ts`) asserts that
  flat-file list. _(D-04-46 items 1–3; D-04-38)_
- Notes: "The repository guard (`src/components/component-folders.spec.ts`) checks flat `.tsx`
  only and needs no change." changed to: "The repository guard
  (`src/components/component-folders.spec.ts`) checks flat `.tsx` only today; it gets one
  assertion for the flat files of `components/ui` (clarification C1)."
