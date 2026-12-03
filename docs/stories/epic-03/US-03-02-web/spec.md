---
artifact_type: specification
story: US-03-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T12:03:38Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T12:02:27Z, from: SPEC_REVIEW, key: changes_required }
---

# US-03-02-web — Goal Details page

## Summary

A signed-in user sees one Goal read-only at `/<locale>/goals/[id]`, read on the server; no actions yet. Also adds the ADR-020 formatters and scan, a `<progress>` primitive, and moves generic Project pieces to shared homes.

## Acceptance criteria

- **AC-1** Given my Active Goal, when I open `/goals/[id]`, then the page shows a back link "Goals" to `/<locale>/goals`, the Name as `h1` with Priority and Status badges, a Details section (Project as a link to `/<locale>/projects/{project.id}`, Description or "No description", Priority as `P1 · hint`, Status, Deadline or "No deadline"), a Progress section (percentage text plus a decorative `<progress>`) and a Contributions section with its empty block; no tabs, Activity feed, Delete or action buttons. _(FR-016, GOAL-AC-37, §6.1 corr. 7, 8, D-03-17, D-03-18, C3)_
- **AC-2** Given an Active Goal at 100 with `archived` and `project.archived` false, then the Progress section shows the 100% hint; otherwise no 100% hint; given a Completed Goal (archived or not), then the locked-progress hint and the Completed badge (check icon). Nothing is computed, only read. _(GOAL-AC-22, GOAL-AC-25, BR-010, BR-011, C4, AGENTS.md §3.2)_
- **AC-3** Given an archived Goal (Project active), then the Archived badge in the title and Status row and an info banner saying read-only; given a Goal of an archived Project (Goal not archived), then a warning banner naming the Project with the link "Go to the project", and an Archived badge beside the Project link in Details; given both, the warning banner says to restore the Project first, with the same link, and both Archived badges. _(GOAL-AC-29, BR-011, §2.4, §6.1 corr. 6)_
- **AC-4** Given an unknown or malformed ID (`404 goal_not_found`, `400 validation_failed`), then the in-shell Not Found block; given another Workspace's Goal (`403 forbidden`), the existing Access Denied page; given `session_invalid` / `session_expired`, the session-ended redirect; while pending, skeletons; any other failure, the Error block with "Try again" (re-reads). _(GOAL-AC-39, GOAL-AC-42, NFR-002, ADR-011, D-02-18)_
- **AC-5** Given `en` and `uk`, then the Deadline reads "Nov 23, 2026" / "23 лист. 2026 р.", the percentage "72%", every new text exists in both locales, and at 320 px the page has no horizontal scroll (long names wrap). _(BR-032, ADR-020, NFR-005, NFR-006)_
- **AC-6** Given the ADR-020 functions, then a spec scans non-spec files of `apps/web/src` and fails on a formatting call outside `features/i18n`, except one named exception. _(ADR-020 "One place", C1)_
- **AC-7** Given the moved header, detail row, Priority badge, retry hook and priority labels, then Projects renders and behaves as before, except that its `h1` id is `page-title` (was `project-title`); its specs, moved with the code, pass with unchanged assertions apart from the edits listed under Shared homes. _(C2)_

## Out of scope

- Actions, dialogs, disabled Restore Goal: US-03-06/07/08-web.
- Overdue and "today": US-03-12-web (ADR-014). Contributions content, Update Progress, Progress History: EPIC-04/05 (D-03-05). Goals List: US-03-04-web (the back link shows Not Found until then, C5).
- FR-049: no toast; banners are inline state. NFR-002 is enforced by NestJS; the web maps `403`. No form, no shared vectors (ADR-004).

## Design — web

### Route

- `app/[locale]/(protected)/goals/[id]/page.tsx`: not `async`, passes unawaited `params` to the gate inside `<Suspense fallback={<GoalDetailsFallback />}>` (pattern 06); `generateMetadata` awaits `resolveLocale(params)` and returns `goals.details.pageTitle`.
- `goals/layout.tsx`: `.page-column` around page and `not-found.tsx`. No `loading.tsx`.
- `goals/[id]/not-found.tsx` renders `GoalNotFound`. `404`/`400` → `notFound()`; `403` → `forbidden()` (existing `(protected)/forbidden.tsx`).
- Next.js docs `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/` `forbidden.md`, `not-found.md`, `generate-metadata.md`; `authInterrupts` already on.

### Components

`features/goals/` (pattern 08); `index.ts` exports `GoalDetailsGate`, `GoalDetailsFallback`, `GoalNotFound`.

