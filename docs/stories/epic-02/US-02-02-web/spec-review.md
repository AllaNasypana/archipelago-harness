---
artifact_type: specification_review
story: US-02-02-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T09:37:29Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
---

## Verdict

PASS. F8 is resolved: the gate and the filter hook now give the schema the same input for a repeated `status`. F9 is addressed, and no new blocking finding was raised.

## Previous findings (v3)

- **F8** resolved. The new `src/lib/utils/search-params-record.ts` returns an array for a repeated key. This matches the page `searchParams` shape (`03-api-reference/03-file-conventions/page.md` l.115: `?a=1&a=2` → `{ a: ['1','2'] }`). Both callers therefore fall back to Active. Tests cover it in `search-params-record.spec.ts` and in a repeated-key case in `use-project-status-filter.spec.tsx`. The §4 doc change names the helper.
- **F9** resolved. AC-5 is labelled (a)–(c), and the test rows are tagged.

## Findings

| #   | Severity | Area | Spec location | Finding | Fix |
| --- | -------- | ---- | ------------- | ------- | --- |

None.

## Checked

- **Coverage: OK.** Story AC-1…AC-5, C1–C4, Q5 (a) and every Spec-checklist item are in the spec. Story AC-4 maps to spec AC-4 and AC-5, story AC-5 maps to AC-7, and the D-02-13 inclusion is covered by AC-6 plus manual observation (1).
- **Testability: OK.** Every AC has test rows. AC-5 clauses are separable. The manual rows (1) and (2) are marked `not met`.
- **Context: OK.** I re-checked these quotes against their sources: PRJ-BR-002 and PRJ-BR-004 (epic l.36, l.38), PRJ-AC-015 (l.166), D-02-15 (`decisions.md` l.201–208) and ADR-013 "Unpaged lists" (l.47–49). They match, and no adjacent rule binds the story. No context_gap.
- **Faithfulness: OK.** Nothing is added without support. The repeated-cursor stop is a loop guard, ADR-018 Web holds (no re-sort), and the Out of scope list matches the clarification.
- **Boundaries: OK.**
  - The adapter is in `lib/api`, modelled on `get-project.ts`. `isProjectBody` exists there (l.18) and is only exported.
  - The gates are inside `<Suspense>`. `cache(listProjects)` mirrors `require-project.ts`, and `useRetryProjectLoad` is reused as it is.
  - File roles follow §8, and the new helper sits in `lib/utils`. There is no BFF route and no TanStack query (C1).
- **Security: OK.** Tokens stay server-side. `session_*` → `redirectIfSessionEnded` (D-02-05). Nothing is logged, and no cookie or mutating route changes.
- **Contract: OK.** `listProjects`, the `status` values, `cursor`, the default `limit`, `{ items, nextCursor }` and the `401` codes match US-02-02-api AC-1/2/5/7; `400` maps to unexpected. No mirrored field, so no vectors (D-02-15, api R14).
- **Design (web): OK.** Mockup 01 states and the README corrections are applied. The C2/C3 departures and the Create-in-Loading departure are stated with reasons. Every new key has `en` and `uk`, and `{name}` interpolation already exists (`descriptionCounter`). `cacheComponents` and `partialPrefetching` are on in `next.config.ts`.
- **Conventions: OK.** The §4 edit is required by ADR-013, and the §6 exception is the owner's Q5 decision, promoted at HUMAN_ACCEPTANCE.
- **Size and quality: OK.** It is still a small story. The `ProjectPageHeader` change (optional back link, `actions` slot) is the minimum, and no rule text is copied.
- **Risk: OK.** `normal` matches the story.
