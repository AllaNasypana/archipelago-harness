---
artifact_type: implementation_report
story: US-02-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T21:05:13Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/tests.md, version: 1 }
feedback:
  - { at: 2026-11-26T21:01:36Z, from: REVIEW, key: implementation_issues }
---

# US-02-03-web — Implementation

## Changes

Paths are under `apps/web/src/`. Plan step numbers are in brackets, then the ACs.

- `lib/api/get-project.ts` [1]: GET with the id in a `{id}` path constant. The body guard checks `priority` (`P1`/`P2`/`P3`) and `status` (`active`/`archived`) against local constants. Expected 401/403/404; `fields: ['id']`. AC 1, 3, 4, 6.
- `features/auth/utils/redirect-if-session-ended.ts` [2]: stub filled; `clearRoute` moved here. AC 6.
- `features/auth/utils/require-account.ts` [3]: calls `redirectIfSessionEnded`; behavior unchanged. AC 6.
- `features/auth/index.ts` [4]: the export line TEST_FIRST added. AC 6.
- `features/projects/utils/priority-badge-class.ts` [5]: maps priority to its badge class. AC 1.
- `features/projects/utils/require-project.ts` [6]: cached read and session redirect; `notFound()` for the 403/404/400 codes, otherwise `null`. AC 3, 4, 6.
- `features/projects/hooks/use-retry-project-load.ts` [7]: `router.refresh()` in `useTransition`. AC 4.
- `styles/components.css` [8]: adds `.skeleton`. AC 4.
- `components/ui/banner.tsx` [9]: info `Banner` with `role="status"` and an `h2`. AC 2.
- `features/projects/components/` (all of them new):
  - `state-block.tsx` [10]: a card block. With `inline` it drops the surface, uses `py-8` and renders the title as `p.text-sm.font-medium`. AC 1, 3, 4.
  - `priority-badge.tsx` and `project-page-header.tsx` [11, 12]: the badges sit inside the `h1`, as the spec asserts. AC 1, 2, 5.
  - `detail-row.tsx` [13]: `DetailRow` with `DetailRowProps`, a `<dt>`/`<dd>` row. AC 1.
  - `project-details.tsx` [13]: header, Archived badge, banner, a Details `dl` of `DetailRow`s, and Goals as `<StateBlock inline>`. AC 1, 2, 5.
  - `project-details-fallback.tsx`, `project-load-error.tsx`, `project-details-gate.tsx` [14, 15, 17]: stubs filled. AC 1, 2, 4, 6.
  - `project-not-found.tsx` [16]: header and `StateBlock`, no column wrapper. AC 3.
- `features/projects/index.ts` [18]: exports the gate, the fallback and the not-found component. AC 1, 3, 4.
- `app/[locale]/(protected)/projects/[id]/`:
  - `page.tsx` [19]: not `async`. It passes the unawaited `params` to the gate inside `<Suspense>` and has `generateMetadata`. AC 5, 6.
  - `layout.tsx` (new, not in the plan): wraps `children` in the page column `mx-auto flex w-full max-w-6xl flex-col gap-6` and reads no `params`. AC 3, 5.
  - `not-found.tsx` [20]: renders `<ProjectNotFound />`. AC 3.
- `features/i18n/messages/en.json`, `uk.json` [21]: `projects.details` with every key in the spec. AC 5.

Next.js docs: I followed the ones the plan cites (building.md, not-found.md, generate-metadata.md). The new layout follows `01-app/03-api-reference/03-file-conventions/layout.md`: the segment layout "wraps `template.js`, `error.js`, `loading.js`, `not-found.js`, and `page.js`" (see also `01-app/01-getting-started/02-project-structure.md`, "Component hierarchy").

## Deviations from the plan

- The page column moved out of `page.tsx` into a segment `layout.tsx`. The spec's "Route" section has the page render the column. One layout wraps both the page and `not-found.tsx`, so the class set has one home (review F2, pattern 09). The DOM inside the shell is unchanged.
- `DetailRow` has its own file (review F1, pattern 08).
- `StateBlock` also renders the Goals empty block, through `inline` (review F3, pattern 09). Its markup matches the spec's "Design" section: no second surface, no heading.

## Green run

Run from the repository root, with the `apps/web` Prisma client generated:

- `pnpm --filter @archipelago/web lint`: exit 0. 0 errors, 1 warning in the existing `priority-field.tsx`, which this story does not touch.
- `pnpm --filter @archipelago/web typecheck`: exit 0.
- `pnpm --filter @archipelago/web test`: exit 0. 198 files, 2936 passed, 0 failed.
- `pnpm --filter @archipelago/web build`: exit 0. `/[locale]/projects/[id]`, `/en/…` and `/uk/…` are Partial Prerender (◐), so the AC-6 frame check is met.
- `pnpm format:check`: exit 0.

All 12 new spec files pass. `require-account.spec.ts` and the i18n parity spec pass unchanged. No spec file was edited this round: the `state-block`, `project-not-found` and `get-project` spec hashes still match `tests.md`.

Manual checks (`tests.md`): 360 px, the create landing and the not-found variants were not made, because there is no browser. They stay `not met` for HUMAN_ACCEPTANCE.

## Test repairs

- `features/projects/components/project-details.spec.tsx`, repaired in round 1, nothing new this round: `toHaveTextContent('Walk daily.\nSleep well.', { normalizeWhitespace: false })`.
  - Why it is technical: jest-dom collapses whitespace in the element but not in the expected string, so an expected string with `\n` could never match.
  - The expected value is unchanged.

## Notes for review

- `requireProject` branches on `error.code`, not on the HTTP status (plan F9).
- There is no BFF route and no query cache. Project data stays on the server and reaches the browser only as rendered HTML.
- The back link to `/<locale>/projects` returns 404 until US-02-02-web ships (C4, accepted).
- No test covers the tighter enum guard in `get-project.ts`. Adding one would change which test cases run, so I did not. The existing bad-body vectors and the 200 case still pass.

## Feedback addressed

- **F1:** `DetailRow` is now in `components/detail-row.tsx` with `DetailRowProps`. `project-details.tsx` imports it directly; `index.ts` does not export it.
- **F2:** the column class set now lives only in the new `projects/[id]/layout.tsx`. It is gone from `page.tsx` and from `ProjectNotFound`, which now returns a fragment.
- **F3:** the Goals block is `<StateBlock inline icon={Target} …/>`. The `status-icon` + `size-7` markup and the muted text set now appear only in `state-block.tsx`.
- **F4 (non-blocking):** fixed. `isProjectBody` checks the `priority` and `status` unions against constants local to `lib/api`, typed with `satisfies`. It does not import the feature.
- **F5 (non-blocking):** `.skeleton` is unchanged. The human decides it at HUMAN_ACCEPTANCE.