- `components/goal-details-gate.tsx` — async: `resolveLocale(params)`, `await params`, `requireGoal`; `GoalDetails` or `GoalLoadError`.
- `components/goal-details.tsx` — server-safe: `PageHeader` (back `appShell.nav.goals`), `GoalBanner`, Details card, `GoalProgress`, Contributions card (`StateBlock inline`, `Calendar`).
- `components/goal-status-badge.tsx` — Active `badge badge-success`; Completed `badge badge-info` + `Check` icon.
- `components/goal-banner.tsx` — `Banner` per `bannerKind`; Project link through the new `action` slot (`GuardedLink` + `ArrowRight`).
- `components/goal-progress.tsx` — section with `aria-labelledby`; `.numeric` percentage + `ProgressBar`; hint per `progressHint` (locked: `Lock` icon).
- `components/goal-load-error.tsx` (client) — `PageHeader`, `StateBlock` (`CircleAlert`), `Button` "Try again" (`useRetryLoad`).
- `components/goal-not-found.tsx` (client) — `PageHeader` titled "Goal", `StateBlock` (`SearchX`).
- `components/goal-details-fallback.tsx` (client) — skeletons as mockup Loading, `role="status"` `common.loading`.
- `utils/require-goal.ts` — as `requireProject`: `cache(getGoal)`, `redirectIfSessionEnded`, `forbidden()`, `notFound()` for `goal_not_found` / `validation_failed`, else `null`.
- `utils/goal-view-state.ts` — pure `progressHint(goal): 'locked' | 'at-max' | null` and `bannerKind(goal): 'archived' | 'project-archived' | 'both-archived' | null`.
  - `progressHint`: `completed` → `locked`; `active`, `progress === 100`, not `archived`, not `project.archived` → `at-max` (C4); else `null`.
  - `bannerKind`: both archived → `both-archived`; `archived` → `archived`; `project.archived` → `project-archived`; else `null`.

Shared homes (C2; no behaviour change; specs move with the code):

- `project-page-header.tsx` → `components/ui/page-header.tsx` `PageHeader`, markup unchanged, exporting `PAGE_TITLE_ID = 'page-title'` (one `h1` per page); `PROJECT_TITLE_ID` is removed; `focus-project-title.ts` and `project-table-frame.tsx` import `PAGE_TITLE_ID`.
  - Allowed Projects spec edits (AC-7), nothing else: the literal `'project-title'` → `'page-title'` in `project-details.spec.tsx:252`, `use-project-state.spec.tsx:89`, `project-state-actions.spec.tsx:45`; `PROJECT_TITLE_ID` → `PAGE_TITLE_ID` imports in `project-table-fallback.spec.tsx`, `project-table.spec.tsx`; `ProjectPageHeader` → `PageHeader` imports.
- `detail-row.tsx` → `components/ui/detail-row.tsx`.
- `priority-badge.tsx` → `components/ui/priority-badge.tsx`. `Priority` gets one home, new `src/types/priority.ts` (`'P1' | 'P2' | 'P3'`, D-03-15); `projects/types.ts` re-exports it instead of deriving it; `PRIORITIES` stays in `projects/constants.ts`, typed `satisfies readonly Priority[]`. `src/types` imports no feature.
- `utils/priority-badge-class.ts` → `src/lib/utils/priority-badge-class.ts`.
- `hooks/use-retry-project-load.ts` → `src/hooks/use-retry-load.ts` (`useRetryLoad`, same API); the two Projects Error components use it. `src/hooks/use-page-retry.ts` (`usePageRetry`) already wraps a retry in a transition: the plan decides whether `useRetryLoad` builds on it or replaces it.
- `projects.form.priorityOptions` → top-level `priorityOptions` (same keys and text), read by `PriorityField`, `ProjectDetails`.
- Remove `ProjectPageHeader` from `projects/index.ts`; `projects/page.tsx`, `projects/create/page.tsx` and their specs import `PageHeader`.

New `components/ui` pieces:

- `Banner` gains optional `action?: ReactNode` under the description (`mt-2`), and its title and description get `wrap-anywhere` (a Project name, pattern 09); text still breaks at spaces first.
- `progress-bar.tsx`: `ProgressBar({ value })` → `<progress max={100} value={value} aria-hidden="true" className="progress-bar" />`.
- `.progress-bar` in `styles/components.css`: `h-2 w-full max-w-md appearance-none overflow-hidden rounded-full`; track `bg-pressed`, fill `bg-primary` on `::-webkit-progress-bar`, `::-webkit-progress-value`, `::-moz-progress-bar`. No inline style (D-03-18, pattern 09); US-03-04-web reuses it.

### Form

None; the page is read-only.

