---
artifact_type: context
story: US-02-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T16:31:20Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 936415262dc6 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 936415262dc6 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7c6612f6deeb }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
---

# US-02-04-web — Context

## Story in one line

The Edit Project page `/<locale>/projects/<id>/edit`: the Create form filled with an Active
Project's saved values and its `version`, an Edit action on Details and on Active list rows, a
same-origin BFF `PATCH` to the delivered `updateProject` endpoint, success → Details with a
"Changes saved" toast, and the first web handling of `409 stale_write` and `409 project_archived`
(re-read and show the current state, never retry).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-014

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### BR-007 — fields and uniqueness

> - **Rule:** Name required, trimmed, 2–100 chars; unique per Workspace ignoring case and surrounding whitespace (concurrency-safe); Description optional ≤1,000; Priority P1/P2/P3 required with no preselection.

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

> - **Rule (cont.):** Names of archived Projects stay reserved.

#### BR-009 — Project lifecycle

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### D17 — app shell

> - **Decision:** D17 — Sidebar: Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection; then a Workspace group with Settings and Account; collapsible. Header: logo, EN / УКР toggle, profile menu. Header and sidebar in all other mockups are not authoritative. Affects FR-045, A3, A9, C12.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-007

> | PRJ-BR-007 | Name, Description and Priority of an Active Project can be edited at any time. |

#### PRJ-BR-008

> | PRJ-BR-008 | Project Name is required, trimmed, and 2–100 characters long after trimming. |

#### PRJ-BR-009

> | PRJ-BR-009 | Project Name is unique within a Workspace, ignoring case and surrounding whitespace; names of Archived Projects remain reserved (D10). Repeated inner spaces are stored as one; names that differ only by case, Unicode composition or apostrophe variant (`'`, `’`, `ʼ`) are duplicates (BRD D29, ADR-015). |

#### PRJ-BR-010

> | PRJ-BR-010 | Description is optional, maximum 1,000 characters. |

#### PRJ-BR-011

> | PRJ-BR-011 | Priority is required: P1, P2 or P3; no value is preselected during creation. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### PRJ-BR-022

> | PRJ-BR-022 | After Save Changes, navigate to Project Details with a success message. |

#### §3 operation matrix — Edit row

> | Edit Name / Description / Priority | Allowed | Blocked until Restore |

#### §4 — Edit route

> | Edit Project (Default / Validation / Loading / Error) | `/projects/[id]/edit` | Save or Cancel → `/projects/[id]`. |

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL. `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments.

#### UF-03 — Edit an Active Project

> 1. From `/projects/[id]`, select **Edit** → `/projects/[id]/edit`.
> 2. Edit Name, Description and/or Priority.
> 3. Validate the same constraints as creation; submit.
> 4. On success, return to Details and show a success message.
> 5. Changing Priority updates current recommendations but does not rewrite saved plan versions.
> 6. If the Project has become Archived before save, reject the update and show its current state.

#### PRJ-AC-006

> - **PRJ-AC-006:** Invalid inputs show inline errors; server validation is authoritative.

#### PRJ-AC-008

> - **PRJ-AC-008:** Loading state prevents duplicate submission from repeated clicks; a server failure does not show a false success state.

#### PRJ-AC-016

> - **PRJ-AC-016:** Name, Description and Priority can be edited while Project is Active.

#### PRJ-AC-017

> - **PRJ-AC-017:** Editing applies the same name, description, uniqueness and priority rules as creation.

#### PRJ-AC-019

> - **PRJ-AC-019:** On success, navigate to Details and show a success message.

#### PRJ-AC-020

> - **PRJ-AC-020:** An Archived Project cannot be edited, including by direct API request.

#### PRJ-AC-040

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

#### §8 — query invalidation

> - Invalidate relevant client queries after Create, Edit, Archive and Restore.

#### §9 — enforcement

> - Do not rely on disabled frontend controls for archive enforcement.

#### §10 — screen 04 and corrections

> | 04 | Edit Project | `/projects/[id]/edit` | Default, Validation, Duplicate Name, Loading, Error, Save success |

> **Approved design corrections:** No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses; Restore requires no confirmation; include Empty/Error/Loading states.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read

> - **Read.** Every response DTO of such a resource includes `version`.

#### Decision — Write

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a plan, autosave a draft) carries the `version` the client read (required integer ≥ 1).

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors` and no copy of the current state. The client reads the resource again and shows the conflict. Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web layer satisfies it by that re-read; the save stays blocked until it completes.

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

