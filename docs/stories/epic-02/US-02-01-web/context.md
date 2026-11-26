---
artifact_type: context
story: US-02-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T13:49:33Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 71854e74160a }
  - { path: apps/web/docs/web-patterns.md, commit: 71854e74160a }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 044025da0df3 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 59e668675e37 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 59e668675e37 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 044025da0df3 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
---

# US-02-01-web — Context

## Story in one line

The first page of the `projects` web feature: `/<locale>/projects/create`, a Name / Priority /
Description form that mirrors the api's stored-name and description rules (shared vectors), posts
through a new same-origin BFF route to `POST /api/v1/projects`, lands on `/projects/[id]`, shows a
duplicate name inline and a server failure without false success or automatic retry, and is built
so the EPIC-06 onboarding step can reuse it with its own continuation (D-01-09).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-007 — Project fields and uniqueness

> - **Rule:** Name required, trimmed, 2–100 chars; unique per Workspace ignoring case and surrounding whitespace (concurrency-safe); Description optional ≤1,000; Priority P1/P2/P3 required with no preselection.

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

> - **Rule (cont.):** Names of archived Projects stay reserved.

#### Glossary — Priority

> | Priority | P1 (highest, "high focus"), P2 (medium), P3 (lower); required, no default | Weekly allocation | S2 PRJ-BR-011; S14 |

#### FR-012 — Create Project

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

#### FR-007 — Optional guided onboarding (reuse target, D-01-09)

> - **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.

#### NFR-003 — Integrity under concurrency

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### C18 — Description length in onboarding mockup

> - **Sources:** S14 onboarding mockup counter "0/300"; S2 PRJ-BR-010 ≤1,000.

> - **Resolution:** S2 wins (S1 ONB-04 defers to EPIC-02).

### docs/epics/EPIC-02_Projects_Management.md

#### §1 In scope — UI states

> - Support empty, loading, validation, conflict and server-error UI states.

#### PRJ-BR-008 … PRJ-BR-011, PRJ-BR-021

> | PRJ-BR-008 | Project Name is required, trimmed, and 2–100 characters long after trimming. |

> | PRJ-BR-009 | Project Name is unique within a Workspace, ignoring case and surrounding whitespace; names of Archived Projects remain reserved (D10). Repeated inner spaces are stored as one; names that differ only by case, Unicode composition or apostrophe variant (`'`, `’`, `ʼ`) are duplicates (BRD D29, ADR-015). |

> | PRJ-BR-010 | Description is optional, maximum 1,000 characters. |

> | PRJ-BR-011 | Priority is required: P1, P2 or P3; no value is preselected during creation. |

> | PRJ-BR-021 | After Create Project, navigate to Project Details. |

#### §4 Routes — Create Project