### UI states

- **Loading:** `GoalDetailsFallback`.
- **Content:** AC-1 to AC-3. Description `null` → muted "No description", else as Project Details (block `p` in the `min-w-0` `dd`); Deadline `null` → muted "No deadline", else `formatCalendarDate`.
- **Not Found:** `GoalNotFound` (`400`/`404`). **Access Denied:** existing page (`403`).
- **Error (expected read failure):** `GoalLoadError`; button `isLoading` while the retry is pending.
- **Empty:** only the Contributions block. No form, so no Validation Error state.

### Design

- Mockup `epic-03-goals/09-goal-details.html`, the story's states (story UI line); ignore Overdue, dialogs, actions. Template: header, optional banner, one `.card` per section.
- Corrections §6.1 1, 6, 7, 8, 9 and README "Archived parent" applied; app shell is the existing `(protected)` layout (D17).
- Badges: Priority `PriorityBadge`; Status `badge-success` / `badge-info`; Goal Archived and Project Archived `badge-neutral`. Status row shows the status badge and, if archived, the Archived badge.
- New class: `.progress-bar` only; no raw colors.

### Formatting (ADR-020, `features/i18n`)

- `constants.ts`: `LOCALE_TAGS = { en: 'en-US', uk: 'uk-UA' }`.
- `utils/format-date.ts`: `formatCalendarDate(locale: Locale, isoDate: string): string` — `Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeZone: 'UTC' })` of `${isoDate}T00:00:00Z`; never local time.
- `utils/format-number.ts`: `formatPercent(locale: Locale, value: number): string` — `Intl.NumberFormat(tag, { style: 'percent' })` of `value / 100`.
- Exported from `index.ts`. Specs normalize whitespace: `2026-11-23` → "Nov 23, 2026" / "23 лист. 2026 р."; `2026-01-05` and `2026-12-31` (no day shift); `0`, `72`, `100` → "0%", "72%", "100%" in both.
- `utils/intl-scan.spec.ts`: non-spec `.ts`/`.tsx` under `apps/web/src` outside `features/i18n/`; fails on `Intl\.(DateTimeFormat|NumberFormat|PluralRules|RelativeTimeFormat|ListFormat)` or `toLocale(String|DateString|TimeString)\(`. One exception: `features/auth/utils/browser-time-zone.ts` (detection, not display); a self-check fails if it no longer matches.

### Strings

New `goals.details.*` in `en.json`/`uk.json` (parity test; `formatMessage`; no plurals). Back link reuses `appShell.nav.goals`; loading reuses `common.loading`. Format: key — en | uk.

- `pageTitle` — Goal · Archipelago | Ціль · Archipelago
- `heading` — Goal | Ціль
- `detailsTitle` — Details | Деталі
- `project` — Project | Проєкт
- `description` — Description | Опис
- `noDescription` — No description | Без опису
- `priority` — Priority | Пріоритет
- `status` — Status | Статус
- `deadline` — Deadline | Дедлайн
- `noDeadline` — No deadline | Без дедлайну
- `statusActive` — Active | Активна
- `statusCompleted` — Completed | Виконана
- `archived` — Archived | Архівна
- `projectArchived` — Archived | Архівний
- `progressTitle` — Progress | Прогрес
- `progressLocked` — Progress is locked while the goal is completed. Reopen the goal to change it. | Прогрес заблоковано, доки ціль виконана. Відкрийте ціль знову, щоб змінити його.
- `progressAtMax` — The goal is at {percent}. It stays active until you mark it as completed. | Ціль досягла {percent}. Вона залишається активною, доки ви не позначите її виконаною.
- `contributionsTitle` — Contributions | Внески
- `contributionsEmptyTitle` — No contributions yet | Внесків ще немає
- `contributionsEmptyText` — Time you invest in this goal will appear here. | Тут зʼявиться час, який ви вкладете в цю ціль.
- `archivedTitle` — This goal is archived | Ця ціль в архіві
- `archivedText` — It is read-only: you can't edit it, add contributions or update its progress. Restore it to make changes. | Вона доступна лише для перегляду: її не можна редагувати, додавати до неї внески чи оновлювати прогрес. Відновіть її, щоб вносити зміни.
- `projectArchivedTitle` — The project “{project}” is archived | Проєкт «{project}» в архіві
- `projectArchivedText` — This goal is read-only until the project is restored. Restore the project first. | Ця ціль доступна лише для перегляду, доки проєкт не відновлено. Спочатку відновіть проєкт.
- `bothArchivedTitle` — This goal and its project are archived | Ця ціль і її проєкт в архіві
- `bothArchivedText` — Restore the project “{project}” first, then restore the goal. | Спочатку відновіть проєкт «{project}», а потім — ціль.
- `goToProject` — Go to the project | Перейти до проєкту
- `loadError.title` — Couldn't load the goal | Не вдалося завантажити ціль
- `loadError.text` — Check your connection and try again. | Перевірте зʼєднання та спробуйте ще раз.
- `loadError.retry` — Try again | Спробувати ще раз
- `notFound.title` — Goal not found | Ціль не знайдено
- `notFound.text` — Check the link, or open it from your Goals. | Перевірте посилання або відкрийте її зі списку цілей.