#### Consequences — web-patterns

> api-patterns §4 drops "optimistic concurrency" and gains a short section at that story's acceptance; web-patterns §7 gains the `stale_write` handling with the first web story.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays open with the entered values and shows the error; the queries of the affected resource are invalidated so the user sees the authoritative state; the user repeats the action. The repeat is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a convenience, not the protection.

#### Consequences — edit that looked failed

> - After an edit that did apply but looked failed, the user sees a stale-write conflict on the repeat. The re-read of rule 6 usually prevents it: the form reloads with the saved value.

### docs/adr/ADR-015-unique-name-comparison.md

#### Code and tests — web

> - The web form mirrors only the stored-name normalization and the length rule (Zod). It never computes the key and never decides that a name is a duplicate: it shows the `409` from the server.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status to code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/stories/epic-02/decisions.md

#### D-02-05

> - **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount` (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits the session before its frame; no page under those groups exports `instant = false`.

#### D-02-06

> The web uses the API values as-is and maps them only to labels.

#### D-02-07

> - **Decision:** Description is trimmed at both ends only (no NFC, no inner collapse; line breaks and inner text kept as typed). Empty or whitespace-only after trim, `null` and absent are all stored as `NULL`. The ≤1,000 bound (PRJ-BR-010) is counted in UTF-16 units on the trimmed text. Responses carry `description: string | null`. Create and Edit apply the same rule; the web form mirrors it through the shared `descriptionVectors` set (ADR-004).

#### D-02-08

> - **Decision:** After ADR-015 normalization (whitespace matched by `\s` becomes a space), a stored name that still contains a `\p{Cc}` character (e.g. NUL, DEL, U+0085) is rejected with `400 validation_failed`, code `control_characters` on `name` — the Full Name precedent.

#### D-02-09

> - **Decision:** Accept entries of a normalizing rule's vector set may carry an optional `stored` field, the expected stored string; the api and the web tests both assert it.

#### D-02-10

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version, createdAt }`; `name_key` is never returned.

#### D-02-12

> - **Decision:** After the D-02-07 trim, a Description that contains a `\p{Cc}` character other than tab (U+0009), line feed (U+000A) or carriage return (U+000D) — e.g. NUL, DEL, U+0085 — is rejected with `400 validation_failed`, code `control_characters` on `description` (the code of D-02-08). Nothing is stripped. Create and Edit apply it; its cases are in the shared `descriptionVectors` reject entries.

#### D-02-13

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`; a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8).

#### D-02-14

> - **Decision:** Every toast of the product (one `Toaster`, every route group) sits at the top right, its top edge just below the app header with a small gap, 16 px from the right edge, on every width and page; it never covers the header controls (LocaleToggle, profile menu with Log out). A `success` toast has the same lifecycle as the other tones (D-01-20): it stays until its Close button, no auto-dismiss.

#### D-02-17

> - **Decision:** An edit of an Archived Project is `409 project_archived` in the ADR-008 format, with no `fieldErrors` and no copy of the current state.

> The web re-reads the Project in both cases and shows its current state (UF-03 step 6).

### docs/stories/epic-01/decisions.md

#### D-01-20

> - **Decision:** Form-level and unexpected server errors appear as toasts (`sonner`, chosen over `react-toastify`) that stay until the user dismisses them (WCAG 2.2.1); field errors stay as text under their fields. A `429` also shows a toast, while the countdown stays on the disabled submit button. Editing a field clears its error indicator at once; it is validated again on the next submit. An invalid form sends no request.

### docs/design/README.md

#### EPIC-02 screens 03 and 04

> | 03, 05–07 | [03-project-details.html](mockups/epic-02-projects/03-project-details.html) | `/projects/[id]` | Active, Save success, Archive dialog (+ pending, error), Archived, Restore (+ pending, success, error), Loading, Error |
> | 04 | [04-edit-project.html](mockups/epic-02-projects/04-edit-project.html) | `/projects/[id]/edit` | Default, Validation, Duplicate name, Loading, Error, Changed elsewhere |

#### EPIC-02 — List row actions

> Actions are View (always; hidden below `sm`, where the Name link is the way in) and Edit (Active rows only); Archive and Restore stay on Details (UF-04, UF-06).

#### EPIC-02 — Details actions

> - **Details.** Priority badge next to the title; Edit and Archive as `outline` actions. Archived: Archived badge, an info banner, and Restore as the only action.

#### EPIC-02 — Create and Edit

> - **Create and Edit.** One form; no divider line above the actions. The page column is left-aligned (`max-w-6xl`, card `max-w-3xl`), with a back link to Projects above the title (Create was brought in line by US-02-06-web).

#### EPIC-02 — Approved and PROPOSAL

> - **Approved** (owner, 2026-11-26): the row actions above, a `success` toast tone for Save and Restore, and the Archive failure shown inside the dialog. **PROPOSAL** (to be confirmed at the US-02-04-web clarification): the message after `409 stale_write` on Edit.

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions on the right from `sm` and stacked full-width below. A page under a list (create, details, edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Templates and Actions

> Form: header, the form in `.card p-6 sm:p-8`, fields `gap-6`, the actions last with no divider line, Cancel left of the submit.

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`; icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Messages

