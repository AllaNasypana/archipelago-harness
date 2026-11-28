---
artifact_type: test_report
story: US-02-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T21:55:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/plan.md, version: 1 }
---

# US-02-06-web — Tests

## Tests

Paths under `apps/web/src/`.

| AC         | Test file                                                   | Test name                                                                                                                                                                                  | Level            |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| AC-2       | `features/projects/components/project-page-header.spec.tsx` | back link named for Projects, `href` per locale (en, uk)                                                                                                                                   | component        |
| AC-2       | same                                                        | back link precedes the title in DOM order                                                                                                                                                  | component        |
| AC-2       | same                                                        | subtitle `p.page-subtitle` in the same `min-w-0` wrapper as the h1, after it                                                                                                               | component        |
| AC-2       | same                                                        | no paragraph without a subtitle; children stay in the h1                                                                                                                                   | component        |
| AC-2       | `app/[locale]/(protected)/projects/create/page.spec.tsx`    | one `ProjectPageHeader` with `backLabel`, `backHref`, title, subtitle (en, uk)                                                                                                             | page (tree walk) |
| AC-1, AC-2 | same                                                        | card (`card w-full max-w-3xl p-6 sm:p-8`) wraps the form after the header; no `max-w-6xl` in the page                                                                                      | page (tree walk) |
| AC-2       | same                                                        | no inline h1: the header owns the title                                                                                                                                                    | page (tree walk) |
| AC-4       | same                                                        | tab title suffix kept (en, uk); unknown locale calls `notFound()`                                                                                                                          | page (tree walk) |
| AC-3       | `features/projects/components/create-project-form.spec.tsx` | Cancel's parent has no `border-t`; Cancel precedes Create Project                                                                                                                          | component        |
| AC-4       | existing create, Details, NotFound, LoadError specs         | unchanged, must stay green                                                                                                                                                                 | regression       |
| AC-1       | manual                                                      | `/en/projects/create` at 1440 px or wider beside `/en/projects/<id>` and mockup 02 Default: same left edge, card at most `max-w-3xl`, left-aligned. Evidence: screenshots. Result: not met | manual           |
| AC-4       | manual                                                      | `/en/projects/<missing id>` shows NotFound in the same column. Evidence: screenshot. Result: not met                                                                                       | manual           |
| AC-5       | manual                                                      | 360 px, `/en/projects/create`: no horizontal page scroll. Evidence: screenshot. Result: not met                                                                                            | manual           |

## Stubs

- `features/projects/index.ts`: added `export { ProjectPageHeader }` (the planned change #2, needed so the
  page spec can match the element type); IMPLEMENTATION keeps it. No other production file touched.

## Red run

Command: `pnpm exec vitest run <the three files>` in `apps/web`. Exit code 1; 6 failed, 28 passed.

- header spec, subtitle wrapper: no `subtitle` prop, text not rendered.
- page spec, header (en, uk): page renders no `ProjectPageHeader` (found 0).
- page spec, card: no `card w-full max-w-3xl p-6 sm:p-8` element (page has `card p-6 sm:p-8`).
- page spec, no inline h1: page still renders its own `h1`.
- form spec, divider: actions container still has `border-t`.

Passing on entry by design (existing behavior the story must keep): header link, order, no-`p`,
children tests; metadata and `notFound` tests; the rest of the form spec.

## Green on entry

None (not a re-entry).

## Test file hashes

| Test file                                                                | SHA-256                                                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `apps/web/src/app/[locale]/(protected)/projects/create/page.spec.tsx`    | fec771e289a8461ffafb04c05d193aa0414c42f3ddc3e6aec29f35dc72ae7c32 |
| `apps/web/src/features/projects/components/project-page-header.spec.tsx` | 8c5270379e0b602822d043dd5d6258f4236775c59a2154505c2f0f69265176a1 |
| `apps/web/src/features/projects/components/create-project-form.spec.tsx` | 2320f6354c88e5a7f3b571b5529af976a5edff71f2ad09f1bd2a2687065932d1 |
