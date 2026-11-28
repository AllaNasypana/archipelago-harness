---
artifact_type: context
story: US-02-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T20:21:14Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 71854e74160a }
  - { path: apps/web/docs/web-patterns.md, commit: 4d99e96722d2 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 044025da0df3 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 28af2feaf162 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 59e668675e37 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
---

# US-02-03-web — Context

## Story in one line

A protected page `/<locale>/projects/<id>` that reads one Project of the caller's Workspace
through `GET /api/v1/projects/:id` (US-02-03-api) and shows its Name, Priority, Description and
status (Active, or Archived read-only with badge and banner), an empty Goals section ("No goals
yet", D-02-01 b), loading, recoverable-error and not-found/no-access states — no Edit, Archive,
Restore, Delete, Activity tab or aggregate progress in this story.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-012 (landing after Create)

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### Glossary — Archived

> | Archived | Independent flag on Project or Goal; hides from active views, makes the entity read-only | Completed; Deleted | S2; S3 |

#### Glossary — Priority

> | Priority | P1 (highest, "high focus"), P2 (medium), P3 (lower); required, no default | Weekly allocation | S2 PRJ-BR-011; S14 |

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

### docs/epics/EPIC-02_Projects_Management.md

#### Out of scope — aggregate metrics

> - Fabricated or unsupported aggregate Project Progress and Activity metrics.

#### PRJ-BR-005

> | PRJ-BR-005 | Project Details shows Project information and associated Goals, without an additional Activity tab. |

#### PRJ-BR-006

> | PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### §3 — View row

> | View Project and Goals | Allowed | Allowed (read-only) |

#### §3 — Edit row

> | Edit Name / Description / Priority | Allowed | Blocked until Restore |

#### §3 — Create Goal row

> | Create Goal | Allowed | Blocked |

#### §3 — Delete row

> | Delete | Not supported | Not supported |

#### §4 — Project Details (Active)

> | Project Details (Active) | `/projects/[id]` | View information and Goals; Edit and Archive actions. |

#### §4 — Project Details (Archived)

> | Project Details (Archived / read-only) | `/projects/[id]` | View Goals and Restore action; no Edit/Create Goal. |

#### §4 — locale prefix and UUID

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL. `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments.

#### UF-02 step 4

> 4. Open a Project at `/projects/[id]`; show its details and all associated Goals with their own statuses.

#### UF-05 — View Archived Project

> 1. Open Archived filter or direct authorized `/projects/[id]` URL.
> 2. Display Archived status, Project information and associated Goals (including their independent statuses).
> 3. Do not offer edit/create operations; server rejects attempted mutations.

#### PRJ-AC-013

> - **PRJ-AC-013:** Project Details displays Project information and associated Goals, without an Activity tab or fabricated aggregate progress.

#### PRJ-AC-014

> - **PRJ-AC-014:** An authorized user can view Archived Project Details read-only.

#### PRJ-AC-015

> - **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.

#### PRJ-AC-029

> - **PRJ-AC-029:** Archived Project Details is read-only and offers Restore.

#### PRJ-AC-035

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.

#### PRJ-AC-036

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### PRJ-AC-039

> - **PRJ-AC-039:** Delete Project is unavailable in MVP UI and public API.

#### §8 — BFF constraint

> - **Next.js App Router BFF:** handles same-origin browser requests, page routing and server-side API access; does not become the source of business rules.

#### §9 — IDOR

> - Prevent insecure direct object reference (IDOR) access to Projects and Goals across Workspaces.

#### §10 — row 03

> | 03 | Project Details | `/projects/[id]` | Active, Project information and Goals list, Edit, Archive |

#### §10 — row 06

> | 06 | Archived Project Details | `/projects/[id]` | Archived badge, read-only, individual Goal statuses, Restore |

#### §10 — approved design corrections

> **Approved design corrections:** No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses; Restore requires no confirmation; include Empty/Error/Loading states.

#### Mobile release gate

> No screen of this epic has horizontal page scroll at 360 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/stories/epic-02/decisions.md

#### D-02-01 — Goals section before Goals exist (DECIDED)

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

#### D-02-05 — Session read on protected pages (DECIDED)

> - **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
>   `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`
>   (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits
>   the session before its frame; no page under those groups exports `instant = false`. On a first
>   document load an ended session may briefly paint the shell and the page's static frame before
>   the streamed redirect, as long as no account or page data reaches the browser. The session read
>   stays in React `cache`, never `'use cache'` / `'use cache: private'`.

#### D-02-06 — Priority representation (DECIDED)

> The web uses the API values as-is and maps them only to labels.

#### D-02-10 — Project response shape (DECIDED)

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version, createdAt }`; `name_key` is never returned.

#### D-02-13 — Projects query keys and post-create navigation (DECIDED)

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
>   a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8). Create
>   navigates to `/<locale>/projects/<id>` (PRJ-BR-021) even before US-02-03-web delivers the page;
>   US-02-01-web tests assert the target URL, and the end-to-end landing and list inclusion are
>   checked at the acceptance of US-02-03-web and US-02-02-web.

### docs/stories/epic-01/decisions.md

#### D-01-18 — Navigation terms in Ukrainian

> - **Decision:** The app shell's navigation terms are, en → uk: Dashboard «Дашборд», Projects «Проєкти», Goals «Цілі», Contributions «Внески», Weekly Focus «Тижневий фокус», Reflection «Рефлексія», Workspace «Робочий простір», Settings «Налаштування», Account «Акаунт», Collapse «Згорнути», Expand «Розгорнути», Personal Workspace «Особистий робочий простір», Menu «Меню». Later stories use the same words for these sections in titles, links and messages.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

#### Consequences — Server Components

> - Server Components that only compose data are covered by e2e, not by unit tests.

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>
> 1. no row → `404 <resource>_not_found`;
> 2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
> 3. otherwise the use case continues.

### docs/design/README.md

#### Precedence of the HTML mockups

> The HTML mockup decides layout,
> component choice, spacing and copy where those documents are silent. A note marked
> **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page.

#### Foundations — page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Details template

> Details: header, optional banner, one `.card` per section.

#### Foundations — actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — messages

> - **Messages.** A toast (top right, at header level, on every page) reports the result of an action; a banner reports a lasting
>   state of the page; a state block (icon, title, text, optional action) replaces the content for
>   Empty, load Error, and skeleton rows for Loading.

#### Foundations — mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### EPIC-02 — mockup 03 row

> | 03, 05–07 | [03-project-details.html](mockups/epic-02-projects/03-project-details.html) | `/projects/[id]` | Active, Save success, Archive dialog (+ pending, error), Archived, Restore (+ pending, success, error), Loading, Error |

#### EPIC-02 — Goals

> - **Goals (D-02-01, option b).** The Goals column shows `0` and Details has a Goals section with
>   "No goals yet" until EPIC-03 delivers Goals, the real count (PRJ-BR-012) and Create Goal.
>   Details has no Activity tab, no aggregate progress and no "Last updated" (PRJ-BR-005).

#### EPIC-02 — Details

> - **Details.** Priority badge next to the title; Edit and Archive as `outline` actions. Archived:
>   Archived badge, an info banner, and Restore as the only action.

## Existing code

| What                                      | Where                                                                                                                                                                     | Use                                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/projects/:id` (`getProject`) | US-02-03-api spec (dependency); `GetProjectData`, `GetProjectResponse`, `ProjectResponseDto` in `@archipelago/api-client`                                                 | `200` D-02-10 shape (no Goals); `400 validation_failed {id:[is_uuid]}`, `401 session_invalid/session_expired`, `403 forbidden`, `404 project_not_found` |
| Authenticated read adapter model          | `apps/web/src/lib/api/get-account.ts`                                                                                                                                     | template for a new `lib/api/get-project.ts`: `getLiveAccessToken`, `AbortSignal.timeout(API_TIMEOUT_MS)`, body shape check, `Result<T>`                 |
| Error mapper                              | `lib/api/errors.ts` (`apiFailure`, `unexpectedFailure`), `lib/api/types.ts`                                                                                               | the one mapping place; `expected` pairs per call (pattern 07)                                                                                           |
| Session redirect                          | `features/auth/utils/require-account.ts` (`requireAccount`, private `clearRoute`), `SessionGate`, `AccountEmailGate`                                                      | gate precedent inside `<Suspense>`; no exported helper redirects for another adapter's `session_*` failure — the plan decides (reuse or extract)        |
| Protected page precedents                 | `app/[locale]/(protected)/account/page.tsx`, `dashboard/page.tsx`                                                                                                         | `resolveLocale` + `getMessages`, `generateMetadata` with a static title, gate in `<Suspense>`                                                           |
| `projects` feature                        | `features/projects/` (`index.ts`, `server.ts`, `types.ts` `Priority`, `constants.ts` `PRIORITIES`, `PROJECTS_QUERY_KEY`)                                                  | extend; `CreatedProject` in `src/types/project.ts`                                                                                                      |
| Create → Details navigation               | `features/projects/hooks/use-create-project-form.ts` (`router.replace('/<locale>/projects/<id>')`)                                                                        | lands on this page (D-02-13)                                                                                                                            |
| Messages                                  | `features/i18n/messages/{en,uk}.json`: `projects.form.priorityOptions.P1..P3.{label,hint}`, `appShell.nav.projects`, `errors.unexpected`, `notFound`                      | reuse priority labels/hints and nav term; add a `projects.details` namespace                                                                            |
| Shared classes                            | `src/styles/components.css`: `.page-title`, `.page-subtitle`, `.card`, `.section-title`, `.status-icon`, `.badge`, `.badge-{neutral,accent,success,warning,info}`         | badges and section titles per Foundations                                                                                                               |
| Buttons and links                         | `components/ui/button.tsx`, `button-link.tsx`, `button-variants.ts`; `link` utility                                                                                       | Try again (`outline`), back link                                                                                                                        |
| Banner precedent                          | `features/auth/components/unverified-banner.tsx` (feature-local markup)                                                                                                   | the archived banner is a second banner → pattern 09 "used twice moves home"                                                                             |
| Not present                               | no Skeleton, Banner or state-block primitive in `components/ui`; no `not-found.tsx`/`error.tsx` under `[locale]`; only `app/global-not-found.tsx` (en only, no app shell) | the plan adds what the states need                                                                                                                      |
| i18n Provider                             | `app/[locale]/layout.tsx` wraps every child in `I18nProvider`                                                                                                             | a segment `not-found.tsx` (no props) can read the locale via `useI18n()`                                                                                |

## Answered by the repository

| #   | Question                                              | Answer                                                                                                                                                                       | Source                                                                       |
| --- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| R1  | Where is the page?                                    | `app/[locale]/(protected)/projects/[id]/page.tsx`; no `loading.tsx`, no `instant` export                                                                                     | epic §4 App Router structure, pattern 06, D-02-05                            |
| R2  | How is the Project read?                              | On the server, in an async gate inside `<Suspense>`, through a new server-only `lib/api/get-project.ts`; no BFF route handler, no TanStack query needed for a read-only page | D-02-05, pattern 06, pattern 07, web AGENTS.md (Server Components may fetch) |
| R3  | Session ended during the read?                        | Same redirect as `requireAccount` (`/api/session/clear` → Session Expired); no Project data rendered                                                                         | D-02-05, pattern 07                                                          |
| R4  | "Try again" on the error state?                       | A client leaf calling `router.refresh()` (re-reads server data of the current page)                                                                                          | pattern 13, mockup 03 Error state                                            |
| R5  | Priority display?                                     | Badge next to the title (P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`); Details row "P1 · High focus" from existing `priorityOptions` messages                  | D-02-06, Foundations Badges, mockup 03, BRD glossary                         |
| R6  | Status display?                                       | Details row Status: Active `badge-success` / Archived `badge-neutral` with text label; Archived also gets the title badge and an `info` banner                               | Foundations, README Details bullet, NFR-005                                  |
| R7  | Goals section?                                        | A `.card` "Goals" with the empty block "No goals yet" / "Goals of this project will appear here."; no Create Goal (EPIC-03)                                                  | D-02-01, README Goals bullet, mockup 03                                      |
| R8  | Edit / Archive / Restore / Delete buttons?            | None in this story; Edit arrives with US-02-04-web, Archive/Restore with US-02-05-web; Delete never                                                                          | story Notes, PRJ-BR-006, PRJ-AC-039                                          |
| R9  | Page column?                                          | `max-w-6xl` page column, one `.card` per section; not the built Create page's `max-w-3xl` (fixed by US-02-06-web)                                                            | Foundations, README Create bullet                                            |
| R10 | Dates shown?                                          | None (`createdAt` not displayed, no "Last updated"), so the open locale-aware date formatting of pattern 10 is not triggered                                                 | README Goals bullet, pattern 10                                              |
| R11 | Project name / description translated?                | No; shown as stored; description keeps its line breaks (`whitespace-pre-line`, `break-words` for 360 px)                                                                     | BR-032, localization gate, D-02-07, mockup 03                                |
| R12 | uk word for "Projects" (back link)?                   | «Проєкти»                                                                                                                                                                    | D-01-18                                                                      |
| R13 | Copy of Archived banner, Loading, Error, Goals empty? | As drawn in mockup 03 (en + uk), e.g. "This project is archived" / «Цей проєкт в архіві»; error "Couldn't load the project" + "Try again"                                    | README precedence (mockup decides copy), mockup 03                           |
| R14 | Does the page reveal whether a foreign ID exists?     | It must not show any Project data for `403`; whether 403 and 404 look alike is Q1                                                                                            | ADR-011, NFR-002, PRJ-AC-036                                                 |
| R15 | Proxy change?                                         | None: a path outside `PUBLIC_PATHS` is protected by default                                                                                                                  | pattern 02                                                                   |