> - **Messages.** A toast (top right, at header level, on every page) reports the result of an action; a banner reports a lasting state of the page; a state block (icon, title, text, optional action) replaces the content for Empty, load Error, and skeleton rows for Loading.

#### System pages — Access Denied

> - **Access Denied changes a built rule.** Today the web shows `403`, `404` and `400` of a resource read alike as "not found" (web-patterns §6, US-02-03-web). Screen 02 would show `403` as its own page; it names no resource and shows nothing of it.

## Existing code

- `PATCH /api/v1/projects/:id` (`updateProject`, delivered in 456721c; `docs/stories/epic-02/US-02-04-api/spec.md`; types `UpdateProjectData`, `UpdateProjectRequestDto`, `UpdateProjectErrors` in `@archipelago/api-client`): body `name`, `priority`, `version`, `description?`; `200` → `ProjectResponseDto` (incl. `version`, D-02-10); codes `400 validation_failed` (`name`, `description`, `priority`, `version`, `id`), `401 session_invalid`/`session_expired`, `403 forbidden`, `404 project_not_found`, `409 project_name_taken` (+`fieldErrors.name`), `409 stale_write`, `409 project_archived`. The BFF adapter's only NestJS call; type-only import
- `storedNameVectors`, `descriptionVectors` (`@archipelago/shared/validation-vectors`): the Edit schema specs iterate both (ADR-004, D-02-09); no new set (dependency spec → Shared vectors)
- `getProject`, `Project`, `isProjectBody` (`lib/api/get-project.ts`): read for the edit page; `Project` and `isProjectBody` omit `version` today, so the edit read must add it (also used by the list: `ProjectTable` imports `Project`)
- `requireProject` (`features/projects/utils/require-project.ts`): `cache`d gate read; `forbidden`/`project_not_found`/`validation_failed` → `notFound()`, `session_*` → redirect, else `null` (→ load error). Reuse for the edit page (ties it to D-02-18)
- `ProjectDetailsGate`, `ProjectDetailsFallback`, `ProjectLoadError` + `useRetryProjectLoad`, `[id]/not-found.tsx` → `ProjectNotFound` (`features/projects/components/`, `app/[locale]/(protected)/projects/[id]/`): the gate/fallback/error shape for the edit page; whether `[id]/not-found.tsx` covers `notFound()` from `[id]/edit` — plan verifies in `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md`
- `ProjectDetails` (`features/projects/components/project-details.tsx`): no actions today; gets the Edit `outline` action (Active only) via `ProjectPageHeader actions`
- `ProjectTable` (`features/projects/components/project-table.tsx`): only View today; gets the Edit `ghost icon` link on Active rows (not hidden below `sm`, mockup 01)
- `ProjectPageHeader` (`backHref`, `backLabel`, `title`, `subtitle`, `children` badges, `actions`) (`features/projects/components/project-page-header.tsx`): header of the edit page; back link names the Project (mockup 04)
- `ProjectFields`, `PriorityField` (`features/projects/components/`): reuse as is: fields in tab order, counter, errors
- `createProjectSchema`, `createProjectRequestSchema` (name, priority, description fields) (`features/projects/schemas/create-project-schema.ts`): the field rules are shared with Edit (PRJ-AC-017); Edit adds `version`
- `useCreateProjectForm` (sync `isLocked`/`hasSucceeded` ref guard, `register` wrapper clearing errors, Activity reset in `useLayoutEffect` cleanup, `invalidateQueries(PROJECTS_QUERY_KEY)` on settle, focus + error toast on `unexpected`) (`features/projects/hooks/use-create-project-form.ts`): create-specific (`onCreated` for onboarding, D-01-09); the plan decides between a sibling edit hook and extracting the shared parts
- `CreateProjectForm` (`features/projects/components/create-project-form.tsx`): create-specific (Cancel → list, "Create Project"); Edit needs Cancel → Details, "Save Changes" / "Saving…"
- `postCreateProject`, `toCreateProjectOutcome`, `parseCreateProjectBody` (`features/projects/requests/`, `utils/`): create-specific: outcome maps only `validation_failed`/`project_name_taken`; the parser strips `version`
- `POST /api/projects` (`app/api/projects/route.ts`): the shape of the new `PATCH /api/projects/[id]` route: `withSameOrigin`, parse and rebuild the body, `sessionFailureResponse`, `bffErrorResponse(unexpectedFailure)` on throw
- `createProject` adapter (adds `fieldErrors.name` to `409 project_name_taken`) (`lib/api/create-project.ts`): the shape of the update adapter; `apiFailure` in `lib/api/errors.ts` is the one mapper
- `showErrorToast` / `useErrorToast`, tone `success` (`components/ui/error-toast.tsx`, `hooks/use-error-toast.ts`): "Changes saved" before a navigation that unmounts the form goes through `showErrorToast` directly (pattern §7)
- `Banner` (info tone, `role="status"`) (`components/ui/banner.tsx`): the mockup's stale message is a `warning` banner with `role="alert"`: a variant does not exist yet
- `useSessionEndedRedirect` (`hooks/use-session-ended-redirect.ts`): `session_*` on submit
- `PROJECTS_QUERY_KEY`, `DESCRIPTION_MAX`, `CREATE_PROJECT_FIELDS`, `PRIORITIES` (`features/projects/constants.ts`): reuse; the Edit save invalidates `['projects']` (D-02-13)
- messages `projects.form.*`, `projects.details.*`, `errors.*` (`features/i18n/messages/en.json`, `uk.json`): no edit strings, no `errors.stale_write` / `errors.project_archived` yet

