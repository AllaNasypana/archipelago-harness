---
artifact_type: specification
story: US-02-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T20:43:23Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
feedback:
  - { at: 2026-11-26T20:43:23Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-02-03-web — Project Details page

## Summary

A protected page `/<locale>/projects/<id>` reads one Project through `GET /api/v1/projects/:id` (US-02-03-api) on the server and shows Name, Priority, Description, status and an empty Goals section. An Archived Project gets a badge and a read-only notice. Loading, load-error and one shared not-found page (unknown, foreign, malformed ID) are covered. No Edit, Archive, Restore, Delete, dates, Activity tab or aggregate progress.

## Acceptance criteria

- **AC-1** Given my Active Project, when I open `/<locale>/projects/<id>`, then I see its Name with a Priority badge in the title, a Details card (Description, muted "No description" when `null`; Priority "P1 · High focus"; Status Active) and a Goals card "No goals yet"; no Activity tab, aggregate progress, date, Delete, Edit, Archive or Create Goal control. _(PRJ-AC-013, PRJ-AC-039, PRJ-BR-005, PRJ-BR-006, D-02-01, D-02-06, D-02-10, C2)_
- **AC-2** Given my Archived Project, then the title carries an Archived badge, Status shows Archived, an info banner says it is read-only, and no edit, archive, restore or create action is offered. _(PRJ-AC-014, PRJ-BR-015, UF-05, BR-009)_
- **AC-3** Given an ID with no Project (`404`), a Project of another Workspace (`403`) or a malformed ID (`400`), then the same localized "Project not found" page appears inside the app shell with a link to Projects and no Project data. _(PRJ-AC-036, NFR-002, ADR-011, C1)_
- **AC-4** Given the Project is being read, a skeleton with a polite "Loading…" status is shown; given the read fails (timeout, `5xx`, unreadable body, unexpected code), a recoverable error state with "Try again" re-reads the page without a full reload; no invented data. _(PRJ-AC-015)_
- **AC-5** Given a 360 px viewport, the page has no horizontal page scroll (a long Name and Description wrap); every string exists in `en` and `uk`; the page title is "Project · Archipelago" / «Проєкт · Archipelago». _(NFR-006, NFR-005, BR-032, D-01-18, C3)_
- **AC-6** Given the session ended (`session_invalid`, `session_expired`, `session_missing`), the request takes the same redirect as `requireAccount` and no Project data reaches the browser; the page's static frame prerenders (no request data outside `<Suspense>`). _(PRJ-AC-035, NFR-002, D-02-05)_

## Out of scope

- PRJ-AC-029 / §4 "Restore", "Edit and Archive actions": US-02-05-web (Archive, Restore) and US-02-04-web (Edit).
- PRJ-BR-005, PRJ-AC-013, UF-02 step 4, UF-05 step 2 "associated Goals": EPIC-03; the section is empty (D-02-01 b).
- BR-009 write blocks: no write exists on this page; refusals are api stories.
- FR-012 landing, D-02-13 navigation and query keys: Create navigates already; landing is a manual check. FR-013 and the back link's filter parameter: US-02-02-web (C4).
- ADR-011 403 vs 404 distinction: hidden on purpose (C1). `createdAt`, `version`, "Last updated": not shown; the adapter drops them.

## Design — web

### Route

- **Page** `app/[locale]/(protected)/projects/[id]/page.tsx`, Server Component, **not `async`, reads no `params`**: renders the `mx-auto flex w-full max-w-6xl flex-col gap-6` column with `<Suspense fallback={<ProjectDetailsFallback />}><ProjectDetailsGate params={params} /></Suspense>`, passing the unawaited promise (`PageProps<'/[locale]/projects/[id]'>`). Reason: `[id]` has no `generateStaticParams`, so it is a fallback param and the whole `params` promise hangs during prerender (`next/dist/server/request/params.js`, `makeHangingParams`); `params` outside `<Suspense>` fails `next build` (`01-app/02-guides/building.md` "Prerender validation"; `01-app/01-getting-started/08-caching.md`: pass the params promise down and await it below). Same shape as pattern 06's unawaited `searchParams`.
- **Metadata** `generateMetadata` keeps `resolveLocale(params)` with the static `projects.details.pageTitle` (C3); it streams with the deferred content (`01-app/03-api-reference/04-functions/generate-metadata.md` "With Cache Components").
- No `loading.tsx`, no `instant` export, no session or NestJS await before the frame (pattern 06, D-02-05).
- **Not found** `projects/[id]/not-found.tsx` renders `<ProjectNotFound />` (the file takes no props; `01-app/03-api-reference/03-file-conventions/not-found.md`). After streaming starts the status stays `200` with `noindex`; accepted (C1).
- **Error** no `error.tsx`: the read returns `Result<T>`, the gate renders the error state itself.
- Proxy unchanged (protected by default, pattern 02); the shell is reused unchanged (BRD D17).

### Components

`features/projects/` (pattern 08); `index.ts` also exports `ProjectDetailsGate`, `ProjectDetailsFallback`, `ProjectNotFound`.

- `components/project-details-gate.tsx`: async, props `{ params: Promise<{ locale: string; id: string }> }`: `resolveLocale(params)`, `id` from `await params`, `requireProject(locale, id)`; `null` → `ProjectLoadError`, else `ProjectDetails`
- `components/project-details.tsx`: UI only, `getMessages(locale)`: header, `Banner` if archived, Details card `<dl>`, Goals card with the inline empty block
- `components/project-page-header.tsx`: props `{ backHref, backLabel, title, children? }`: back link (`link`, `ArrowLeft`), `h1.page-title` (`tabIndex={-1}`, `break-words`), badges; used by details, error, not found
- `components/priority-badge.tsx`: `.badge` + class from `utils/priority-badge-class.ts`
- `components/project-details-fallback.tsx`: client leaf, no props, `useI18n()`: skeleton as mockup `loading`, `aria-busy`, sr-only `role="status"` `common.loading`
- `components/project-load-error.tsx`: client leaf, `useI18n()`: header "Project", `StateBlock` (`CircleAlert`, `bg-muted text-destructive`), `Button variant="outline"` + `RefreshCw`, `isLoading` while pending
- `components/project-not-found.tsx`: client leaf, `useI18n()`: column, header "Project" with the back link to `/<locale>/projects`, `StateBlock` (`SearchX`) without action
- `components/state-block.tsx`: `StateBlock({ icon, tone, title, text, action? })` as mockup `stateBlock`: `.card` block, decorative `.status-icon`, `h2.section-title`, muted text
- `hooks/use-retry-project-load.ts`: `router.refresh()` in `useTransition`; returns `{ retry, isPending }` (pattern 13)
- `utils/require-project.ts`: server-only, like `requireAccount`: `cache`d `getProject(id)`; failure → `await redirectIfSessionEnded(locale, code)`; `403`/`404`/`400` → `notFound()`; else `null`
- `utils/priority-badge-class.ts`: pure map `Project['priority']` → P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`

- The fallback reads its locale from the i18n Provider, never from `params` (F1; pattern 10: Client Components read `useI18n()`; pattern 05). `next/root-params` is not used: it would be a new project-wide convention.
- `StateBlock` stays in the feature (error, not found; both `projects`); it moves to `components/ui` when a second feature needs it (web AGENTS.md "Shared code").
- `components/ui/banner.tsx` (second banner after `UnverifiedBanner`, pattern 09): `Banner({ title, description })`, `info` tone only (`border-info bg-info-soft`, `Info` icon, `role="status"`). `UnverifiedBanner` stays as is.
- `lib/api/get-project.ts` exports `Project = Pick<ProjectResponseDto, 'id' | 'name' | 'description' | 'priority' | 'status'>` (precedent `Account` in `get-account.ts`); no `src/types` change.
- `features/auth/utils/redirect-if-session-ended.ts`: `redirectIfSessionEnded(locale: Locale, code: string): Promise<void>`; for `session_invalid`, `session_expired`, `session_missing` it `redirect()`s to the clear route (moves `clearRoute` out of `require-account.ts`, reads `headers()`), otherwise returns. `requireAccount` calls it, behavior unchanged. Exported from `@/features/auth` `index.ts`: `require-project.ts` is reached from a component, not from a `server.ts` (pattern 08).

### Form

None: read-only, no input, no Zod schema, no shared vectors (the api spec lists none).

### UI states

- **Loading** `ProjectDetailsFallback` (AC-4).
- **Active** back link, Name + priority badge, Details card, Goals card (AC-1). A `null` description shows muted "No description" (C2); text keeps line breaks (`whitespace-pre-line break-words`).
- **Archived** as Active plus Archived title badge, Status badge Archived, info banner; no actions (AC-2).
- **Not found** header "Project" with its back link to Projects, state block; identical for 404, 403, 400 (AC-3).
- **Load error** header "Project", "Couldn't load the project", "Try again" (loading while pending; a repeated failure shows the same state) (AC-4).
- **Session end** redirect, nothing rendered (AC-6). Empty is the Goals card only; no disabled or success state exists.

### Design

- Mockup `03-project-details.html`, states `active`, `archived`, `loading`, `error`, content area only; `error` also gives the layout of not found (its note: an unknown or foreign ID is the Not Found page, C1). Save, Archive and Restore states belong to US-02-04/05-web.
- README corrections: no Activity tab, aggregate progress, Create Goal or "Last updated" (D-02-01); `max-w-6xl` column; one `.card p-6` per section. The mockup's Edit/Archive buttons are not built (story Notes).
- Goals empty block as mockup 03, no second surface and no heading: `flex flex-col items-center px-6 py-8 text-center`, `.status-icon` `bg-muted text-muted-foreground` with `Target`, `p.text-sm.font-medium` title, muted text.
- Badges: Status Active `badge-success`, Archived `badge-neutral`; the label carries the meaning. Details rows as in the mockup (`<dt>` `sm:w-32` muted, `<dd>` `min-w-0`).
- New tokens or classes: none.

### Strings

New namespace `projects.details` in `en.json` and `uk.json` (parity test). Reused: `projects.form.priorityOptions.*.hint` (Priority row is `"{label} · {hint}"`), `appShell.nav.projects` (back link), `common.loading`. Name and description are shown as stored, never translated (BR-032).

Key: en / uk.

- `pageTitle`: Project · Archipelago / Проєкт · Archipelago
- `heading`: Project / Проєкт
- `detailsTitle`: Details / Деталі
- `description`: Description / Опис
- `noDescription`: No description / Без опису
- `priority`: Priority / Пріоритет
- `status`: Status / Статус
- `statusActive`: Active / Активний
- `statusArchived`: Archived / Архівний
- `archivedTitle`: This project is archived / Цей проєкт в архіві
- `archivedText`: It is read-only. Restore it to edit it or to work on its goals. / Він доступний лише для перегляду. Відновіть його, щоб редагувати або працювати з його цілями.
- `goalsTitle`: Goals / Цілі
- `goalsEmptyTitle`: No goals yet / Цілей ще немає
- `goalsEmptyText`: Goals of this project will appear here. / Тут зʼявляться цілі цього проєкту.
- `loadError.title`: Couldn't load the project / Не вдалося завантажити проєкт
- `loadError.text`: Check your connection and try again. / Перевірте зʼєднання та спробуйте ще раз.
- `loadError.retry`: Try again / Спробувати ще раз
- `notFound.title`: Project not found / Проєкт не знайдено
- `notFound.text`: It may not exist, or you can't open it. / Можливо, його не існує або у вас немає до нього доступу.

### BFF and data

No route handler, no TanStack query: a Server Component read (D-02-05, patterns 06/07). `lib/api/get-project.ts` (server-only, model `get-account.ts`):

- `getProject(id: string): Promise<Result<Project>>`; path constant `'/api/v1/projects/{id}' satisfies GetProjectData['url']`, `{id}` replaced by `encodeURIComponent(id)`; `Authorization` from `getLiveAccessToken()`, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`; never throws, retries or logs.
- `200`: body shape-checked; only the `Project` fields returned; unreadable body → `unexpectedFailure`.
- `apiFailure` expected: `[401, session_invalid]`, `[401, session_expired]`, `[403, forbidden]`, `[404, project_not_found]`; `fields: ['id']` for `400 validation_failed`; all else `unexpected`.
- No Project data goes into a Provider, query cache or log; the ID is not logged.

### Accessibility

- Keyboard: back link and "Try again" use `link` and `Button` (`focus-ring`).
- One `h1` per state; cards are `<section aria-labelledby>`; Details is a `<dl>`.
- Status is text in a badge, never color alone; banner `role="status"`; loading `role="status"` with `aria-busy`; decorative icons `aria-hidden`.
- 360 px: one column, `min-w-0` and `break-words` on name and description.

## Tests (ADR-001, pattern 12)

- **unit** `lib/api/get-project.spec.ts`: 200 mapping and dropped fields, 401/403/404/400 codes, body shape, 5xx, timeout, URL encoding (AC-1, 3, 4, 6).
- **unit** `utils/require-project.spec.ts`: redirect on session codes, `notFound()` for 400/403/404, `null` otherwise (AC-3, 4, 6). `redirect-if-session-ended.spec.ts` plus the existing `require-account` spec: extraction keeps behavior (AC-6).
- **unit** `utils/priority-badge-class.spec.ts` (AC-1); `components/project-details.spec.tsx`: Active vs Archived, null description, priority row, Goals empty block, no action/date/Activity, en and uk (AC-1, 2, 5).
- **unit** `project-details-gate.spec.tsx`: resolves locale and id from the params promise, `null` → error, else details, redirect propagates (AC-4, 6); `project-load-error.spec.tsx`, `use-retry-project-load.spec.tsx`: "Try again" calls `router.refresh()`, pending (AC-4); `project-not-found.spec.tsx`, `project-details-fallback.spec.tsx`: copy and back link in en and uk, loading status (AC-3, 4, 5); `state-block.spec.tsx`, `banner.spec.tsx`.
- **unit** existing i18n parity spec covers `projects.details` (AC-5).
- **build** `pnpm --filter @archipelago/web build` passes prerender validation for `projects/[id]` (AC-6 static frame).
- Page and `not-found.tsx` only compose: covered by the manual checks (ADR-001 Consequences).

Manual checks at `HUMAN_ACCEPTANCE` (rows in the plan matrix, `tests.md` records them `not met` until made):

1. 360 px on Active, Archived, load-error and not-found: no horizontal page scroll; the tab title is "Project · Archipelago" in `en` and «Проєкт · Archipelago» in `uk` (AC-5).
2. Create a Project in the browser: it lands on `/<locale>/projects/<id>` with its details (D-02-13, FR-012); screenshot.
3. Open an unknown UUID, another Workspace's Project ID and `not-a-uuid` in `en` and `uk`: the same not-found page in the shell, no Project data (AC-3).

## Open points

- The back link 404s until US-02-02-web lands (C4, accepted). After `notFound()` the page keeps HTTP `200` + `noindex` (C1).
- Promote at `HUMAN_ACCEPTANCE`: "a page under a fallback param reads no `params`; the gate awaits them inside `<Suspense>`" (pattern 06); "Server read + `notFound()` + segment `not-found.tsx`" (patterns 06/07); `Banner` (pattern 09).

## Feedback addressed

- F1: Route: the page is not async and reads no `params`; the gate gets the promise and resolves locale and id inside `<Suspense>`; the fallback is a client leaf on `useI18n()`; docs cited; build check added (AC-6)
- F2: BFF and data: `'{id}'` path constant with `satisfies`, id substituted
- F3: `Project` is a `Pick<ProjectResponseDto, …>` in `lib/api/get-project.ts`; `src/types` unchanged
- F4: `redirectIfSessionEnded(locale, code): Promise<void>`, exported from `@/features/auth` `index.ts` (reason given)
- F5: Manual check 1 asserts the page title in `en` and `uk`
- F6: Goals empty block is inline markup as the mockup (no surface, no heading); `StateBlock` keeps two uses and stays in the feature
- F7: Not found keeps only the header back link; the `ButtonLink` and `notFound.back` are dropped