## Questions for the human

### Q1 [states] — blocking

- **Question:** What does the page show for an unknown ID (`404 project_not_found`), another
  Workspace's Project (`403 forbidden`) and a malformed ID (`400 validation_failed`, `is_uuid`)?
  The story leaves the wording and form to this stage. The approved mockup 03 note on its Error
  state says: "An unknown ID or another Workspace's Project is the standard Not Found page, not
  this state."
- **Why it matters:** the only "standard Not Found page" in the repo is `app/global-not-found.tsx`
  — English only, outside the app shell — which conflicts with AC-5 (`en` + `uk`). Under D-02-05
  the read is inside `<Suspense>`, so a `notFound()` there runs after streaming started: "it keeps
  its `200` status. Next.js adds a `noindex` tag" (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/not-found.md`).
  A segment `not-found.tsx` takes no props (`03-file-conventions/not-found.md`), but can read the
  locale from the i18n Provider. The answer fixes the component, the message keys and the tests.
- **Options:** (a) `notFound()` from the gate + a localized `not-found.tsx` in the `projects/[id]`
  segment, inside the app shell, same content for 404, 403 and malformed ID; (b) the gate renders
  an in-page state block (no `notFound()`), same for all three; (c) separate "not found" and "no
  access" texts.
- **Recommended:** (a) — honours the mockup note ("Not Found page", one look for all three, so a
  foreign ID is not distinguishable — NFR-002), stays localized and in the shell. Copy: title
  "Project not found" / «Проєкт не знайдено», text "It may not exist, or you can't open it." /
  «Можливо, його не існує або у вас немає до нього доступу.», link back to Projects. HTTP status
  stays `200` + `noindex` (streamed), accepted.

