---
artifact_type: context
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T10:58:27Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: fb76df549286 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
---

# US-00-11-web — Context

## Story in one line

When the by-ID read of a Project page (Details, Edit) gets NestJS `403 forbidden` (a Project of
another Workspace, ADR-011), the page shows the in-shell Access Denied system page (mockup 02)
instead of the resource "not found" page; `404` and malformed IDs keep "not found" (D-02-18).
The rule in web-patterns §6 ("403, 404 and 400 alike") changes so later resource pages follow it.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-002 — Workspace isolation

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-044 — Bilingual UI (en/uk)

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### FR-045 — Global navigation (sidebar)

> - Given a signed-in user, then the sidebar shows the six main destinations in this order, followed by the Workspace group (Settings, Account), and a Collapse control.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-036

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### PRJ-BR-006

> | PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |

#### §4 — `[id]` and locale

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL. `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments.

#### §11 — QA scenario

> | Access another Workspace's Project ID | Denied |

#### Mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

#### Consequences — what a 403 reveals

> - A `403` confirms that an ID exists. IDs are UUIDv7 (ADR-005), not enumerable, so the exposure is
>   small; it is accepted with this decision.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status to code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/stories/epic-02/decisions.md

#### D-02-18 — Decision

> - **Decision:** (a). `403 forbidden` of a resource read by ID → an in-shell Access Denied page that
>   names no resource and shows nothing of it; `404` and malformed IDs stay "not found". Every later
>   resource page by ID follows it; web-patterns §6 changes. US-00-11-web delivers it and switches
>   `requireProject` for both by-ID Project pages (Details and Edit); until then US-02-04-web reads
>   through `requireProject` unchanged (backlog order note).

#### D-02-19 — Decision

> - **Decision:** The system-pages PROPOSALs of mockup 01 are confirmed as drawn and bind every
>   system page (Not Found, Access Denied, Error): one page-level block (status icon, code line,
>   `h1.page-title` with `tabIndex={-1}` and no programmatic focus move, one sentence, at most two
>   actions) is a `components/ui` component that takes its strings and actions as props (separate
>   from `StateBlock`); in the shell it is a `.card` in the page column with no page header above;
>   without the shell it sits in the `AuthLayout`-style card under the logo, English, no language
>   toggle. On a system page the sidebar item follows the URL (`isActivePath` unchanged): no item is
>   active only when the URL is under no sidebar destination. Document titles use " · ".

### docs/design/README.md

#### System pages — screen 02

> | 02 | [02-access-denied.html](mockups/system-pages/02-access-denied.html) | NestJS answers `403 forbidden` (ADR-011) | Access denied |

#### System pages — shell or not

> - **Shell or not.** A signed-in user keeps the app shell on Not Found, Access Denied and a page
>   Error. The frame without the shell is only for a URL with no usable locale (English, no
>   toggle) and for an error of the shell itself.

#### System pages — actions

> - **Actions.** Not Found and Access Denied: **Go to Dashboard** (primary). Page Error: **Try
>   again** (primary) and Go to Dashboard (`outline`). App Error: Try again only.

#### System pages — Access Denied changes a built rule

> - **Access Denied changes a built rule.** Today the web shows `403`, `404` and `400` of a
>   resource read alike as "not found" (web-patterns §6, US-02-03-web). Screen 02 would show `403`
>   as its own page; it names no resource and shows nothing of it.

#### Foundations — mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

## Existing code

| What                                                                                                                                                                                         | Where                                                                                                                                                                                                                 | Use                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `requireProject(locale, id)`: `NOT_FOUND_CODES = ['forbidden', 'project_not_found', 'validation_failed']` → `notFound()`; session codes → `redirectIfSessionEnded`; else `null` (load error) | `apps/web/src/features/projects/utils/require-project.ts`                                                                                                                                                             | the one place to split `forbidden` from the other two                                          |
| Its spec asserts `NEXT_NOT_FOUND` for `[403, 'forbidden']` (AC-3 of US-02-03-web)                                                                                                            | `.../utils/require-project.spec.ts`                                                                                                                                                                                   | that row changes on purpose (D-02-18); not a hidden defect                                     |
| `getProject(id)` maps `403 forbidden`, `404 project_not_found`, `400 validation_failed` (field `id`) to `BffError`                                                                           | `apps/web/src/lib/api/get-project.ts`                                                                                                                                                                                 | unchanged; the code is already available                                                       |
| `ProjectDetailsGate`, `EditProjectGate` both read through `requireProject` (Edit then redirects an Archived Project to Details)                                                              | `.../components/project-details-gate.tsx`, `edit-project-gate.tsx`                                                                                                                                                    | both pages get the change through the helper                                                   |
| `projects/[id]/not-found.tsx` → `ProjectNotFound` (`ProjectPageHeader` + `StateBlock`, keys `projects.details.notFound.title/text`)                                                          | `apps/web/src/app/[locale]/(protected)/projects/[id]/not-found.tsx`, `.../components/project-not-found.tsx`                                                                                                           | AC-3 "as built"; its `text` is Q4                                                              |
| `projects/layout.tsx` = `.page-column` around the pages and `not-found.tsx` of the segment                                                                                                   | `apps/web/src/app/[locale]/(protected)/projects/layout.tsx`                                                                                                                                                           | a boundary outside this segment needs its own `.page-column` (as `(protected)/error.tsx` does) |
| `PageStateBlock` (icon, tone, code, title, text, actions; `.card`, `h1.page-title tabIndex={-1}`)                                                                                            | `apps/web/src/components/ui/page-state-block.tsx`                                                                                                                                                                     | the D-02-19 block; reuse                                                                       |
| `NotFoundPage` (`SearchX`, code `404`, `notFound.*`, Go to Dashboard `ButtonLink`)                                                                                                           | `apps/web/src/components/layout/not-found-page.tsx`                                                                                                                                                                   | the sibling to mirror for an `AccessDeniedPage`                                                |
| `PageErrorPage` renders `<title>{messages.errorPage.pageTitle}</title>` inside the block and reuses `notFound.goToDashboard`                                                                 | `apps/web/src/components/layout/page-error-page.tsx`                                                                                                                                                                  | precedent for the localized document title and the shared action label                         |
| `generateMetadata` titles: `projects.details.pageTitle`, `projects.edit.pageTitle`                                                                                                           | `.../projects/[id]/page.tsx`, `.../[id]/edit/page.tsx`                                                                                                                                                                | run before the read; Access Denied must override (AC-4)                                        |
| Sidebar active: `isActivePath(pathname, locale, path)` (prefix match)                                                                                                                        | `apps/web/src/lib/utils/active-path.ts`                                                                                                                                                                               | `/projects/<id>` and `/edit` keep Projects active (AC-1) with no change                        |
| `forbidden()` / `forbidden.tsx` exist in Next 16.4.5, behind `experimental.authInterrupts` (default `false`); `experimental.globalNotFound` is already on                                    | `apps/web/next.config.ts`; docs `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/forbidden.md`, `.../03-file-conventions/forbidden.md`, `.../05-config/01-next-config-js/authInterrupts.md` | Q1                                                                                             |
| Messages `notFound.*`, `errorPage.*`, `projects.details.notFound.*` in both files; strict parity test                                                                                        | `apps/web/src/features/i18n/messages/en.json`, `uk.json`; `utils/messages.spec.ts`                                                                                                                                    | new keys go in both                                                                            |
| BFF archive/restore/PATCH routes already map `403 forbidden`                                                                                                                                 | `apps/web/src/app/api/projects/[id]/**/route.ts`                                                                                                                                                                      | unchanged; no api change (story Notes)                                                         |

## Answered by the repository

| #   | Question                                          | Answer                                                                                                                                                                                          | Source                                       |
| --- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| R1  | Does `403` get its own page at all?               | Yes, decided (a); the story text "PROPOSAL … the clarification confirms" is stale                                                                                                               | D-02-18                                      |
| R2  | Block, frame, focus, sidebar, " · " titles?       | Confirmed for every system page: `PageStateBlock` as a `.card` in the page column, no page header, `h1` `tabIndex={-1}` with no focus move, sidebar follows the URL                             | D-02-19                                      |
| R3  | Which codes stay "not found"?                     | `404 project_not_found` and `400 validation_failed` (malformed ID); only `forbidden` moves                                                                                                      | D-02-18, ADR-011, epic §4 (`[id]` is a UUID) |
| R4  | Which pages?                                      | Details and Edit (both through `requireProject`); no other by-ID page exists yet                                                                                                                | D-02-18, Existing code                       |
| R5  | What is shown of the Project?                     | Nothing: no name, fields, back link, header or actions; the BFF already returns only `{ code }`                                                                                                 | ADR-011 item 2, D-02-18, pattern 07          |
| R6  | Archive/Restore failing with `403`, then re-read? | The re-read goes through `requireProject`, so it now shows Access Denied; US-02-05-web AC-6 ("renders Not Found") and US-02-03-web AC-3 are superseded for `403` only; both DONE, not rewritten | story Notes, US-02-05-web spec AC-6          |
| R7  | Edit Save (`PATCH`) answering `403`?              | Unreachable in the MVP: a Project never changes Workspace, so a foreign ID already fails the page read; Save keeps `unexpected`; out of scope                                                   | ADR-011, `to-update-project-outcome.ts`      |
| R8  | Action label?                                     | Reuse `notFound.goToDashboard` (PageErrorPage precedent), link to `/<locale>/dashboard`                                                                                                         | design README Actions, `page-error-page.tsx` |
| R9  | Logging the refusal?                              | The api logs it (ADR-011, D-02-16); the web logs nothing                                                                                                                                        | ADR-011 Logging, pattern 07                  |
| R10 | Updating web-patterns §6?                         | In this story's change, per its Notes and D-02-18                                                                                                                                               | story Notes, D-02-18                         |
| R11 | Any api change?                                   | None; NestJS already answers `403 forbidden`                                                                                                                                                    | story Notes, US-02-03-api                    |

## Questions for the human

### Q1 [bff] — how `403` reaches the page — non-blocking

- **Question:** (a) `requireProject` calls `forbidden()` and one `(protected)/forbidden.tsx`
  (with its own `.page-column`) renders the Access Denied block, which needs
  `experimental.authInterrupts: true` in `next.config.ts`; or (b) `requireProject` returns a
  "forbidden" outcome and each gate renders the block as a value, with no config change.
- **Why it matters:** web-patterns §6 is rewritten around the choice, and every later resource
  page (Goals, Contributions) follows it. (a) mirrors the built `notFound()` rule and gives one
  boundary for all pages, but adds an experimental flag; (b) adds a branch to every gate.
- **Recommended:** (a), like `experimental.globalNotFound` already on. The plan verifies, from the
  docs cited under Existing code, that it works with `cacheComponents: true`, that a boundary in a
  route group catches a call made inside `<Suspense>`, and that the status stays `200` +
  `noindex` after streaming; if any fails, fall back to (b).

### Q2 [design] [copy] — mockup 02 as drawn

- **Question:** Confirm mockup 02's PROPOSAL as drawn: lock icon, tone `bg-warning-soft
text-warning`, code `403`, title "You don't have access to this page" / "У вас немає доступу до
  цієї сторінки", sentence "It belongs to another workspace. Check the link, or go back to your
  Dashboard." / "Вона належить іншому робочому простору. Перевірте посилання або поверніться до
  дашборду.", **Go to Dashboard** primary.
- **Why it matters:** D-02-19 confirmed only mockup 01; the sentence says the page belongs to
  another Workspace, which ADR-011 accepts (a `403` confirms the ID exists) but names no resource.
- **Recommended:** as drawn.

### Q3 [copy] — document title

- **Question:** The document title of Access Denied (AC-4): "Access denied · Archipelago" /
  "Немає доступу · Archipelago"?
- **Why it matters:** `generateMetadata` gives "Project · Archipelago" / "Edit Project · Archipelago" before the read,
  so the block must set its own title (`<title>`, PageErrorPage precedent).
- **Recommended:** the title above, in a new `accessDenied` namespace next to `notFound`.

### Q4 [copy] — the Project not-found sentence

- **Question:** The built text "It may not exist, or you can't open it." / "Можливо, його не
  існує або у вас немає до нього доступу." no longer fits once `403` leaves that page. Change it?
- **Why it matters:** AC-3 says "as built"; changing the text changes `projects.details.notFound.text`
  in both files. Projects cannot be deleted (PRJ-BR-006), so the text must not say "deleted".
- **Recommended:** change to "Check the link, or open it from your Projects." / "Перевірте
  посилання або відкрийте його зі списку проєктів.", keeping the title and the layout.

## Needs an ADR

None.

## Drift

- `story.md` (UI note) and `docs/stories/epic-02/backlog.md` (lines 171, 196) call D-02-18 a
  PROPOSAL / OPEN; `decisions.md` has it DECIDED (a) by the human (2026-11-27). The decision wins.
- `docs/design/README.md` → System pages says "owner review pending"; D-02-19 confirmed the shared
  block and frames for all system pages. Only mockup 02's own details remain open (Q2).
- US-02-03-web AC-3 and US-02-05-web AC-6 treat `403` as "not found"; superseded for `403` by
  D-02-18 (R6).

## Mockups (web)

- `docs/design/mockups/system-pages/02-access-denied.html` — state **Access denied** (in shell,
  nav Projects active, URL `/projects/[id]`).
- `docs/design/mockups/system-pages/01-not-found.html` — state **Resource (as built)**, for AC-3.
