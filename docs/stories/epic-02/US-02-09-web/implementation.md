---
artifact_type: implementation_report
story: US-02-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T18:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/tests.md, version: 1 }
---

# US-02-09-web — Implementation

## Changes

All under `apps/web/src/features/`.

| File                                             | Change                                                                                                                                                                               | AC         |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| `i18n/messages/en.json`, `uk.json`               | New `projects.list.goalsCount`: `Goals: {count}` / `Цілі: {count}`                                                                                                                   | AC-5       |
| `projects/components/project-table-frame.tsx`    | Goals `th`: `hidden … sm:table-cell sm:w-24` (dropped `w-12`)                                                                                                                        | AC-1, AC-2 |
| `projects/components/project-table.tsx`          | `tr` + `group`; Link `break-words` → `wrap-anywhere`; count `<p sm:hidden>` after the name span, outside the Link (`group-hover:text-foreground`); Goals `td` `hidden sm:table-cell` | AC-1–AC-5  |
| `projects/components/project-table-fallback.tsx` | `ROW_WIDTHS` percentage below `sm`, fixed from `sm`; small `sm:hidden` bar under the name bar; Goals `td` `hidden sm:table-cell`                                                     | AC-1–AC-3  |

## Deviations from the plan

None.

## Green run

| Command (in `apps/web`)    | Result                                                                      |
| -------------------------- | --------------------------------------------------------------------------- |
| `pnpm test`                | exit 0; 274 files, 4021 tests passed, 0 failed                              |
| `pnpm typecheck`           | exit 0                                                                      |
| `pnpm lint`                | exit 0; 0 errors, 2 warnings (existing, in files this story does not touch) |
| `pnpm format:check` (root) | exit 0                                                                      |

The 11 red tests from `tests.md` now pass. No stubs to remove.

## Test repairs

| File                                         | What changed                                                                                                                        | Why technical                                                                                                              |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `projects/components/project-table.spec.tsx` | `render` helper param `rows` typed `readonly ProjectSummary[]` instead of `readonly (typeof projects)[number][]`; type import added | `as const` literal names made the 100-char-name case fail `typecheck` (TS2322). Type only; no expectation or case changed. |

The test file hash in `tests.md` differs from the repaired file for this reason.

## Notes for review

- Manual check M1 (360 px / 1024 px, en/uk, all filters and loading) is `not met`: no browser tool here. The human makes it at HUMAN_ACCEPTANCE.
- Hover contrast: the count line switches to `text-foreground` on row hover (plan Decisions, F2); no `theme.spec.ts` change.
- Prisma generate was not re-run; typecheck and tests passed without it.