> | Create Project (Default / Validation / Duplicate / Loading / Error) | `/projects/create` | Success → `/projects/[id]`. |

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL. `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments.

#### UF-01 — Create Project

> 1. Authenticated user opens `/projects` and selects **Create Project**, or arrives from first-time onboarding.
> 2. Navigate to `/projects/create`; Name and Description are blank; Priority has no default selection.
> 3. User enters Name, explicitly selects P1/P2/P3, optionally enters Description.
> 4. Client validates; server independently validates Workspace access, field rules and name uniqueness.
> 5. On success, Project is Active and user navigates to `/projects/[id]`.
> 6. On validation or duplicate-name error, preserve entered values and show inline feedback; on server failure, show a recoverable error without claiming success.

#### PRJ-AC-002 … PRJ-AC-008

> - **PRJ-AC-002:** Name is required, trimmed, and contains 2–100 characters after trimming.
> - **PRJ-AC-003:** Names are unique per Workspace after case-insensitive comparison and trimming; uniqueness is enforced against concurrent requests.
> - **PRJ-AC-004:** Description is optional and at most 1,000 characters.
> - **PRJ-AC-005:** Priority must be explicitly selected from P1/P2/P3; no default value is selected in Create.
> - **PRJ-AC-006:** Invalid inputs show inline errors; server validation is authoritative.
> - **PRJ-AC-007:** A successful Create yields an Active Project and redirects to Project Details.
> - **PRJ-AC-008:** Loading state prevents duplicate submission from repeated clicks; a server failure does not show a false success state.

#### PRJ-AC-040

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

#### §8 Architecture — BFF and query invalidation

> - **Next.js App Router BFF:** handles same-origin browser requests, page routing and server-side API access; does not become the source of business rules.

> - Invalidate relevant client queries after Create, Edit, Archive and Restore.

#### §9 Security — CSRF

> - Protect BFF mutation requests against CSRF according to the chosen session-cookie architecture.

#### §10 Design inventory — 02 and corrections

> | 02 | Create Project | `/projects/create` | Default, required Priority unselected, Validation, Duplicate Name, Loading, Error |

> **Approved design corrections:** No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses; Restore requires no confirmation; include Empty/Error/Loading states.

#### Carried over — D-01-09

> | D-01-09 | The Create Project form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it: the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation. |

#### Mobile gate (NFR-006, D9)

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-007-logging-format.md

#### Decision — scope

> - Scope: `apps/api`. `apps/web` follows the same never-logged list; its format is decided when the
>   BFF first logs.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> No endpoint accepts a Workspace ID from the URL, query or
> body.

### docs/adr/ADR-015-unique-name-comparison.md

#### Decision — stored name

> 1. Unicode normalization **NFC**.
> 2. Every run of whitespace is replaced by one space (U+0020), then the ends are trimmed — so
>    `Health  Plan` is stored as `Health Plan`. _(detail)_ Whitespace is what JavaScript `\s`
>    matches; tabs and line breaks therefore become a space.
> 3. The length rule of the epic (2–100) is checked on the result, in UTF-16 units like every other
>    length bound (api-patterns §7).

#### Decision — the web form

> - The web form mirrors only the stored-name normalization and the length rule (Zod). It never
>   computes the key and never decides that a name is a duplicate: it shows the `409` from the
>   server.

### docs/adr/ADR-016-idempotent-mutations.md

#### §2 Creates with a natural key

> A repeated Project or Goal create is `409 …_name_taken` (ADR-015); the client re-reads the list.

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/stories/epic-02/decisions.md

#### D-02-05 — Session read on protected pages

> - **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
>   `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`
>   (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits
>   the session before its frame; no page under those groups exports `instant = false`.

#### D-02-06 — Priority representation

> - **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response,
>   OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority
BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter. Ascending order
>   by the stored value is P1 → P3. The web uses the API values as-is and maps them only to labels.

#### D-02-07 — Description normalization

> - **Decision:** Description is trimmed at both ends only (no NFC, no inner collapse; line breaks
>   and inner text kept as typed). Empty or whitespace-only after trim, `null` and absent are all
>   stored as `NULL`. The ≤1,000 bound (PRJ-BR-010) is counted in UTF-16 units on the trimmed text.
>   Responses carry `description: string | null`. Create and Edit apply the same rule; the web form
>   mirrors it through the shared `descriptionVectors` set (ADR-004).

#### D-02-08 — Control characters in stored names

> - **Decision:** After ADR-015 normalization (whitespace matched by `\s` becomes a space), a stored
>   name that still contains a `\p{Cc}` character (e.g. NUL, DEL, U+0085) is rejected with
>   `400 validation_failed`, code `control_characters` on `name` — the Full Name precedent. The rule
>   belongs to the stored-name rule, so Goal names (EPIC-03) follow it, and its cases are in the
>   shared stored-name reject vectors.

#### D-02-09 — Shared vectors carry the expected stored form

> - **Decision:** Accept entries of a normalizing rule's vector set may carry an optional `stored`
>   field, the expected stored string; the api and the web tests both assert it.

#### D-02-10 — Project response shape

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string |
null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version,
createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header);
>   a duplicate is `409 project_name_taken` with `fieldErrors.name`.

#### D-02-12 — Control characters in Description

> - **Decision:** After the D-02-07 trim, a Description that contains a `\p{Cc}` character other than
>   tab (U+0009), line feed (U+000A) or carriage return (U+000D) — e.g. NUL, DEL, U+0085 — is
>   rejected with `400 validation_failed`, code `control_characters` on `description` (the code of
>   D-02-08). Nothing is stripped. Create and Edit apply it; its cases are in the shared
>   `descriptionVectors` reject entries.

#### D-02-13 — Projects query keys and post-create navigation

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
>   a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8). Create
>   navigates to `/<locale>/projects/<id>` (PRJ-BR-021) even before US-02-03-web delivers the page;
>   US-02-01-web tests assert the target URL, and the end-to-end landing and list inclusion are
>   checked at the acceptance of US-02-03-web and US-02-02-web.

### docs/design/README.md

#### Mockups are references

> **Mockups are visual references, not requirements.** When a mockup disagrees with an epic
> specification, the BRD or the PRD, the written document wins.

#### App shell — content area only

> The header and left sidebar are correct **only** in these two mockups. Headers and sidebars in
> every other mockup (e.g. "Home" item, user block at the sidebar bottom, no top header, different
> order) are wrong: use those mockups for the **page content area only**.

## Existing code

- **Contract consumed** (`docs/stories/epic-02/US-02-01-api/spec.md`, read whole):
  `POST /api/v1/projects` → `201 ProjectResponseDto`; `400 validation_failed` with field codes
  `name`: `is_string`, `min_length`, `max_length`, `control_characters`; `description`:
  `is_string`, `max_length`, `control_characters`; `priority`: `is_in`; `401 session_invalid` /
  `session_expired`; `409 project_name_taken` + `fieldErrors.name`. These are the adapter's
  expected codes and fields.
- **Generated types** `CreateProjectData` (`url: '/api/v1/projects'`), `CreateProjectRequestDto`,
  `ProjectResponseDto`, `CreateProjectErrors` — `packages/api-client/src/generated/types.gen.ts`;
  type-only imports in `lib/api` (§7).
- **Vector sets** `storedNameVectors`, `descriptionVectors` (`NormalizedVectorSet`: accept
  `{ value, note, stored }`, reject `{ value, note }`) —
  `packages/shared/src/validation-vectors/{stored-name,description}.ts`, subpath
  `@archipelago/shared/validation-vectors`; the Zod specs iterate both and assert `stored`.
- **Authenticated adapter model** — `apps/web/src/lib/api/request-verification-email.ts`
  (`getLiveAccessToken`, `apiFailure` with `expected` / `fields`,
  `AbortSignal.timeout(API_TIMEOUT_MS)`, never throws), `lib/api/errors.ts`, `lib/api/types.ts`.
- **Protected mutating route model** — `apps/web/src/app/api/account/verification-email/route.ts`
  (`withSameOrigin`, body parsed then rebuilt, `sessionFailureResponse`,
  `bffErrorResponse(unexpectedFailure)`).
- **Form hook model** — `apps/web/src/features/auth/hooks/use-register-form.ts` (RHF +
  `zodResolver`, `reValidateMode: 'onSubmit'`, `useRef` lock, `useMutation`, `setError` per
  field, `useErrorToast`, `nextMacrotask` before the toast).
- **Zod schema model** — `apps/web/src/features/auth/schemas/register-schema.ts` (`fullName`:
  codes as messages, `.trim()`, UTF-16 `.refine` bounds, `\p{Cc}` refine); Name needs the ADR-015
  transform, not just `.trim()`.
- **Client helpers in `features/auth/{hooks,utils}/`**: `useErrorToast`,
  `useSessionEndedRedirect`, `nextMacrotask`, `bffErrorCode`, `errorText` — not importable from
  `projects` (see R17).
- **UI primitives** — `apps/web/src/components/ui/`: `Field`, `Input`, `Label`, `Button`
  (`isLoading`), `ButtonLink`, `showErrorToast`. `Field` wraps one control with one
  `<label htmlFor>`; **no Textarea and no radio-group primitive** exist (see R18).
- **Protected page model** — `apps/web/src/app/[locale]/(protected)/account/page.tsx`
  (`resolveLocale`, `getMessages`, `generateMetadata`, `page-title` / `page-subtitle`).
- **Sidebar** item Projects → `/projects` exists (`components/layout/nav-items.ts`); the
  `/projects` page does not (US-02-02-web).
- **Feature folder** `apps/web/src/features/projects/` holds only `.gitkeep`.
- **Messages** `features/i18n/messages/{en,uk}.json`: `errors` has `control_characters`,
  `max_length`, `min_length`, `is_not_empty`, `unexpected`; no `is_in`, `is_string`,
  `project_name_taken`, no `projects` namespace.
- **`QueryProvider`** (`src/providers/query-provider.tsx`, §5) has no default options: mutations
  never retry (ADR-016 §6).

## Answered by the repository

- **R1 Page location** — `app/[locale]/(protected)/projects/create/page.tsx` with
  `generateMetadata`; protected by the proxy (not in `PUBLIC_PATHS`), no proxy change. _(epic §4,
  §2; Next docs `01-app/03-api-reference/03-file-conventions/page.md`,
  `01-app/03-api-reference/04-functions/generate-metadata.md`)_
- **R2 Session gate** — none: the page makes no NestJS read (the shell reads the profile). A
  `session_*` answer on submit takes `useSessionEndedRedirect`'s full-page redirect. _(D-02-05,
  §6, §7, §13)_
- **R3 Create path** — a new `withSameOrigin` POST BFF route under `app/api/`; body parsed by the
  Zod request schema and rebuilt; a `lib/api/` adapter calls NestJS with the live access token;
  the route answers `201` with the fields the UI needs, or `BffError`. _(AGENTS.md §3.5, epic
  §8–§9, §7, §11; Next docs `01-app/03-api-reference/03-file-conventions/route.md`)_
- **R4 `workspaceId`** — never sent; NestJS resolves it (an unknown property is `400`). _(ADR-011)_
- **R5 What Zod mirrors** — Name: NFC, `\s+` → one space, trim, 2–100 UTF-16 units, no `\p{Cc}`
  left. Description: trim only, empty → `null`, ≤1,000 UTF-16 units on the trimmed text, no
  `\p{Cc}` except `\t\n\r`. Priority: one of `P1`, `P2`, `P3`, required. Messages are api codes;
  specs iterate the shared sets and assert `stored`. _(ADR-015, D-02-06/07/08/09/12, §10a)_
- **R6 Name comparison** — none in the web: no key, no duplicate check; it shows the `409`.
  _(ADR-015)_
- **R7 Duplicate** — `409 project_name_taken` → `setError('name', { type: 'server', message:
'project_name_taken' })`, values kept, field focused. _(FR-012, D-02-10, §7)_
- **R8 Server failure / timeout** — error toast `errors.unexpected`, never a form-level alert;
  values kept; no retry; the button returns to idle. Story AC-5 cites D-01-20: its rule is §7
  (toast) and §10a (error lifecycle), both in `rules`. _(ADR-016 §6, PRJ-AC-008)_
- **R9 Double submit** — `useRef` lock + `Button isLoading` from submit until the route changes
  after success. _(§10a, PRJ-AC-008)_
- **R10 Priority values** — API values as-is, mapped only to labels and hints; none preselected.
  _(D-02-06, PRJ-BR-011, glossary)_
- **R11 Error lifecycle** — editing a field clears its error; re-validation only on submit.
  _(§10a)_
- **R12 Unsaved-changes prompt** — none; no source asks for it on Create. _(epic §4, UF-01)_
- **R13 Error colors** — `destructive` + text, never orange. _(NFR-007, §9)_
- **R14 Description bound** — UTF-16 units on the trimmed text (an emoji counts 2). _(D-02-07)_
- **R15 Strings** — every key in `en.json` and `uk.json` in the same change; user input never
  translated. _(BR-032, §10)_
- **R16 360 px** — no horizontal page scroll; the two-column mockup layout stacks. _(NFR-006)_
- **R17 Shared client helpers** — `useErrorToast`, `useSessionEndedRedirect` (with
  `internalReturnPath`, `sessionExpiredPath`, `bffErrorCode`), `nextMacrotask` and `errorText`
  move to `src/hooks` / `src/lib/utils` with their specs; `auth` imports updated, behavior
  unchanged. This widens the story into `features/auth`; the human may veto. _(§8 shared code, §7:
  no client import of `@/features/auth`)_
- **R18 Priority and Description controls** — Priority: native radios in a `<fieldset>` with a
  `<legend>` (required marker), each card a `<label htmlFor>` holding its hint, arrow-key
  navigation, the group error as text under the group referenced by `aria-describedby`,
  `aria-invalid` on the radios. Description: a new `components/ui` Textarea that fits `Field` and
  `field-focus`. Both new primitives take their states from §9a. _(§9a, §10a, NFR-005)_

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** The backlog orders Details (US-02-03-web) before Create because Create lands on
  Details, and the List (US-02-02-web) after it; but this story is active while
  `/projects/[id]` and `/projects` do not exist (US-02-03-api/web and US-02-02-api/web are
  `READY`). AC-3 asks that "I land on the new Project's Details and the Projects list includes
  it". How is AC-3 met now?
  - (a) Navigate to `/<locale>/projects/<id>` anyway (a 404 until US-02-03-web ships); tests
    assert the target URL; "the list includes it" is met by invalidating a `['projects']` query
    key prefix that US-02-02-web must use; the end-to-end check runs at that story's acceptance.
  - (b) Pause this story and deliver US-02-03-api/web first (the backlog order).
- **Why it matters:** whether AC-3 is fully testable here, and whether a query-key convention for
  the feature is fixed now (later stories must follow it).
- **Recommended:** (a) — the contract gives the `id` (D-02-10), and the redirect target is fixed
  by PRJ-BR-021; record the `['projects']` key prefix as an epic decision so US-02-02/03-web reuse
  it.

### Q2 [navigation] — blocking

- **Question:** Where does **Cancel** lead? The epic names no target (§4 lists Cancel only for
  Edit); UF-01 step 1 enters from `/projects` or from onboarding.
- **Why it matters:** the Cancel link's `href`, its test, and what the onboarding step overrides.
- **Recommended:** a link (`ButtonLink`) to `/<locale>/projects`, no prompt; the onboarding step
  supplies its own (D-01-09). Until US-02-02-web ships it is a 404, like Q1 (a).

### Q3 [scope] — reuse shape for onboarding and Edit

- **Question:** D-01-09 wants the form reusable with "its own continuation", and the story notes
  the form is shared with US-02-04-web (Edit). How much is built now?
  - (a) `CreateProjectForm` with an optional `onCreated(project)` prop (default: go to Details)
    and the fields as a separate component Edit can reuse; no onboarding wrapper.
  - (b) Only what this page needs; Edit and onboarding refactor when they arrive.
- **Why it matters:** AGENTS.md §5 forbids speculative abstractions; D-01-09 asks for this one.
  A Server Component page cannot pass a function, so the default must live inside the client
  form.
- **Recommended:** (a), limited to the callback prop and a fields component; no other options.

### Q4 [design] — mockup elements beyond the form

- **Question:** Panel 2 shows a breadcrumb "Projects / Create Project", a left column with
  heading, subtitle and a mountain illustration, card-style radios with hints, a counter
  "0 / 1,000", and the button "Create Project →". Which are built? No breadcrumb component and no
  illustration asset exist.
- **Why it matters:** new components or assets, and the 360 px layout.
- **Recommended:** heading + subtitle, card radios with hints, counter, Cancel + Create Project
  (arrow icon `aria-hidden`); skip the illustration (decorative, no asset) and the breadcrumb
  (not in the epic; the sidebar marks Projects active). The layout stacks to one column at narrow
  widths.

### Q5 [copy] — texts in `en` / `uk`

- **Question:** Confirm the copy: title "Create Project" / «Створити проєкт»; subtitle "Add a new
  area of focus to organize your goals." / «Додайте нову сферу фокусу, щоб упорядкувати свої
  цілі.»; Name "Project name" / «Назва проєкту», placeholder "e.g. Build a portfolio" / «напр.,
  Створити портфоліо»; Priority «Пріоритет», hints "High focus / Medium focus / Lower focus" /
  «Високий фокус / Середній фокус / Нижчий фокус»; Description "(optional)" / «(необов'язково)»,
  placeholder "What is this project about?" / «Про що цей проєкт?»; buttons Cancel / «Скасувати»,
  "Create Project" / «Створити проєкт», pending "Creating…" / «Створення…»; duplicate "A project
  with this name already exists. Archived projects count too." / «Проєкт із такою назвою вже
  існує. Архівні проєкти теж враховуються.»; `is_in` "Choose a priority." / «Оберіть
  пріоритет.».
- **Why it matters:** PRJ-BR-009 reserves archived names, so a user may hit a duplicate they cannot
  see in the Active list; the message decides whether that is explained.
- **Recommended:** as listed; generic `min_length` / `max_length` texts stay shared.

### Q6 [states] — Description counter and the over-limit case

- **Question:** Is typing beyond 1,000 blocked (`maxLength`) or allowed with an error on submit?
  What does the counter count?
- **Why it matters:** AC-2 expects an inline error for "a Description over 1,000 characters", which
  a hard `maxLength` would make unreachable by typing; a raw counter would show 1,001 for valid
  text with a trailing space (D-02-07 counts the trimmed text).
- **Number format:** the count is filled with `formatMessage` (`String(value)`), so "1000" would
  sit next to a grouped "1,000" (en) / "1 000" (uk); grouped numbers need `Intl` formatting, which
  web-patterns §10 leaves to an ADR. (a) both numbers ungrouped, "n / 1000" in both locales — no
  ADR; (b) grouped — blocks on a new ADR.
- **Recommended:** no `maxLength`; the counter shows the trimmed length in UTF-16 units (R14) as
  "n / 1000" (option a), is the field's hint (`aria-describedby`, not a live region), and turns
  `destructive` with the error over the limit.

### Q7 [states] — duplicate after an ambiguous failure

- **Question:** After a timeout the Project may already exist; the repeat then gets
  `409 project_name_taken` for the user's own new Project (ADR-016 §2). Anything beyond the
  duplicate error?
- **Why it matters:** the user may believe the create failed; the List that would show it does not
  exist yet.
- **Recommended:** nothing extra: the duplicate text of Q5 plus invalidating `['projects']` after
  any failure (ADR-016 §6); the id is unknown, so no link can be offered.

## Needs an ADR

None, if Q6 takes option (a) (ungrouped "n / 1000"). Grouped numbers in the counter would need
the locale number-formatting ADR that web-patterns §10 leaves open, and would block the story.

## Drift

None between the documents. The mockup's app shell is not authoritative (design README); only
the Default state of panel 2 is drawn, the other states of epic §10 row 02 are built from the text.

## Mockups (web)

- `docs/design/mockups/epic-02-projects/projects-management.png` — panel **2. Create Project**
  (content area only): Name with placeholder, Priority P1/P2/P3 radio cards with hints, none
  selected, Description (optional) textarea with "0 / 1,000", Cancel and Create Project.
- Panel **4. Edit Project** shows the same fields filled (reference for the shared fields, Q3).
- App shell: `docs/design/mockups/general/alignment-dashboard.png`.
