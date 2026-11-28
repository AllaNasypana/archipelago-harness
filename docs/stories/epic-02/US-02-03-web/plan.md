---
artifact_type: implementation_plan
story: US-02-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T21:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
---

# US-02-03-web — Plan

## Approach

A Server Component read, no BFF route and no TanStack query (spec "BFF and data"). `lib/api/get-project.ts` copies the `get-account.ts` shape. `requireProject` turns the `Result` into a redirect, `notFound()` or `null`. The page is not `async` and passes the unawaited `params` to `ProjectDetailsGate` inside `<Suspense>`, so `projects/[id]` prerenders its frame (AC-6). The session-redirect logic moves out of `requireAccount` into `redirectIfSessionEnded`, so both gates share it. Presentational pieces are small components; the retry hook wraps `router.refresh()`. Spec-review F8 and F9 are answered under Decisions. All paths are under `apps/web/`.

## Changes

Order: lib → auth util → feature utils → hook → styles and ui → components → route → strings. Spec sections hold fields, copy and markup; not repeated here.

1. `src/lib/api/get-project.ts` (create) — `export type Project = Pick<ProjectResponseDto, 'id' | 'name' | 'description' | 'priority' | 'status'>`; `getProject(id: string): Promise<Result<Project>>`, model `get-account.ts`. Spec "BFF and data": `'/api/v1/projects/{id}' satisfies GetProjectData['url']`, `encodeURIComponent`, expected 401 invalid and expired, 403 `forbidden`, 404 `project_not_found`, `fields: ['id']`. Body guard: string `id`, `name`, `priority`, `status`; `description` string or `null`. (AC-1, 3, 4, 6)
2. `src/features/auth/utils/redirect-if-session-ended.ts` (create) — `redirectIfSessionEnded(locale: Locale, code: string): Promise<void>`; `redirect()`s to `/api/session/clear?locale=…[&returnTo=…]` for `session_invalid`, `session_expired`, `session_missing`, else returns. `clearRoute` moves here. (AC-6)
3. `src/features/auth/utils/require-account.ts` (modify) — replace `clearRoute` and the `if` with `await redirectIfSessionEnded(locale, code)`; behavior unchanged. (AC-6)
4. `src/features/auth/index.ts` (modify) — export `redirectIfSessionEnded` (pattern 08: reached from a component, not from a `server.ts`). (AC-6)
5. `src/features/projects/utils/priority-badge-class.ts` (create) — `priorityBadgeClass(priority: Priority): string`: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. (AC-1)
6. `src/features/projects/utils/require-project.ts` (create) — `import 'server-only'`; `requireProject(locale: Locale, id: string): Promise<Project | null>`; `cache`d `getProject`; on failure `await redirectIfSessionEnded(locale, code)`, then `notFound()` for codes `forbidden`, `project_not_found`, `validation_failed`, else `null`. (AC-3, 4, 6)
7. `src/features/projects/hooks/use-retry-project-load.ts` (create) — `useRetryProjectLoad(): { retry: () => void; isPending: boolean }`; `router.refresh()` in `startTransition` (pattern 13). (AC-4)
8. `src/styles/components.css` (modify) — add `.skeleton` (`block animate-pulse rounded-sm bg-pressed`) with a one-line comment (pattern 09, F8). (AC-4)
9. `src/components/ui/banner.tsx` (create) — `Banner({ title, description }: BannerProps)`: `role="status"`, info tone, decorative `Info` icon, `h2.section-title`. `UnverifiedBanner` untouched. (AC-2)
10. `src/features/projects/components/state-block.tsx` (create) — `StateBlock({ icon, tone, title, text, action? }: StateBlockProps)`. (AC-3, 4)
11. `src/features/projects/components/priority-badge.tsx` (create) — `PriorityBadge({ priority })`: `.badge` + `priorityBadgeClass`, shows P1/P2/P3. (AC-1)
12. `src/features/projects/components/project-page-header.tsx` (create) — `ProjectPageHeader({ backHref, backLabel, title, children? })`; hook-free. (AC-1, 2, 3, 4, 5)
13. `src/features/projects/components/project-details.tsx` (create) — `ProjectDetails({ locale, project }: ProjectDetailsProps)`: header, Archived badge, `Banner`, Details `<dl>`, Goals empty block. (AC-1, 2, 5)
14. `src/features/projects/components/project-details-fallback.tsx` (create) — client leaf, `ProjectDetailsFallback()` on `useI18n()`, uses `.skeleton`. (AC-4, 5)
15. `src/features/projects/components/project-load-error.tsx` (create) — client leaf, `ProjectLoadError()`, uses #7, `Button` `isLoading={isPending}`. (AC-4)
16. `src/features/projects/components/project-not-found.tsx` (create) — client leaf, `ProjectNotFound()`, back link to `/<locale>/projects`. (AC-3)
17. `src/features/projects/components/project-details-gate.tsx` (create) — async `ProjectDetailsGate({ params }: { params: Promise<{ locale: string; id: string }> })`; `null` → `ProjectLoadError`, else `ProjectDetails`. (AC-1, 2, 4, 6)
18. `src/features/projects/index.ts` (modify) — export `ProjectDetailsGate`, `ProjectDetailsFallback`, `ProjectNotFound`. (AC-1, 3, 4)
19. `src/app/[locale]/(protected)/projects/[id]/page.tsx` (create) — not-async page per spec "Route"; `generateMetadata` with `resolveLocale(params)` and `projects.details.pageTitle`; typed `PageProps<'/[locale]/projects/[id]'>`. (AC-5, 6)
20. `src/app/[locale]/(protected)/projects/[id]/not-found.tsx` (create) — renders `<ProjectNotFound />`. (AC-3)
21. `src/features/i18n/messages/en.json`, `uk.json` (modify) — add `projects.details` with every key of spec "Strings". (AC-5)
22. Spec files next to #1–#17, #9, #10 (create) — see the matrix. `ProjectResponseDto` and `GetProjectData` already exist in `@archipelago/api-client`: no regeneration.