### Q2 [states] — non-blocking

- **Question:** What does the Details card show when `description` is `null` (D-02-07, D-02-10)?
  Mockup 03 draws only a filled description.
- **Why it matters:** one rendering branch, one message key and a test.
- **Recommended:** keep the Description row with a muted "No description" / «Без опису», so the
  card layout is the same for every Project.

### Q3 [design] — non-blocking

- **Question:** Static page `<title>` ("Project · Archipelago" / «Проєкт · Archipelago») or one
  with the Project name?
- **Why it matters:** a title with the name needs a NestJS read in `generateMetadata`. Next can
  stream that metadata with the page's deferred content (`04-functions/generate-metadata.md`
  "Streaming metadata"), but the read would sit outside the page's `<Suspense>` gate (D-02-05)
  and the not-found / no-access / error cases (Q1) would each need their own title.
- **Recommended:** static, localized title like the Account and Create pages.

### Q4 [navigation] — non-blocking

- **Question:** The back link "Projects" goes to `/<locale>/projects`, which has no page until
  US-02-02-web (next in the backlog). Link it now, and without a filter parameter?
- **Why it matters:** the link 404s until US-02-02-web lands; the mockup's `?state=archived` on
  the back link is the mockup's own state switcher, and the page's filter parameter name is
  US-02-02-web's to decide.
