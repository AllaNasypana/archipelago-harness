---
artifact_type: specification_review
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:42:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-30-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-30-web — Spec review

## Verdict

PASS — the spec covers every story AC and Spec-checklist item, and its move table and import
rewrites match the code at 9337cdd file by file.

## Findings

| #   | Severity     | Area        | Spec location | Finding                                                                                                                                                                                                         | Fix                                                                                                                           |
| --- | ------------ | ----------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Open points   | AC-1's "each folder holds its main as `index.tsx`" has no direct check: the evidence is the guard, typecheck/build and the spec count. Same open point as US-00-27-web, which the owner has not decided. | Owner choice: leave it as is (the precedent), or decide an "every sub-folder has `index.tsx`" check for every guarded root.   |

## Checked

- Coverage: OK. Story AC-1..4 → spec AC-1..4; every clarification Spec-checklist item (tree,
  spec names, `GUARDED_ROOTS`, rewrites incl. `vi.mock`, `index.ts`/`server.ts` unchanged, no
  nested folders) is in Design.
- Testability: OK. AC-1 fixes the exact tree; AC-2 is the real-root `it.each` case plus the
  existing fixture cases; AC-3/AC-4 are commands and an unchanged-file check. F1 is a judgement.
- Context: OK. Quotes of D-04-35, D-04-36 item 1, D-04-39 and D-04-40 checked against
  `docs/stories/epic-04/decisions.md`: verbatim; nothing next to them binds the story.
  NFR-005/006/007, FR-050/051 and ADR-001 are met by the unchanged, moved specs (Out of scope).
- Faithfulness: OK. Nothing added beyond D-04-35/39/40; the 14 top-level folders and 12 flat
  parts follow D-04-40 from the importer graph, and the shared `project-fields`,
  `project-load-error` and `project-table-frame` get their own folders.
- Code claims (verified by grep at 9337cdd): 51 files in `components/` (26 `.tsx` + 25 specs;
  `project-table-frame` has no spec); `index.ts` exports the 11 named mains, `server.ts` exports
  only utils; `project-goals-section` is imported only by `project-details` and
  `project-goals-gate` (same folder); `project-table-frame` by `project-table` and
  `project-table-fallback`; every `../hooks|utils|types` import and `vi.mock` path, cross-folder
  `./` import and spec self-import listed under Import rewrites exists and none is missing; no
  file outside the feature, no `src/test/` harness and no config names a Projects component
  file; guard currently lists 6 roots.
- Boundaries: OK. Pattern 08 component-folder rule, D-04-39 role folders kept, `index.ts` the
  only public entry; no BFF, session or schema touch.
- Security: OK. No route, cookie, request or log change.
- Contract: OK. No api call; the dependency's guard (`component-folders.spec.ts`) is extended as
  its `GUARDED_ROOTS` design intends.
- Design (web): OK. No visible change, no string, no mockup; the Next.js doc cited
  (`02-project-structure.md` → "Store project files outside of `app`") exists.
- Conventions: OK. No new convention; precedent of `features/contributions`, `features/auth`.
- Size and quality: OK. Justified size exception (mass rename) per story Notes; no copied rule
  text, no code.
- Risk: OK. `normal`, as in `backlog.md`.
