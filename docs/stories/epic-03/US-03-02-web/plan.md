---
artifact_type: implementation_plan
story: US-03-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T12:20:00Z
produced_by: implementation-planner
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
---

# US-03-02-web — Plan

Paths are under `apps/web/src/` unless they start with `docs/`. "Spec §" = `spec.md` section.

## Approach

A server gate in `<Suspense>` reads the Goal through a new `lib/api/get-goal.ts` (same flow as `get-project.ts`) and renders read-only components. Only two pure display helpers exist (`progressHint`, `bannerKind`); nothing else is computed. The Projects pieces the page also needs (header, detail row, Priority badge and class, retry hook, priority labels) move first, as renames with unchanged markup, so Goals code imports shared homes from the start (C2). The ADR-020 formatters, the `Intl` scan, `Banner.action` and `ProgressBar` are small separate files. No BFF route, no Query, no form (Spec § BFF and data). Order: moves, shared pieces, `goals` feature, routes.

## Changes

"mv" = move with its spec (AC-7). Strings, props and rules are in the spec; rows name only the file and signature.

- **1** `types/priority.ts` (create) — `type Priority = 'P1' \| 'P2' \| 'P3'` _(AC-7)_
- **2** `features/projects/types.ts`, `constants.ts` — Re-export `Priority`; `PRIORITIES … satisfies readonly Priority[]`; delete `PROJECT_TITLE_ID` _(AC-7)_
- **3** `components/ui/page-header.tsx` (mv `project-page-header`) — `PageHeader`, props unchanged; `PAGE_TITLE_ID = 'page-title'` _(AC-7)_
- **4** `projects/utils/focus-project-title.ts`, `components/project-table-frame.tsx` — Import `PAGE_TITLE_ID` _(AC-7)_
- **5** `components/ui/detail-row.tsx` (mv) — Unchanged _(AC-7)_
- **6** `lib/utils/priority-badge-class.ts` (mv) — `priorityBadgeClass(priority: Priority): string` _(AC-7)_
- **7** `components/ui/priority-badge.tsx` (mv) — `PriorityBadge({ priority })` _(AC-7)_
- **8** `hooks/use-retry-load.ts` (mv `use-retry-project-load`) — `useRetryLoad(): { retry; isPending }`, body unchanged _(AC-7)_
- **9** Projects components that import rows 3, 5, 7, 8 — Repoint imports: `project-details`, `project-not-found`, `project-load-error`, `project-list-error`, `edit-project`, `project-table`, `projects/page`, `projects/create/page`; drop `ProjectPageHeader` from `projects/index.ts` _(AC-7)_
- **10** `i18n/messages/en.json`, `uk.json`; `priority-field.tsx`, `project-details.tsx` — `projects.form.priorityOptions` → top-level `priorityOptions`; add `goals.details.*` (Spec § Strings); readers use the new path _(AC-5, 7)_
- **11** Projects specs (edit) — Only the edits in Spec § Shared homes, plus F6 below _(AC-7)_
- **12** `features/i18n/constants.ts` — `LOCALE_TAGS: Record<Locale, string>` _(AC-5)_
- **13** `features/i18n/utils/format-date.ts` — `formatCalendarDate(locale: Locale, isoDate: string): string` _(AC-5)_
- **14** `features/i18n/utils/format-number.ts` — `formatPercent(locale: Locale, value: number): string` _(AC-5)_
- **15** `features/i18n/index.ts` — Export both formatters _(AC-5)_
- **16** `features/i18n/utils/intl-scan.spec.ts` (create) — The scan and its one exception (Spec § Formatting); walks `src` with `node:fs` _(AC-6)_
- **17** `components/ui/banner.tsx` — `action?: ReactNode` under the text; `wrap-anywhere` on title and text _(AC-3)_
- **18** `components/ui/progress-bar.tsx` (create) — `ProgressBar({ value }: { value: number })` _(AC-1)_
- **19** `styles/components.css` — `.progress-bar` (Spec § New `components/ui` pieces) _(AC-1)_
- **20** `lib/api/get-goal.ts` (create) — `getGoal(id): Promise<Result<Goal>>`, `isGoalBody(body: unknown): body is Goal`, `type Goal` _(AC-4)_
- **21** `features/goals/utils/goal-view-state.ts` — `progressHint(goal): 'locked' \| 'at-max' \| null`; `bannerKind(goal): BannerKind \| null` _(AC-2, 3)_
- **22** `features/goals/utils/require-goal.ts` — `requireGoal(locale: Locale, id: string): Promise<Goal \| null>` _(AC-4)_
- **23** `features/goals/components/goal-status-badge.tsx` — `GoalStatusBadge({ status })` _(AC-2)_
- **24** `…/goal-progress.tsx` — `GoalProgress({ locale, goal })` _(AC-1, 2)_
- **25** `…/goal-banner.tsx` — `GoalBanner({ locale, goal })`; `null` when no banner _(AC-3)_
- **26** `…/goal-details.tsx` — `GoalDetails({ locale, goal })`, server-safe _(AC-1–5)_
- **27** `…/goal-load-error.tsx`, `goal-not-found.tsx`, `goal-details-fallback.tsx` — Client components, no props; as the Projects counterparts _(AC-4)_
- **28** `…/goal-details-gate.tsx` — `GoalDetailsGate({ params }): Promise<ReactElement>` _(AC-1, 4)_
- **29** `features/goals/index.ts` — Exports `GoalDetailsGate`, `GoalDetailsFallback`, `GoalNotFound` _(AC-4)_
- **30** `app/[locale]/(protected)/goals/layout.tsx` — `.page-column` wrapper _(AC-4)_
- **31** `…/goals/[id]/page.tsx`, `not-found.tsx` — As `projects/[id]/` (Spec § Route) _(AC-1, 4)_

