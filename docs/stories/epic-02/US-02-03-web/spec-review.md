---
artifact_type: specification_review
story: US-02-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T20:47:32Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-03-web — Spec review

## Verdict

PASS — the blocking `params` finding is resolved: the page reads no `params`, and the gate resolves `locale` and `id` inside `<Suspense>`. Two small non-blocking points remain for the plan.

## Previous round (v1)

| #     | Status   | Where it is fixed in v2                                                                                                                                                              |
| ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1    | resolved | Route: the page is not `async`. It passes the unawaited promise to `ProjectDetailsGate`, and the fallback is a client leaf on `useI18n()`. A build check is under Tests.             |
| F2–F7 | resolved | `'{id}'` constant; `Pick<ProjectResponseDto, …>` in `lib/api`; `redirectIfSessionEnded(): Promise<void>` via `index.ts`; title in manual check 1; inline Goals block; one back link. |

## Findings

| #   | Severity     | Area       | Spec location                          | Finding                                                                                                                                                                                                                                             | Fix                                                                                                                                                                  |
| --- | ------------ | ---------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Design     | Design → "New tokens or classes: none" | The mockup's skeleton (`_shared/mockup.js`: `block animate-pulse rounded-sm bg-pressed`) appears seven times in the fallback. No home for it exists in `src/styles` or `components/ui`. Pattern 09 says a set used a second time moves to its home. | The plan names one home for the skeleton class set, for example a `.skeleton` class in `components.css` or a `components/ui` primitive. Then "none" no longer holds. |
| F9  | non-blocking | Boundaries | `utils/require-project.ts`             | Says "`403`/`404`/`400` → `notFound()`" by status. Pattern 07 maps failures by `code`, and `apiFailure` already turns an unexpected status/code pair into `unexpected`.                                                                             | Branch on `forbidden`, `project_not_found` and `validation_failed`. The specs assert the code and status pairs.                                                      |

## Checked

- **Coverage:** OK. Story AC-1–5, C1–C4 and every Spec-checklist item are covered. AC-6 rests on D-02-05 and PRJ-AC-035.
- **Testability:** OK. Every AC has its own test, a manual check (360 px, title, end-to-end landing, not found in both locales) or the build check.
- **Context:** OK. I re-checked PRJ-AC-013/014/015/036 and PRJ-BR-015 (epic), and D-02-05 (`decisions.md`). The quotes match their sources. The neighbour PRJ-AC-037 is backend only. Every Sources quote is met or listed under Out of scope.
- **Faithfulness:** OK. The copy matches mockup 03 (`active`, `archived`, `loading`, `error`) in `en` and `uk`. The Priority row matches `HINTS` through `priorityOptions.*.{label,hint}`. The mockup's Edit/Archive/Restore buttons are not built, per the story Notes.
- **Boundaries:** F9. Business rules stay in NestJS. `lib/api` imports no feature. The `projects` feature reaches `auth` only through `index.ts`. No BFF route or Provider holds Project data. `redirectIfSessionEnded` keeps `requireAccount`'s behaviour, including `session_missing` → clear route.
- **Next.js:** OK. `params.js` `makeHangingParams`, `building.md` "Prerender validation" and `generate-metadata.md` "With Cache Components" support the Route design. `not-found.md`: the segment `not-found.tsx` sits between `loading` and `page` in the same segment, so `notFound()` from the gate reaches it inside the shell.
- **Security:** OK. 403, 404 and 400 render the same page (NFR-002, C1). Nothing is logged and no token reaches the client. A read-only page has no CSRF surface.
- **Contract:** OK. The path, the D-02-10 fields and the error codes (400 `id`, 401, 403, 404) match US-02-03-api. No shared vectors are needed on either side.
- **Design (web):** F8. The shell is unchanged. The page uses the `max-w-6xl` column and one `.card` per section. The badge classes follow Foundations. Every key has `en` and `uk`.
- **Conventions:** OK. No new project-wide convention. `next/root-params` is explicitly not used. No dates are shown.
- **Size and quality:** OK. The story is small. `Banner` (pattern 09) and the feature-local `StateBlock` are justified.
- **Risk:** OK (`normal`).