## Answered by the repository

- **R1** Which route and file? → `app/[locale]/(protected)/projects/[id]/edit/page.tsx`; URL `/<locale>/projects/<id>/edit` (epic §4, `apps/web/AGENTS.md`)
- **R2** How does the page read the Project? → A gate inside `<Suspense>`; the page is not `async` and passes unawaited `params`; no `loading.tsx`; `session_*` → `redirectIfSessionEnded` (D-02-05, pattern §6)
- **R3** Load failure and unknown/foreign/malformed ID? → Expected failure → the Error state block (as `ProjectLoadError`); `403`/`404`/`400` → `notFound()` through `requireProject` while D-02-18 is OPEN (pattern §6, `require-project.ts`)
- **R4** Field rules and messages? → Same Zod fields as Create (normalized name 2–100 UTF-16, `control_characters`, description trim ≤ 1,000 → `null` when blank, `is_in`); messages are api codes; inline errors cleared on edit, revalidated on submit (PRJ-AC-017, D-02-07/08/12, D-01-20, pattern §10a)
- **R5** Duplicate name? → `409 project_name_taken` → field error on Name; the web never computes the key (ADR-015, `create-project.ts`)
- **R6** Priority on Edit? → Preselected with the saved value; PRJ-BR-011's "no preselection" binds creation only (PRJ-BR-011, mockup 04)
- **R7** Double submit and pending state? → Sync `useRef` lock + `Button isLoading` until navigation; the label switches to "Saving…" (PRJ-AC-008, pattern §10a, mockup 04)
- **R8** Unexpected failure / timeout? → Error toast `errors.unexpected`, values stay, no success, no automatic retry; the BFF adapter aborts after 5 s (`API_TIMEOUT_MS`) (ADR-016 §6, D-01-20, pattern §7)
- **R9** BFF route? → `PATCH /api/projects/[id]`, wrapped with `withSameOrigin`, body parsed down to `name`, `priority`, `description`, `version`; only the needed fields return (pattern §7, §11)
- **R10** Success? → Navigate to Details and show a `success` toast "Changes saved" / "Зміни збережено" that stays until Close (PRJ-BR-022, D-02-14, mockup 03 Saved)
- **R11** Header and copy of the page? → Back link named after the Project → Details; title "Edit Project" / "Редагувати проєкт"; subtitle "Change the name, priority or description." / "Змініть назву, пріоритет або опис."; submit "Save Changes" / "Зберегти зміни", pending "Saving…" / "Збереження…"; Cancel → Details (mockup 04)
- **R12** Edit entry points? → Details (Active): `outline` "Edit" / "Редагувати" with a pencil icon (Archive comes with US-02-05-web); list: `ghost icon` pencil link on Active rows, accessible name "Edit {name}" (mockups 01, 03; design README)
- **R13** Query invalidation? → The Edit mutation invalidates `['projects']` (D-02-13, epic §8)
- **R14** Server authority? → Hiding Edit on Archived is not the protection; NestJS refuses with `project_archived` (PRJ-AC-020, epic §9, NFR-002)
- **R15** Who promotes the `stale_write` handling? → This story, into web-patterns §7, at HUMAN_ACCEPTANCE (ADR-012 Consequences, story Notes)

