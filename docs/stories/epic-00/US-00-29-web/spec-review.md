---
artifact_type: specification_review
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:22:04Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-29-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-29-web — Spec review

## Verdict

PASS — the spec covers every story AC and clarification item, its move table and import rules
match the import graph at 3bd01bc, and it adds nothing the decisions do not support.

## Findings

| #   | Severity     | Area        | Spec location     | Finding                                                                                                                                                                                                                                                          | Fix                                                                                                                                                                           |
| --- | ------------ | ----------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | AC-1, Open points | AC-1 says "exactly the 20 folders … and no other entry", but no automated test checks the folder list. The guard proves only that no flat `.tsx` is left, and Open points names `git diff -M --stat` as the evidence. This follows US-00-27-web and US-04-22-web | Owner's choice: accept the diff evidence as in the earlier area stories (recommended), or have planning add a listing assertion. Either way, REVIEW must read the rename stat |

## Checked

Verified against the code at 3bd01bc: 54 entries in `features/auth/components` (32 `.tsx`, 22
specs). Every `./` import matches the move table and the sibling-folder list under Import rules
(`new-tab-link` imported by `google-consent` and `terms-consent`, `password-checklist` imported by
`register-form` and `reset-password-form`). Role-folder imports and `vi.mock`s go to `hooks`,
`utils`, `types`, `constants` and `requests` only. No auth role file imports a component. No spec
reads a file by literal path. 23 non-spec files have `'use client'`. Outside deep imports are the 8
`app/` specs plus 4 goals/projects specs, all of top-level targets. `GUARDED_ROOTS` holds 5 roots
plus the `describe` title. Source check: D-04-35, D-04-36 item 1, D-04-39 and D-04-40 in
`docs/stories/epic-04/decisions.md` match the packet's quotes, and nothing next to them binds the
story beyond what the packet quotes (D-04-36 items 2–3 concern other stories).

- Coverage: OK. Story AC-1…AC-4, C1, C2 and every Spec-checklist item are in the spec.
- Testability: OK, except F1 (non-blocking). AC-2 is met by the `it.each(GUARDED_ROOTS)` message
  path. Reusing the existing feature-root fixture is justified.
- Context: OK. D-04-35/36/37/39/40 are met. NFR-005, FR-051, NFR-006 and NFR-007 are named Out of
  scope with a reason. D-04-37 moves nothing, which matches the code (no flat `.ts`).
- Faithfulness: OK. Nothing beyond the decisions; no rename of parts, no docs edit (R8).
- Boundaries: OK. Pattern 08 feature-component rule followed; `index.ts` and `server.ts`
  unchanged; no `lib/auth`, `app/api` or BFF change.
- Security: OK. No session, cookie or token code touched (C1).
- Contract: OK. No api call, field or mirrored rule. Folder layout and guard behaviour match the
  dependency spec US-00-27-web.
- Design (web): OK. No visible change, no strings, no mockup; Route cites the Next.js doc path.
- Conventions: OK. No new convention.
- Size and quality: OK. The size exception (mass rename) is justified in the story Notes; no
  speculative layers.
- Risk: OK. `normal`, confirmed by the owner (C1).
