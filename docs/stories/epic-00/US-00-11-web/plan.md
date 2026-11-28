---
artifact_type: implementation_plan
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T11:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/spec-review.md, version: 1 }
---

# US-00-11-web — Plan

## Approach

`requireProject` (the one decision point for Details, Edit and the post-Archive/Restore re-read)
stops folding `forbidden` into `notFound()` and calls Next.js `forbidden()`. One new boundary,
`(protected)/forbidden.tsx`, renders a new `AccessDeniedPage` (sibling of `NotFoundPage`) built on
`PageStateBlock` and `ButtonLink`, inside the shell. The only config change is
`experimental.authInterrupts: true`. Strings are one namespace plus one changed sentence; the §6
pattern bullet is rewritten. No api, BFF route, hook or style change: the smallest way to meet
D-02-18 / D-02-19 with one boundary for every later resource page (Q1 a).

## Changes

Order: config → utils → messages → components → boundary → docs.

| #   | File (create / modify)                               | What and why                                                                                                                                                                                                                                                         | AC         |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `apps/web/next.config.ts` (modify)                   | `experimental.authInterrupts: true` beside `globalNotFound`                                                                                                                                                                                                          | AC-1       |
| 2   | `src/features/projects/utils/require-project.ts` (m) | `NOT_FOUND_CODES` → `project_not_found`, `validation_failed`; after `redirectIfSessionEnded`: `forbidden` → `forbidden()`, those two → `notFound()`, else `null`. Signature unchanged: `requireProject(locale: Locale, id: string): Promise<Project \| null>`        | AC-1..3    |
| 3   | `src/features/i18n/messages/en.json`, `uk.json` (m)  | namespace `accessDenied` (`title`, `text`, `pageTitle`); change `projects.details.notFound.text` (spec Strings)                                                                                                                                                      | AC-3, AC-4 |
| 4   | `src/components/layout/access-denied-page.tsx` (c)   | `AccessDeniedPage(): JSX.Element`, `'use client'`; as `NotFoundPage` plus `<title>` as in `PageErrorPage`: `Lock`, `bg-warning-soft text-warning` (tokens exist in `src/styles/theme.css`), code `403`, `accessDenied.*`, `ButtonLink` with `notFound.goToDashboard` | AC-1,2,4,5 |
| 5   | `src/app/[locale]/(protected)/forbidden.tsx` (c)     | `export default function Forbidden()`, no props: `.page-column` around `<AccessDeniedPage />` (as `error.tsx`)                                                                                                                                                       | AC-1, AC-2 |
| 6   | `apps/web/docs/patterns/06-suspense.md` (m)          | rewrite the "missing or foreign resource" bullet: 404/400 → `notFound()`; 403 → `forbidden()` + `(protected)/forbidden.tsx` (needs `authInterrupts`); keep `200` + `noindex` and page-column notes; cite US-00-11-web                                                | AC-1, AC-3 |

Paths in rows 2-5 are under `apps/web/`. Not changed: `project-not-found.tsx`, both gates,
`get-project.ts`, BFF routes, `07-bff-errors.md`, `docs/design/README.md`, `web-patterns.md`
(no 403 text in them; edit only if the implementor finds one).

## Impact

- `require-project.spec.ts`: the `[403, 'forbidden']` row leaves "calls notFound()" for its own
  test (US-02-03-web AC-3 superseded for `403` only, D-02-18). No gate spec asserts Not Found for
  `403`.
- `project-not-found.spec.tsx`: `TEXTS` sentences change with the messages.
- US-02-05-web AC-6 re-read: same `requireProject`, no code change.
- Unchanged: `404`/`400` reach `projects/[id]/not-found.tsx`; session codes redirect first; load
  errors return `null`; sidebar follows the URL (`isActivePath`).
- Risk: `authInterrupts` is experimental (decided, Q1 a; `globalNotFound` already is).

## Migration

None.

## Decisions

