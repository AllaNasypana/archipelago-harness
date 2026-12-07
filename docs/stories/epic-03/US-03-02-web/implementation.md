---
artifact_type: implementation_report
story: US-03-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T12:36:40Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T12:34:02Z, from: REVIEW, key: implementation_issues }
---

# US-03-02-web — Implementation

Paths under `apps/web/src/`. Plan row numbers in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `components/ui/page-header.tsx` [3] | `PageHeader` = old `ProjectPageHeader`, `PAGE_TITLE_ID`; old file and spec deleted | 7 |
| `components/ui/detail-row.tsx`, `priority-badge.tsx` [5, 7] | Moved from `features/projects/components`; badge imports `Priority` from `types` | 7 |
| `lib/utils/priority-badge-class.ts` [6], `hooks/use-retry-load.ts` [8] | Moved and renamed; old files and specs deleted | 7 |
| `features/projects/*` [2, 4, 9, 10] | `Priority` re-export, `PRIORITIES satisfies`, `PROJECT_TITLE_ID` deleted; imports repointed; `ProjectPageHeader` dropped from `index.ts`; `priorityOptions` read from the top level | 5, 7 |
| `app/[locale]/(protected)/projects/page.tsx`, `create/page.tsx` [9] | `PageHeader` | 7 |
| `features/i18n/messages/en.json`, `uk.json` [10] | `projects.form.priorityOptions` → top-level `priorityOptions`; new `goals.details.*` per Spec § Strings | 5, 7 |
| `features/i18n/constants.ts`, `utils/format-date.ts`, `utils/format-number.ts`, `index.ts` [12-15] | `LOCALE_TAGS`, `formatCalendarDate` (UTC), `formatPercent`; exported | 5, 6 |
| `components/ui/banner.tsx` [17] | `action` under the description (`mt-2`); `wrap-anywhere` on title and text | 3, 5 |
| `components/ui/progress-bar.tsx`, `styles/components.css` [18, 19] | Native `<progress>`, class `.progress-bar` (track and fill, webkit and moz) | 1 |
| `lib/api/get-goal.ts` [20] | `getGoal`, `isGoalBody`, `Goal`; as `get-project.ts`; drops `version`, `createdAt`, `projectId` | 1, 4 |
| `features/goals/types.ts`, `utils/goal-view-state.ts`, `require-goal.ts` [21, 22] | `BannerKind` type; `progressHint`, `bannerKind`; `requireGoal` as `requireProject` | 2-4 |
| `features/goals/components/*` [23-28] | Status badge, progress, banner, details, load error, not found, fallback (mockup 09 Loading), gate | 1-5 |
| `components/ui/details-skeleton.tsx` | `DetailsSkeleton({ header, cards })` (client, `common.loading`): one home of the details-page skeleton; Goal and Project fallbacks pass bar sizes | 4 |
| `components/ui/description-text.tsx` | `DescriptionText({ text, emptyText })`: stored description or muted placeholder; used by Goal and Project details | 1 |
| `features/projects/components/project-details-fallback.tsx`, `project-details.tsx` | Use `DetailsSkeleton` (same bar sizes) and `DescriptionText` (same classes); no behaviour change | 7 |
| `features/goals/index.ts` [29] | Stub kept as written (final) | 4 |
| `app/[locale]/(protected)/goals/layout.tsx`, `[id]/page.tsx`, `[id]/not-found.tsx` [30, 31] | Page column, `generateMetadata`, gate in `Suspense`, Not Found | 1, 4 |

`types/priority.ts` [1] was already final. Every stub of `tests.md` is replaced or deleted; none left.

## Deviations from the plan

- `GoalStatusBadge` is a client component (`useI18n`), since its props are only `status` (plan row 23); `GoalDetails` still renders on the server.
- Plan rows 3-8 used move; plain `mv`/`rm` instead of `git mv` (Git writes are not allowed to this stage). The result is the same files.
- Next.js guides named in the plan (`forbidden`, `not-found`, `generate-metadata`) were not re-read: the gate, page and route files copy the committed `projects/[id]` equivalents, which use the same APIs, and no new Next.js API was introduced.
- Review R1/R2: `project-details-fallback.tsx` and `project-details.tsx` (not in plan Changes) now use the shared `components/ui` pieces; output markup and classes unchanged; their specs pass unedited. The fallbacks lost `'use client'` (no hooks; `DetailsSkeleton` is the client leaf).

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/web test` | 0 | 298 files, 4432 tests passed, 0 failed (re-run after review) |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web lint` | 0 | 0 errors, 2 warnings in files this story does not change (`edit-project.spec.tsx`, `priority-field.tsx:37` aria-invalid) |
| `pnpm format:check` | 0 | clean |
| `pnpm --filter @archipelago/web build` | 0 | built (round 1; not re-run) |
| plan § Checks greps |  | no `project-title`, `PROJECT_TITLE_ID`, `ProjectPageHeader`, `useRetryProjectLoad`, `form.priorityOptions` outside specs (only the function name `focusProjectTitle` matches); no `style={{` in `features/goals` or `progress-bar.tsx` |

The file count fell from 301 to 298: three old specs moved with their code (`tests.md` Tests).

## Test repairs

None.

## Feedback addressed

| Finding | Change |
| --- | --- |
| R1 | `GoalDetailsFallback` draws mockup 09 Loading (`w-16` back, `w-72` title; card of 4 bars; card with `h-2` progress bar). The shared frame moved to `components/ui/details-skeleton.tsx`; Projects points at it with its old sizes |
| R2 | Description paragraph (and its muted empty branch) moved to `components/ui/description-text.tsx`, used by both details pages. A component, not a `components.css` class: `project-details.spec.tsx:114` asserts `whitespace-pre-line`, `break-words` on the paragraph |
| R3 | `BannerKind` moved to `features/goals/types.ts`, imported with `import type` |
| R4 | `projects.list.filters` and `columns` back on one line in `en.json` / `uk.json`; no longer in the diff |
| R5 | Declined (optional): `GoalStatusBadge` stays a client component |
| R6 | No action (reviewer verified the guides) |
| R7 | No action: the AC-5 manual check is the human's at acceptance |

## Notes for review

- AC-5 manual check (320-1440 px, en/uk, long names, `<progress>` in Chrome and Safari) stays `not met` in `tests.md`: no browser available to this stage. The human makes it at acceptance.
- `/<locale>/goals` has no page until US-03-04-web: the back link shows Not Found (plan Impact).
- `GoalDetails` shows the status badge both in the title and in the Status row, and the Archived badge in both places (AC-3).
- Promotion items (patterns 09/10, module map) are for acceptance (Spec § Open points).