Every new file has its `.spec` beside it (pattern 12), except `index.ts`, `layout.tsx`, `constants.ts` and `detail-row`/`priority-badge` (covered by feature specs).

## Impact

- Projects: markup, behaviour and assertions unchanged; the `h1` id becomes `page-title` (AC-7). `projects/index.ts` loses `ProjectPageHeader`; `PROJECT_TITLE_ID` is deleted.
- **F6 (spec-review):** `project-load-error.spec.tsx` and `project-list-error.spec.tsx` change the `vi.mock` path to `@/hooks/use-retry-load` and the name to `useRetryLoad`; the `mockReturnValue` shape is unchanged (the hook API is unchanged). Specs that read `projects.form.priorityOptions` change the path only.
- `Banner` users elsewhere keep their output; long words now wrap in title and text. Re-run their specs.
- `/<locale>/goals` has no page until US-03-04-web: the back link shows Not Found (C5).
- `register-form.spec.tsx` and `browser-time-zone.spec.ts` mention `Intl`; the scan skips specs.
- Promotion (pattern 09/10, module map) is at acceptance, not here (Spec § Open points).

## Migration

None: no `bff` schema change, no new dependency.

## Decisions

- **Retry hook (F4):** move `useRetryProjectLoad` unchanged as `useRetryLoad`; keep `usePageRetry`. It returns `handleRetry` and guards re-entry, a different API for the page-error shell; merging changes Projects behaviour.
- **`Priority` (F7):** hand-written union, kept because `@archipelago/api-client` is server-only and client components import this type.
- **Progress bar:** native `<progress>` and one CSS class (clarification Q2, D-03-18, pattern 09).
- **Formatting:** `Intl` only in `features/i18n` (ADR-020, Accepted); `formatMessage` for `{percent}` and `{project}`.
- **Next.js:** `forbidden()`, `notFound()`, `generateMetadata` and unawaited `params` in `<Suspense>` as the Projects page does; guides `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/{forbidden,not-found,generate-metadata}.md`; `authInterrupts` is on. The implementor re-reads them before rows 28–31.
- No ADR and no library needed.

## AC → test matrix

- **AC-1** (unit) `lib/api/get-goal.spec.ts` — 200 → UI fields only; `deadline` null/date; bad body: `progress` 101, `2026-1-5`, no `project`
- **AC-1** (component) `features/goals/components/goal-details.spec.tsx` — back link, `h1`, badges, rows, Project link, no description/deadline; no button/tab/Delete; `uk`
- **AC-1** (component) `goal-progress.spec.tsx`, `components/ui/progress-bar.spec.tsx` — 0/72/100 text; `<progress>` value, `aria-hidden`
- **AC-2** (unit) `features/goals/utils/goal-view-state.spec.ts` — status × archived × `project.archived` × 99/100
- **AC-2** (component) `goal-progress.spec.tsx`, `goal-status-badge.spec.tsx` — at-max hint, locked hint with icon, none at 99; Completed icon and text
- **AC-3** (unit) `goal-view-state.spec.ts` — `bannerKind`: archived, project, both, none
- **AC-3** (component) `goal-banner.spec.tsx`, `goal-details.spec.tsx` — info; warning naming Project plus link; both; Archived badges in title, Status, Project row
- **AC-3** (component) `components/ui/banner.spec.tsx` — `action` present/absent; `wrap-anywhere` on title and text
- **AC-4** (unit) `lib/api/get-goal.spec.ts` — 401 ×2, 403, 404, 400 `fieldErrors.id`; thrown fetch; token failure
- **AC-4** (unit) `features/goals/utils/require-goal.spec.ts` — ok; `notFound` ×2; `forbidden`; redirect; `null`
- **AC-4** (component) `goal-load-error.spec.tsx`, `goal-not-found.spec.tsx`, `goal-details-fallback.spec.tsx`, `goal-details-gate.spec.tsx` — retry + loading state; Not Found; skeletons `role=status`; gate details or error
- **AC-4** (component) `app/[locale]/(protected)/goals/[id]/page.spec.tsx`, `not-found.spec.tsx` — fallback in Suspense; metadata `en`/`uk`; not-found renders block
- **AC-5** (unit) `features/i18n/utils/format-date.spec.ts` — `2026-11-23` en/uk; `2026-01-05`, `2026-12-31` no day shift
- **AC-5** (unit) `features/i18n/utils/format-number.spec.ts` — 0, 72, 100 in both locales
- **AC-5** (unit) `features/i18n/utils/messages.spec.ts` (existing parity) — `goals.details.*`, `priorityOptions` in both files
- **AC-5** (manual) `tests.md` row — Steps and evidence: Spec § Tests, last bullet; screenshots per width; human at acceptance
- **AC-6** (unit) `features/i18n/utils/intl-scan.spec.ts` — no hit outside `features/i18n`; exception self-check
- **AC-7** (component) moved `page-header`, `use-retry-load`, `priority-badge-class` specs; edited Projects specs — assertions unchanged, `h1` id `page-title`, retry mock renamed

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test`, `build` for `@archipelago/web`; `pnpm format:check`.
- `grep -rnE "project-title|PROJECT_TITLE_ID|ProjectPageHeader|useRetryProjectLoad|form\.priorityOptions" apps/web/src` finds nothing.
- `grep -rn "style={{" apps/web/src/features/goals apps/web/src/components/ui/progress-bar.tsx` finds nothing.
