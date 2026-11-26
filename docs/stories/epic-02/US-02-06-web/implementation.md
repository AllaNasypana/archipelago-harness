---
artifact_type: implementation_report
story: US-02-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T22:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/tests.md, version: 1 }
---

# US-02-06-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File                                                   | Change                                                                                                                             | AC         |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `features/projects/components/project-page-header.tsx` | Optional `subtitle`; `h1` and subtitle in one `div.min-w-0`                                                                        | AC-2       |
| `features/projects/index.ts`                           | `ProjectPageHeader` export (already added by TEST_FIRST, kept)                                                                     | AC-2       |
| `features/projects/components/create-project-form.tsx` | Actions div: removed `border-t border-border pt-6`                                                                                 | AC-3, AC-4 |
| `app/[locale]/(protected)/projects/layout.tsx` (new)   | Segment layout with the page column `max-w-6xl`; `LayoutProps<'/[locale]/projects'>`                                               | AC-1, AC-4 |
| `app/[locale]/(protected)/projects/[id]/layout.tsx`    | Deleted (column moved up; one home for the class string)                                                                           | AC-1, AC-4 |
| `app/[locale]/(protected)/projects/create/page.tsx`    | Fragment: `ProjectPageHeader` (back link from `appShell.nav.projects`, title, subtitle), then the card `max-w-3xl` around the form | AC-1, AC-2 |

Next.js doc read for the layout convention:
`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`.
No stubs were listed in `tests.md` beyond the index export. No new key, class, component or BFF change.

## Deviations from the plan

None.

## Green run

Commands in `apps/web` (`format:check` at the root):

| Command                    | Result                                                          |
| -------------------------- | --------------------------------------------------------------- |
| `pnpm lint`                | exit 0; 0 errors, 1 pre-existing warning (`priority-field.tsx`) |
| `pnpm typecheck`           | exit 0                                                          |
| `pnpm test`                | exit 0; 200 files, 2950 tests passed, 0 failed                  |
| `pnpm build`               | exit 0                                                          |
| `pnpm format:check` (root) | exit 0                                                          |

`max-w-6xl flex-col gap-6` appears once under `app/**/projects/` (the new layout).

## Test repairs

| File                                                     | What changed                                                                                  | Why technical                                                                                                   |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `app/[locale]/(protected)/projects/create/page.spec.tsx` | `element.className` became `element.props.className` (3 places: card lookup, no-column check) | A React element has no `className`; typecheck failed and the card lookup never matched. Expectations unchanged. |

## Notes for review

- Manual checks AC-1, AC-4 (NotFound column) and AC-5 stay `not met` in `tests.md`: no browser here; for the human at acceptance (wide viewport, missing-id NotFound, 360 px).
- Pattern 06 wording ("nearest segment `layout.tsx` that covers them") is promoted at HUMAN_ACCEPTANCE (spec Open points).
- Edit and EPIC-06 onboarding inherit the divider removal (plan Impact).