`priorityOptions` keeps its current en and uk text.

### BFF and data

No route handler and no TanStack Query: the Goal is read in the gate (epic §7, ADR-019, pattern 06).

- `lib/api/get-goal.ts` (`server-only`), as `get-project.ts` (bearer, `no-store`, timeout, never throws or logs): `getGoal(id): Promise<Result<Goal>>`; path `satisfies GetGoalData['url']`. Expected failures: `[401, session_invalid]`, `[401, session_expired]`, `[403, forbidden]`, `[404, goal_not_found]`; fields `['id']` (dependency spec Errors).
- `Goal` = `Pick<GoalDetailsResponseDto, 'id' | 'name' | 'description' | 'priority' | 'status' | 'archived' | 'progress' | 'deadline'>` plus `project: Pick<GoalProjectDto, 'id' | 'name' | 'archived'>`. `isGoalBody` checks types, `priority` P1–P3, `status` `active|completed`, `progress` integer 0–100, `deadline` `null` or `YYYY-MM-DD`; a mismatch → `unexpectedFailure`. `version`, `createdAt`, `projectId` are dropped.
- The browser sees no NestJS body and no token (AGENTS.md §3.3, pattern 07).

### Accessibility

- `h1` (`PAGE_TITLE_ID`, `tabIndex={-1}`) holds the name; sections use `aria-labelledby`; Details is a `dl`.
- Never color alone: badges have text (Completed also an icon); banners an icon and a title.
- Back link, Project link and "Go to the project" are `GuardedLink`s with `link` (pattern 09a).
- `<progress>` is `aria-hidden`; the percentage text carries the value.
- 320 px, where a name wraps: Goal name in the moved `PageHeader` title (unchanged `min-w-0` span); Project name link in Details (a flex item beside its badge) `link wrap-anywhere`; Project name in the banner title and text via `Banner`'s `wrap-anywhere`. No new `break-words`.

## Tests (ADR-001, pattern 12)

- `lib/api/get-goal.spec.ts`: 200 → only UI fields; each expected failure; bad body (`progress` 101, `deadline` `2026-1-5`, no `project`); thrown fetch. _(AC-1, AC-4)_
- `require-goal.spec.ts`: each code → value, `notFound`, `forbidden`, redirect, `null`. _(AC-4)_
- `goal-view-state.spec.ts`: status × archived × project.archived × progress 99/100. _(AC-2, AC-3)_
- Component specs: details, progress, banner, status badge (role and name, `en`/`uk`; no button, tab or Delete). _(AC-1 to AC-3, AC-5)_
- Load error (retry), not found, fallback, gate, page, `not-found` page. _(AC-4)_
- `progress-bar.spec.tsx`; `banner.spec.tsx` (action present and absent; title and text `wrap-anywhere`). _(AC-1, AC-3, AC-5)_
- `format-date.spec.ts`, `format-number.spec.ts`, `intl-scan.spec.ts`, messages parity. _(AC-5, AC-6)_
- Moved specs (`page-header`, `detail-row`, `priority-badge`, `priority-badge-class`, `use-retry-load`) and only the Projects spec edits listed under Shared homes. _(AC-7)_
- Manual, at acceptance: every mockup state at 320, 360, 640, 1024, 1440 px, `en`/`uk`, with unbroken 120-character Goal and Project names, both parent-archived banners included: no horizontal scroll; `<progress>` matches mockup 09 in Chrome and Safari. _(AC-5)_

## Open points

- Promote at acceptance: pattern 10 formatting rule and scan exception; `<progress>` and shared `PageHeader`/`DetailRow`/`PriorityBadge` in pattern 09; module map `goals` → delivered.

## Feedback addressed

- **F1** AC-7 states the id change; Shared homes lists the allowed spec edits.
- **F2** `Banner` title and text `wrap-anywhere`; Accessibility rewritten; manual check and `banner.spec` cover it.
- **F3** AC-3 names both badges. **F4** `usePageRetry` named; plan decides. **F5** `Priority` union in `src/types`.