## Questions for the human

### Q1 [states] — the Archived case — blocking

- **Question:** (a) What does `/<locale>/projects/<id>/edit` show for an Archived Project opened
  directly? (b) What happens when a save gets `409 project_archived`?
- **Why it matters:** the story leaves both to this clarification. PRJ-BR-015 says "restore before
  editing"; UF-03 step 6 and D-02-17 say "show its current state". The mockup 04 PROPOSAL sends an
  archived save to Details, state Archived, but has no message saying the save failed, and
  PRJ-AC-040 requires that nothing implies success. This decides the page states, the hook's
  outcome and the tests.
- **Recommended:** (a) the edit page's gate redirects (replace) to Details when the read returns
  `status: 'archived'`. Details already shows the Archived badge and the banner "Restore it to edit
  it", so the page needs no new state. (b) `router.replace` to Details plus a `warning` toast "This
  project was archived, so your changes weren't saved." / "Цей проєкт заархівували, тому зміни не
  збережено." (copy proposed). The entered values are discarded. Alternatives: an in-page state
  without the form, or `notFound()`.

### Q2 [bff] — how the page re-reads after a conflict — blocking

- **Question:** How does the page get the current values and `version` after `stale_write`?
- **Why it matters:** ADR-012 Web says "the hook invalidates the resource's query", but the Project
  is read in a server gate with no TanStack query (pattern §6, as on Details). Also, a form kept
  under Activity, or given new props, does not take new react-hook-form `defaultValues` by itself.
  Whatever is chosen goes into web-patterns §7 for every later edit form (Goal, plan).
- **Recommended:** keep the gate read. On `stale_write` the hook calls `router.refresh()` (pattern
  §13, "Re-read server data of the current page") and still invalidates `['projects']` (D-02-13).
  The form reinitialises from the new values and `version` (e.g. keyed by `version`). Save stays
  blocked until the refresh completes (ADR-012 Refusal). If the re-read finds the Project Archived,
  it follows Q1. Alternative: a BFF `GET /api/projects/[id]` route and a TanStack query for the
  edit page. This adds a route and a second read mechanism (ADR-019 spirit: one resource, one
  place).

### Q3 [states] — the conflict message — blocking

- **Question:** Confirm the mockup 04 PROPOSAL "Changed elsewhere": a `warning` banner with
  `role="alert"` above the form card, "This project was changed somewhere else" / "Цей проєкт
  змінили в іншому місці", and under it "The form now shows the latest saved values. Make your
  changes again and save." / "Форма показує останні збережені значення. Внесіть зміни ще раз і
  збережіть." The form shows the reloaded values and the user's unsaved input is dropped (AC-4: "a
  new save starts from the reloaded values"). When does the banner go away, and where does focus
  go?
- **Why it matters:** it is the only PROPOSAL left in the EPIC-02 mockups (design README). `Banner`
  has only the info tone with `role="status"`, so a warning variant is a new `components/ui`
  change (pattern §9). Foundations: a banner is "a lasting state", a toast "the result of an
  action".
