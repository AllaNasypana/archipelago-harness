---
artifact_type: specification
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T11:20:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/clarification.md, version: 1 }
risk: normal
---

# US-00-11-web — Show Access Denied for another Workspace's resource

## Summary

A signed-in user who opens a Project page (Details, Edit, and the re-read after Archive/Restore)
of another Workspace sees an in-shell Access Denied page (`403`, lock icon, Go to Dashboard)
that names nothing of the Project, instead of "Project not found". `404` and malformed IDs keep
"not found", with a new sentence. web-patterns §6 is rewritten so later resource pages follow it.

## Acceptance criteria

- **AC-1** Given a Project page by ID (Details or Edit), when NestJS answers `403 forbidden` for
  the read, then inside the app shell (Projects sidebar item active) the content is the page-level
  block: lock icon, `403`, title "You don't have access to this page", sentence "It belongs to
  another workspace. Check the link, or go back to your Dashboard.", and **Go to Dashboard**
  (primary, link to `/<locale>/dashboard`). The same holds when the re-read after Archive/Restore
  answers `403`. _(PRJ-AC-036, ADR-011, D-02-18, D-02-19, C1, C2, FR-045)_
- **AC-2** Given the Access Denied page, then it shows no Project name, Priority, Description or
  other detail, no page header, back link or action on the Project, and the response carries only
  `{ code }` from the BFF read. _(NFR-002, ADR-011 item 2, D-02-18)_
- **AC-3** Given an ID with no Project (`404 project_not_found`) or a malformed ID
  (`400 validation_failed`), then the page still shows the Project "not found" page (title
  "Project not found" unchanged) with the sentence "Check the link, or open it from your
  Projects." / "Перевірте посилання або відкрийте його зі списку проєктів." _(PRJ-AC-036, D-02-18, C4)_
- **AC-4** Given the Access Denied page, then every string exists in `en` and `uk`, and the
  document title is "Access denied · Archipelago" / "Немає доступу · Archipelago", overriding the
  page's own `generateMetadata` title. _(BR-032, FR-044, D-02-19, C3)_
- **AC-5** Given a 360 px viewport, then the page has no horizontal scroll, and **Go to
  Dashboard** is keyboard-operable with a visible focus ring. _(NFR-006, NFR-005)_

## Out of scope

- Edit Save (`PATCH`) answering `403`: unreachable in the MVP, keeps `errors.unexpected` (R7).
- Any api change (R11); BFF routes under `app/api/projects/[id]/**` already map `403`.
- Rewriting DONE stories US-02-03-web AC-3 and US-02-05-web AC-6: superseded for `403` only, their
  tests change where the code does (`require-project.spec.ts`, any spec asserting Not Found for
  `403`).
- A log line for the refusal: the api logs it (ADR-011, D-02-16, R9); the web logs nothing.
- Other resource pages (Goals, Contributions): none exist; they follow web-patterns §6 later.
- Sources not needed by this story: PRJ-BR-006 only informs the C4 wording (no "deleted"); epic §4
  `[id]`/locale rules and mobile/localization gates are met by AC-3..AC-5; ADR-008 status→code and
  ADR-001 are met by the existing mapping and test style; no route or URL changes.

## Design — web

### Route

| Item        | Decision                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mechanism   | `requireProject` calls `forbidden()` (`next/navigation`) for `403 forbidden`; `app/[locale]/(protected)/forbidden.tsx` renders the block (C1). Docs: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/forbidden.md`, `.../03-file-conventions/forbidden.md`, `.../05-config/01-next-config-js/authInterrupts.md`                                                                |
| Config      | `next.config.ts` → `experimental.authInterrupts: true`, next to `globalNotFound`                                                                                                                                                                                                                                                                                                                 |
| Status      | before streaming Next.js returns `403`; after streaming starts it stays `200`; `noindex` injected in both (forbidden.md). Pages read inside `<Suspense>` (§6), so `200` + `noindex` is the expected result, as for `notFound()`                                                                                                                                                                  |
| Page column | `forbidden.tsx` sits outside `projects/layout.tsx`, so it wraps the block in its own `<div className="page-column">` (as `(protected)/error.tsx` does)                                                                                                                                                                                                                                           |
| Sidebar     | follows the URL (`isActivePath`, unchanged): `/projects/<id>` and `/edit` keep Projects active                                                                                                                                                                                                                                                                                                   |
| Split       | `project_not_found`, `validation_failed` → `notFound()` (unchanged `projects/[id]/not-found.tsx`); `forbidden` → `forbidden()`; session codes → `redirectIfSessionEnded` first; other codes → `null`                                                                                                                                                                                             |
| Plan checks | the plan verifies (from the cited docs, and by a dev run if it can) that: it works with `cacheComponents: true`; a `(protected)` boundary catches a call made inside `<Suspense>` in a gate; status/`noindex` as above. If any check fails, fall back to a `requireProject` "forbidden" outcome rendered by each gate (clarification Q1 option b), and say so in the plan; the ACs do not change |

### Components

| File                                                               | Role                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/layout/access-denied-page.tsx` (new)               | `AccessDeniedPage`, `'use client'`, mirrors `NotFoundPage`: `<title>{messages.accessDenied.pageTitle}</title>` + `PageStateBlock` (icon `Lock`, tone `bg-warning-soft text-warning`, code `403`, title, text, `ButtonLink` to `/${locale}/dashboard` labelled `notFound.goToDashboard`) |
| `src/app/[locale]/(protected)/forbidden.tsx` (new)                 | composition only: `.page-column` wrapping `<AccessDeniedPage />`; takes no props                                                                                                                                                                                                        |
| `src/features/projects/utils/require-project.ts` (changed)         | split as in Route; `NOT_FOUND_CODES` loses `forbidden`; doc comment updated                                                                                                                                                                                                             |
| `src/features/projects/components/project-not-found.tsx`           | unchanged (text comes from messages)                                                                                                                                                                                                                                                    |
| `next.config.ts` (changed)                                         | flag as in Route                                                                                                                                                                                                                                                                        |
| `apps/web/docs/patterns/06-suspense.md` (changed)                  | the §6 bullet "A missing or foreign resource read…" is rewritten: `404` and `400` → `notFound()`, `403` → `forbidden()` and the `(protected)/forbidden.tsx` boundary; keep the `200` + `noindex` and shared page-column notes; cite US-00-11-web                                        |
| `apps/web/docs/patterns/07-bff-errors.md`, `docs/design/README.md` | not edited by this story unless they state "403 as not found"; the README note "changes a built rule" is the design owner's text                                                                                                                                                        |

