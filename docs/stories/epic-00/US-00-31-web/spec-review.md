---
artifact_type: specification_review
story: US-00-31-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T18:02:39Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-31-web — Specification review

## Verdict

PASS — spec v2 fixes F1 (AC-4 now names the callers by rule, and the count it gives matches the
code); folder map, import rewrites and guard change match the code at c2a9997.

## Previous round

| #   | Status             | Note                                                                                                                                                                                          |
| --- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved           | AC-4 names "every file outside `features/goals/` that imports `@/features/goals` or `@/features/goals/server`". Re-scan at c2a9997: 31 files (29 + 2), as the spec's Feedback addressed says. |
| F2  | open, non-blocking | Kept as Open points (AC-1 evidence); still the owner's choice, carried below as F2.                                                                                                           |

## Findings

| #   | Severity     | Area        | Spec location                     | Finding                                                                                                                                                                         | Fix                                                                                                                                   |
| --- | ------------ | ----------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| F2  | non-blocking | Testability | AC-1; Open points (AC-1 evidence) | No automated check proves the exact Folder map (a part in the wrong folder still passes the guard, typecheck and tests). Same choice US-00-27-web made.                         | Owner's choice: keep (review reads `git diff -M --stat` against the Folder map), or let planning add a listing check per Open points. |
| F3  | non-blocking | Context     | context → Existing code (row 3)   | The packet says "37 files" call `@/features/goals`; the code has 31. The spec no longer relies on it (F1), so nothing downstream is affected; the packet is not re-issued here. | None required; later stages use the spec's rule-based AC-4, not the packet's number.                                                  |

## Checked

- Coverage: OK — story AC-1..AC-4, C1, every Spec-checklist item (folder map, spec names, R4,
  import rules incl. `vi.mock`, `index.ts`/`server.ts`, guard, AC-3 checks, slot, runbook Promote
  item) are in the spec.
- Testability: F2 (non-blocking); F1 resolved.
- Context: F3 (non-blocking). D-04-29, D-04-39, D-04-40 quotes match
  `docs/stories/epic-04/decisions.md`; D-04-35, D-04-36 confirmed last round; no neighbouring text
  binds the story further.
- Faithfulness: OK — nothing beyond D-04-35/39/40, D-04-29 and C1; `goal-filter-bar/` top-level
  (C1); NFR-005/006/007, FR-050/051 named Out of scope as unchanged behaviour.
- Boundaries: OK — pattern 08 component folders, flat parts (D-04-40), feature `hooks/`/`utils/`
  stay (D-04-39); `features/goals` imports nothing of `features/contributions`.
- Code claims re-verified at c2a9997: 76 files in `components/` (38 components + 38 specs); the
  only outside deep import into `components/` is `goals/(list)/page.spec.tsx:14` (the
  `goals/create/page.spec.tsx` deep imports target `utils/`, which do not move);
  `GUARDED_ROOTS` has 7 roots, its comment and `describe` title list prior roots and stories,
  and the path-naming `it.each` covers AC-2 for the new root.
- Security: OK — no route, BFF, session or cookie change.
- Contract: OK — no api call; the US-00-27-web guard is reused as its spec defines.
- Design (web): OK — no visible change, no strings, no mockup.
- Conventions: OK — none invented; Next.js doc path cited for folders outside `app/`.
- Size and quality: OK — justified size exception (story Notes, R10); no code, no copied rules.
- Risk: OK — `normal` in story and spec.