- **Recommended:** the banner as drawn, through a `tone` prop on `Banner`. It stays until the next
  submit. Focus moves to Name, as after any failed submit (pattern §7: "the form first resets and
  focuses the field"). Alternative: a `warning` toast instead of a banner. That needs no new
  variant, but the stale state would then be a toast for a lasting page state.

### Q4 [states] — re-read after a timeout or 5xx (ADR-016 §6 vs AC-5)

- **Question:** After an ambiguous failure, does the page re-read the Project?
- **Why it matters:** ADR-016 §6 says "the queries of the affected resource are invalidated". AC-5
  says "the entered values stay". A re-read that refreshes the form would drop the input. A
  re-read that silently takes the new `version` while keeping the input would overwrite a change
  made elsewhere, which NFR-003 forbids.
- **Recommended:** no form re-read on an ambiguous failure. Keep the entered values and the
  `version` they were based on, invalidate `['projects']` only (nothing reads it on this page),
  and show the error toast. If the first attempt did apply, the repeat gets `stale_write` → Q2/Q3.
  ADR-016 Consequences accepts this ("the user sees a stale-write conflict on the repeat").

### Q5 [dependencies] — D-02-18 (OPEN) and the edit page

- **Question:** Does the edit page follow whatever D-02-18 decides for `403` with no rule of its
  own?
- **Why it matters:** D-02-18 names US-02-04-web ("Edit reads by ID"). A `403`/`404` on submit
  cannot happen in normal use (no Delete, BR-009; own Workspace only).
- **Recommended:** yes. The page reads through `requireProject`, so a later D-02-18 change applies
  to Details and Edit together. A `403`/`404` on submit is the `unexpected` error toast. Not
  blocking unless the owner decides D-02-18 first.

### Q6 [states] — an unchanged save

- **Question:** Is Save Changes enabled when nothing was changed?
- **Why it matters:** the api accepts it and increments `version` (dependency spec → Open points:
  "the web may disable it in the UI"). EPIC-02 is silent (only EPIC-06 plans disable an unchanged
  save), and mockup 04 Default draws Save enabled.
- **Recommended:** enabled. The save succeeds and shows "Changes saved". No source asks to disable
  it, and a disabled-until-dirty rule adds state the story does not need.

### Q7 [states] — the page's loading frame

- **Question:** What does the edit page show while its gate reads?
- **Why it matters:** mockup 04's "Loading" is the submit state only. Pattern §6 needs a static
  frame and a `<Suspense>` fallback.
- **Recommended:** the frame (back link and title) plus a form-card skeleton, in the style of
  `ProjectDetailsFallback`. The load error reuses `ProjectLoadError` with Try again.

### Q8 [navigation] — history after save and after cancel

- **Question:** Do Save and the Q1 archived redirect use `replace` or `push`?
- **Why it matters:** with `push`, Back after a save returns to the form of an edit that is
  already done.
- **Recommended:** `router.replace` for success and for the archived redirect, as Create does.
  Cancel and the back link are plain `Link`s to Details.

## Needs an ADR

None. Concurrency, idempotency, the error format, workspace scoping and where a list is read are
covered by ADR-012, ADR-016, ADR-008, ADR-011 and ADR-019. The re-read mechanism (Q2) is a web
pattern promoted at this story's acceptance (ADR-012 Consequences), not a new convention.

## Drift

- **Back link on Edit:** the design README's "Create and Edit" bullet says "a back link to
  Projects", and Foundations says the back link "names its parent". Mockup 04 names the Project and
  links to Details. Epic §4 (Cancel → `/projects/[id]`) and Foundations agree with the mockup, so
  the back link names the Project (R11).
- **`409` vs `422`:** ADR-008 lists `422` for a business-rule refusal. D-02-17 and the delivered
  api use `409 project_archived`, and the web keys on `code` only (pattern §7).
- **PRD §6.1:** adds nothing beyond BR-009 and the epic.

## Mockups (web)

- `docs/design/mockups/epic-02-projects/04-edit-project.html`: Default, Validation, Duplicate name, Loading (submit), Error (toast), Changed elsewhere (PROPOSAL, Q3)
- `docs/design/mockups/epic-02-projects/03-project-details.html`: Active (Edit action), Save success (`success` toast "Changes saved"), Archived (target of Q1)
- `docs/design/mockups/epic-02-projects/01-projects-list.html`: Active / All rows with the Edit icon link; Archived rows without it
- `docs/design/mockups/epic-02-projects/02-create-project.html`: the shared form, for comparison

Content area only; the app shell follows D17.