- **Recommended:** link `/<locale>/projects` now, without a query, for Active and Archived alike;
  US-02-02-web may refine it.

## Needs an ADR

None.

## Drift

- `story.md` predates D-02-01 (b) and the approved HTML mockups: its AC-1 lists Name, Priority,
  Description and Active state only. D-02-01 (decided) adds the Goals section with "No goals yet";
  the spec adds it to the ACs. The note "Blocked at CLARIFICATION by D-02-01" is resolved.
- `story.md` UI line cites "states 03 and 06"; in the HTML mockup they are the `active` and
  `archived` states of `03-project-details.html`, plus its `loading` and `error` states.
- PRJ-AC-029 "offers Restore" and the §4 "Edit and Archive actions" are delivered by US-02-05-web
  and US-02-04-web (story Notes); this story delivers only the read-only part.
- FR-013 (in `brd_refs`) is the List; it binds nothing here beyond D-02-01.
- D-02-13 asks for the end-to-end Create → Details landing to be checked at this story's
  `HUMAN_ACCEPTANCE`: the plan needs a manual-check row for it.

## Mockups (web)

- `docs/design/mockups/epic-02-projects/03-project-details.html` — states `active` (03),
  `archived` (06), `loading`, `error`; the other states (Save success, Archive dialog, Restore)
  belong to US-02-04-web / US-02-05-web.
- `docs/design/mockups/epic-02-projects/projects.js` — sample data, `HINTS`, badge helpers.
- `docs/design/mockups/_shared/mockup.js` — `pageHeader`, `banner`, `stateBlock`, `skeleton`
  markup the page mirrors.
- App shell: delivered (`features/app-shell`, D17); content area only.
