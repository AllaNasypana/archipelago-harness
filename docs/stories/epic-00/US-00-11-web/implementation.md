---
artifact_type: implementation_report
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T11:11:34Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/tests.md, version: 1 }
---

## Changes

Paths under `apps/web/`.

| File                                             | Change                                                          | AC            |
| ------------------------------------------------ | --------------------------------------------------------------- | ------------- |
| `next.config.ts`                                 | `experimental.authInterrupts: true`                             | AC-1          |
| `src/features/projects/utils/require-project.ts` | `forbidden` -> `forbidden()`; 404/400 codes -> `notFound()`     | AC-1, AC-3    |
| `src/features/i18n/messages/en.json`, `uk.json`  | `accessDenied` namespace; new `projects.details.notFound.text`  | AC-3, AC-4    |
| `src/components/layout/access-denied-page.tsx`   | stub replaced: `Lock` block, 403, `<title>`, one Dashboard link | AC-1, 2, 4, 5 |
| `src/app/[locale]/(protected)/forbidden.tsx`     | stub replaced: `.page-column` around the block                  | AC-1, AC-2    |
| `docs/patterns/06-suspense.md`                   | missing/foreign resource bullet rewritten (404/400 vs 403)      | AC-1, AC-3    |

## Deviations from the plan

None.

## Green run

| Command                                    | Exit | Result                                                             |
| ------------------------------------------ | ---- | ------------------------------------------------------------------ |
| `pnpm --filter @archipelago/web lint`      | 0    | 0 errors, 2 warnings (existing, `priority-field.tsx` and one more) |
| `pnpm --filter @archipelago/web typecheck` | 0    | clean                                                              |
| `pnpm --filter @archipelago/web test`      | 0    | 259 files, 3820 passed, 0 failed                                   |
| `pnpm --filter @archipelago/web build`     | 0    | compiles with `authInterrupts` and `cacheComponents`               |
| `prettier --check` (changed files)         | 0    | clean                                                              |

## Test repairs

None.

## Notes for review

- Manual M1-M3 not performed (no browser / seeded foreign Project in this run); they stay `not met` for HUMAN_ACCEPTANCE. M1 decides whether `forbidden()` works under `cacheComponents`; if it fails, fall back to Q1 (b) per plan.
- Next.js docs used: `04-functions/forbidden.md`, `03-file-conventions/forbidden.md`, `05-config/01-next-config-js/authInterrupts.md` (as cited in the plan).
- `next build` does not exercise the 403 render path.