## Impact

- `requireAccount` keeps its behavior (URL, `returnTo`, `session_missing`); `require-account.spec.ts` stays green unchanged.
- Shell, `proxy.ts`, `src/types`, theme tokens, `UnverifiedBanner` and the create flow are untouched. `.skeleton` is additive.
- The back link 404s until US-02-02-web (C4, accepted). Create already navigates to this page (FR-012).
- No BFF route, query key or Provider data; the ID is never logged.
- The i18n parity spec covers the new keys.

## Migration

None.

## Decisions

- **Page not async, `params` unread**: the `[id]` fallback param hangs `params` in prerender; `apps/web/node_modules/next/dist/docs/01-app/02-guides/building.md` ("Prerender validation") and `01-app/01-getting-started/08-caching.md`.
- **`generateMetadata`** static title, streams with content: `01-app/03-api-reference/04-functions/generate-metadata.md` ("With Cache Components").
- **Segment `not-found.tsx`** with `notFound()` from the gate: `01-app/03-api-reference/03-file-conventions/not-found.md` (no props, renders in the shell). Status 200 plus `noindex` accepted (C1).
- **`router.refresh()`** for "Try again" (pattern 13); no `error.tsx` (pattern 07).
- **F8**: `.skeleton` in `components.css` (non-interactive markup used seven times, pattern 09). Supersedes spec "New tokens or classes: none"; the spec is not changed.
- **F9**: `requireProject` branches on `error.code`, not status; `apiFailure` already maps unexpected pairs to `unexpected` (pattern 07). Specs assert status plus code.
- **`Banner`** in `components/ui` (pattern 09); `StateBlock` stays in the feature. No new dependency, convention or ADR.
- **`next/root-params` not used**: the fallback reads the locale from `useI18n()` (patterns 05, 10).

## AC → test matrix

All files under `apps/web/src/`.

- AC-1, 3, 4, 6 — unit — `lib/api/get-project.spec.ts`: 200 mapped; extra fields dropped; `description: null`; bad body shape; 401 invalid and expired; 403; 404; 400 `id`; 500; timeout; id encoded in URL.
- AC-3, 4, 6 — unit — `features/projects/utils/require-project.spec.ts`: ok; session codes redirect; `forbidden`, `project_not_found`, `validation_failed` → `notFound`; 500 → `null`.
- AC-6 — unit — `features/auth/utils/redirect-if-session-ended.spec.ts`: three session codes; with and without `x-return-to`; other code returns.
- AC-6 — unit — `features/auth/utils/require-account.spec.ts` (existing): stays green.
- AC-1 — unit — `features/projects/utils/priority-badge-class.spec.ts`: P1, P2, P3.
- AC-1, 2, 5 — component — `features/projects/components/project-details.spec.tsx`: Active; Archived (badge, banner, status); null description; priority row en/uk; Goals empty block; no button, date or Activity.
- AC-4, 6 — component — `project-details-gate.spec.tsx`: locale and id from the params promise; `null` → error; project → details; redirect propagates.
- AC-4 — component — `project-load-error.spec.tsx`: copy en/uk; "Try again" calls `router.refresh`; busy while pending.
- AC-4 — hook — `features/projects/hooks/use-retry-project-load.spec.tsx`: `retry` refreshes; `isPending`.
- AC-3, 5 — component — `project-not-found.spec.tsx`: title, text, back link per locale.
- AC-4, 5 — component — `project-details-fallback.spec.tsx`: `role="status"` "Loading…" en/uk, `aria-busy`.
- AC-3, 4 — component — `state-block.spec.tsx`: title, text, optional action, icon `aria-hidden`.
- AC-2 — component — `components/ui/banner.spec.tsx`: title, description, `role="status"`.
- AC-5 — unit — `features/i18n/utils/messages.spec.ts` (existing): en/uk parity.
- AC-6 — build — `pnpm --filter @archipelago/web build`: prerender validation of `projects/[id]`.
- AC-5 — manual — 360 px on Active, Archived, load error, not found; tab title en and uk. Evidence: screenshots.
- AC-1 — manual — create a Project in the browser, it lands on its details page (D-02-13, FR-012). Evidence: screenshot.
- AC-3 — manual — unknown UUID, foreign Workspace ID, `not-a-uuid` in en and uk: same not-found page in the shell. Evidence: screenshots.

`page.tsx` and `not-found.tsx` only compose; the manual rows cover them (ADR-001).

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test`, `build` for `@archipelago/web`.
- `pnpm format:check`.
