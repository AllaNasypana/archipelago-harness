---
artifact_type: implementation_report
story: US-02-02-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T10:24:18Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-11-27T09:51:49Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-11-27T09:56:04Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-11-27T10:22:31Z, from: HUMAN_ACCEPTANCE, comment: "Create page under Activity keeps fields, Creating… and hasSucceeded after a create; reset them on hide (useLayoutEffect cleanup) with a test; propose a Promote pattern" }
---

# US-02-02-web — Implementation

## Changes

Paths under `apps/web/`; plan row numbers in brackets. All stubs of `tests.md` are replaced.

| File | Change | AC |
| ---- | ------ | -- |
| src/features/projects/constants.ts, types.ts [1-2] | `PROJECT_STATUS_FILTERS`, `ProjectStatusFilter` | AC-2 |
| src/features/projects/schemas/project-list-filter-schema.ts [3] | Zod enum with `.catch('active')` | AC-2 |
| src/lib/utils/search-params-record.ts [4] | repeated key → array | AC-2 |
| src/features/projects/utils/project-list-href.ts [5] | Active bare path, others `?status=` | AC-2 |
| src/lib/api/get-project.ts [6] | `isProjectBody` exported | AC-1 |
| src/lib/api/list-projects.ts [7] | follows `nextCursor`, `no-store` + timeout per page, repeated cursor / malformed → unexpected | AC-1, 5, 6 |
| src/features/projects/utils/require-projects.ts [8] | `cache(listProjects)`, redirect on `session_*`, else `null` | AC-4, 5 |
| src/features/projects/hooks/use-project-status-filter.ts [9] | status + 3 pills from `useSearchParams`; `StatusPill` type in `types.ts` | AC-2 |
| src/features/projects/components/project-page-header.tsx [10] | optional back link, `actions` slot | AC-1, 7 |
| components/project-status-filter(.tsx, -fallback.tsx) [11-12] | pill `Link` nav, skeleton pills | AC-2, 3, 5 |
| components/project-table(.tsx, -fallback.tsx) [13-14] | table, Archived badge flag, skeleton rows; both render the shared `project-table-frame.tsx` | AC-1, 3, 5, 7 |
| components/project-table-frame.tsx (new) | directive-free `ProjectTableFrame({ columns, busy?, children })` (`columns` typed inline in its props): card, `<table>`, `<thead>` | AC-1, 5 |
| components/project-list-empty.tsx, project-list-error.tsx [15-16] | per-status empty block; error + Try again | AC-4, 5 |
| components/project-list-gate.tsx, project-list-create-action.tsx [17-18] | server gates sharing one cached read | AC-1-5 |
| src/features/projects/index.ts [19] | exports already added by TEST_FIRST, kept | all |
| src/app/[locale]/(protected)/projects/page.tsx [20] | header + 3 `<Suspense>`, `searchParams` unawaited | all |
| src/features/i18n/messages/en.json, uk.json [21] | `projects.list.*` (19 keys) | AC-7 |
| src/features/projects/hooks/use-create-project-form.ts (round 4) | `useLayoutEffect` cleanup: when Activity hides the form after a create, `form.reset()`, `mutation.reset()`, `hasSucceeded = false`; an unsubmitted draft is kept | human comment (US-02-01 AC-3) |
| src/features/projects/components/create-project-form.spec.tsx (round 4) | 2 tests under `<Activity>`: fresh form + second create after hide/show; draft kept | same |
| docs/patterns/04-url-filters.md, docs/web-patterns.md [22] | intro and index row: pagination dropped, cursor is query state (ADR-013); server-read list bullet | AC-2 |

## Deviations from the plan

- `lib/api/list-projects.ts` types `status` from the generated `ListProjectsData['query']['status']` instead of the feature's `ProjectStatusFilter`, so `lib/` imports no feature code. Structurally identical; callers pass `ProjectStatusFilter`.
- No `components.css` change: pill classes are used once (the fallback uses only `skeleton`); the shared table classes live in `ProjectTableFrame` (§9).
- `ProjectTableFallback` renders its `role="status"` text as a sibling after the busy frame (fragment) instead of inside the card; `sr-only` is absolutely positioned, `<main>` is a plain block.
- Next.js guide paths of the plan were not re-opened; no new Next.js API beyond the existing precedents (`Suspense`, `Link`, `useSearchParams`, `PageProps`).

## Green run

Round 4, `apps/web`:

| Command | Result |
| ------- | ------ |
| `pnpm exec vitest run` | exit 0, 215 files, 3130 passed, 0 failed |
| `pnpm lint` | exit 0, 0 errors, 1 pre-existing warning (`priority-field.tsx`) |
| `pnpm typecheck` | exit 0 |
| `pnpm exec prettier --write` (2 changed files) | exit 0 |
| Red check: cleanup made a no-op, `create-project-form.spec.tsx` | 1 failed (the new "starts fresh" test), restored |

Not run: `build` (passed in round 2; round 4 adds one hook effect), `test:int` (no DB code), manual checks M1, M2 and the browser repro of the comment (no browser tool); they stay `not met`.

## Test repairs

- `src/features/projects/components/project-list-create-action.spec.tsx`: `beforeEach(() => read.mockReset())` became a block body. The arrow returned the mock, which vitest runs as the teardown, so it called the mock after the redirect test's `mockRejectedValue` and failed the test with an unhandled `NEXT_REDIRECT`. Setup/teardown defect; no expectation changed.

## Notes for review

- Header Create is hidden until the read streams (spec F3, C2); the empty Active/All block carries its own Create.
- `ProjectTable` and `ProjectListEmpty` read messages with `getMessages(locale)` (Server Components), the client leaves use `useI18n`.
- Promotion of the `06-suspense.md` server-read-list exception is left to HUMAN_ACCEPTANCE per the spec.

## Feedback addressed

| Comment | Change |
| ------- | ------ |
| Create page under Activity (`cacheComponents`) keeps fields, "Creating…" and `hasSucceeded` after a create | `useCreateProjectForm` resets form, mutation and `hasSucceeded` in a `useLayoutEffect` cleanup, only after a create (`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md` → Forms, inputs, and state: "Resetting stale status messages"; the "on submit" variant does not fit: the success state must stay until the page hides, AC-3 lock). React runs the parent cleanup before refs detach, and RHF re-applies the reset values when the inputs re-attach. |
| Test | `create-project-form.spec.tsx` → "hidden by Activity after the navigation": fresh fields, no radio, `0 / 1000`, not busy, a second create sends a second request; a draft without submit survives hide/show. Fails without the fix (Green run). |
| Promote | Proposal P2 below; not written to the patterns (HUMAN_ACCEPTANCE does it). |

## Promote (proposal)

- **P2** — new paragraph at the end of `apps/web/docs/patterns/10a-form-primitives.md` (index row 10a summary adds "; a create form resets when Activity hides it after a create"):
  `Create forms under Activity: a form that navigates to the created record stays mounted and hidden (\`cacheComponents\`). Its hook resets the form, the mutation and any success lock in a \`useLayoutEffect\` cleanup guarded by a "succeeded" ref, so an unsubmitted draft survives and a finished create starts fresh (\`02-guides/preserving-ui-state.md\`). Tested by rendering the form in \`<Activity mode>\` and toggling hidden → visible. (US-02-02-web)`