No `components/ui` change: `PageStateBlock` and `ButtonLink` are reused. `AccessDeniedPage` is
in `components/layout` beside `NotFoundPage`/`PageErrorPage` (08-file-roles: generic, no feature
import; only `@/features/i18n`). No hook, no state, no `useMemo` (01-react-compiler).

### Form

None.

### UI states

| State                                | Shows                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------- |
| Access denied                        | the block of AC-1 inside the shell; no page header, no Project data     |
| Project not found                    | `ProjectPageHeader` + `StateBlock` as built, with the new `text` (AC-3) |
| Load error (`null`)                  | unchanged: the gate's existing error state                              |
| Loading / empty / success / disabled | not applicable: the block is static; its only control is a link         |

### Design

- Mockup `docs/design/mockups/system-pages/02-access-denied.html`, state Access denied (in shell,
  Projects active); `01-not-found.html` state Resource (as built) for AC-3. Confirmed as drawn (C2).
- Block, frame, `h1.page-title` with `tabIndex={-1}` and no programmatic focus move, " · " titles:
  D-02-19 (all inside `PageStateBlock`). In the shell it is a `.card` in the page column, no page
  header above (D-02-19).
- Action `ButtonLink` default (primary) variant (design README Actions). No new token, class or
  style: `bg-warning-soft text-warning` already exists in the token set (verify in the plan; if it
  does not, list the token as the new one under `globals.css` per 09-styles).

### Strings

New namespace `accessDenied` in `en.json` and `uk.json` (strict parity test `utils/messages.spec.ts`):

| Key                                        | en                                                                             | uk                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `accessDenied.title`                       | You don't have access to this page                                             | У вас немає доступу до цієї сторінки                                                     |
| `accessDenied.text`                        | It belongs to another workspace. Check the link, or go back to your Dashboard. | Вона належить іншому робочому простору. Перевірте посилання або поверніться до дашборду. |
| `accessDenied.pageTitle`                   | Access denied · Archipelago                                                    | Немає доступу · Archipelago                                                              |
| `projects.details.notFound.text` (changed) | Check the link, or open it from your Projects.                                 | Перевірте посилання або відкрийте його зі списку проєктів.                               |

The action label reuses `notFound.goToDashboard` (R8); the code `403` is not a message.

### BFF and data

- No route handler or api-client call is added or changed. `getProject(id)` already returns
  `{ ok: false, error: { code: 'forbidden' } }` for `403`; `requireProject` is the one decision
  point for Details, Edit and their post-Archive/Restore re-read (`router.refresh()` re-runs the gate).
- A `403` carries only `{ code }`, so nothing of the Project can reach the block (AC-2).
- Session effects: none; `redirectIfSessionEnded` still runs before the split.
- Tests (12-tests; `server-only`/`next/navigation` mocks as in the existing `require-project.spec.ts`):
  `require-project.spec.ts` (`403` row now asserts the `forbidden()` signal, `404`/`400` still
  `NEXT_NOT_FOUND`, session codes redirect first); `access-denied-page.spec.tsx` (en and uk: heading
  level 1 by name, `403`, text, link name/href `/<locale>/dashboard`, `<title>`, no Project data);
  `forbidden.spec.tsx` (`.page-column` wrapper, as `error.spec.tsx`); a `project-not-found` spec
  row for the new sentence; messages parity. AC-5 is covered by markup (no fixed widths, the shared
  block's mobile classes) and the link's shared focus variant, not a viewport test; a manual
  360 px check at acceptance is the evidence for "no horizontal scroll".

### Accessibility

- One `h1` (the title, `tabIndex={-1}`, no focus move); lock icon `aria-hidden`; `403` is text, so
  the status is not conveyed by color alone (NFR-005).
- Keyboard path: Tab reaches **Go to Dashboard** (a real link), Enter follows it; focus ring from the
  shared `ButtonLink` variant (09a).
- 360 px: `PageStateBlock` stacks actions full width below `sm`; no horizontal scroll (NFR-006).

## Open points

- `bg-warning-soft` / `text-warning` presence is confirmed by the plan (see Design).
- The `403` HTTP status on the document is not asserted by a test (streaming makes it `200`); the
  plan decides if the dev-run check of it is recorded as a manual row.
- Fallback (b) would touch both gates; the plan states it only if a check fails.