Docs: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/` → `04-functions/forbidden.md`,
`03-file-conventions/forbidden.md`, `05-config/01-next-config-js/authInterrupts.md`.

- **Mechanism:** `forbidden()` + `forbidden.tsx` (Q1 a, D-02-18). No new library or ADR.
- **Plan check 2, inside `<Suspense>`:** met by the docs. `forbidden.md` "Calling `forbidden()`
  after streaming has started" calls it from a function awaited by a component in `<Suspense>`;
  it propagates "to the nearest `forbidden` boundary… even though the page shell has already been
  sent". The gates have that shape. The boundary is a child of the `(protected)` layout, so the
  shell stays.
- **Plan check 3, status:** `403` before streaming, `200` after, `noindex` in both
  (`file-conventions/forbidden.md`); gates stream, so `200` + `noindex`, as `notFound()`.
- **Plan check 1, `cacheComponents`:** the docs state no incompatibility; the throw is in the
  render path of an awaited gate, as `notFound()` is. jsdom cannot prove it, so manual row M1
  does. If M1 fails: fall back to Q1 (b) (`requireProject` returns a "forbidden" outcome, each
  gate renders the block) and report it; the ACs do not change.
- **Not swallowed:** both gates `await requireProject` and none wraps it in `try/catch`
  (`forbidden.md` "Good to know").
- **Title (AC-4):** React `<title>` in the block (`PageErrorPage` precedent); `generateMetadata`
  stays.
- **Tokens:** `--color-warning(-soft)` exist; no `globals.css` change (09-styles).

## AC → test matrix

Tests under `apps/web/src/`.

| AC   | Level     | Test file                                                 | Cases                                                                                                                                                                                                     |
| ---- | --------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit      | `features/projects/utils/require-project.spec.ts`         | `403 forbidden` → `forbidden()` called, `notFound()` not; session codes redirect first; the row also covers the Archive/Restore re-read (F3); 500/401/429 → `null`, neither signal                        |
| AC-1 | component | `components/layout/access-denied-page.spec.tsx` (new)     | en and uk: h1 by name, `403`, sentence, link name and href `/<locale>/dashboard`                                                                                                                          |
| AC-1 | component | `app/[locale]/(protected)/forbidden.spec.tsx` (new)       | block inside `.page-column`; h1 and link present (as `error.spec.tsx`)                                                                                                                                    |
| AC-2 | component | the two new specs                                         | no Project name, Priority or Description text; no back link, one link, no button. `{ code }`-only error already proven by `lib/api/get-project.spec.ts` (F1), unchanged                                   |
| AC-3 | unit      | `features/projects/utils/require-project.spec.ts`         | `404 project_not_found`, `400 validation_failed` → `NEXT_NOT_FOUND`, `forbidden()` not called; `500 project_not_found` still branches on code                                                             |
| AC-3 | component | `features/projects/components/project-not-found.spec.tsx` | en/uk new sentence; title unchanged                                                                                                                                                                       |
| AC-4 | unit      | `features/i18n/utils/messages.spec.ts` (existing)         | en/uk parity of `accessDenied.*` and the changed key                                                                                                                                                      |
| AC-4 | component | `access-denied-page.spec.tsx`                             | `<title>` "Access denied · Archipelago" / "Немає доступу · Archipelago"; strings equal `getMessages(locale)`                                                                                              |
| AC-5 | component | `access-denied-page.spec.tsx`                             | link is role link, `userEvent.tab()` focuses it                                                                                                                                                           |
| AC-1 | manual M1 | `tests.md`                                                | `next dev`, foreign Project on Details, Edit and after Archive/Restore refresh: block in shell, Projects active, no page header; note response status. Evidence: screenshot + status. Fail → fallback (b) |
| AC-4 | manual M2 | `tests.md`                                                | `document.title` on Details and Edit of a foreign ID, en and uk, equals the Access denied title, not "Project · Archipelago" (F2). Evidence: console value                                                |
| AC-5 | manual M3 | `tests.md`                                                | 360 px: no horizontal scroll; Tab shows a visible focus ring on Go to Dashboard, Enter follows it. Evidence: two screenshots                                                                              |

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/web`, after
`pnpm --filter @archipelago/web prisma:generate`):

- `pnpm --filter @archipelago/web build` (new flag and boundary compile with `cacheComponents`).
- `pnpm format:check` on the changed files.
- M1–M3: the implementor performs them only if its tools can run `next dev` with a foreign
  Project; otherwise they stay `not met` for the human at `HUMAN_ACCEPTANCE`.
