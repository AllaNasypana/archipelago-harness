---
artifact_type: context
story: US-02-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T19:59:56Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 936415262dc6 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
---

# US-02-05-web — Context

## Story in one line

On Project Details (`/<locale>/projects/<id>`), an Active Project gets an **Archive** action that
opens a local confirmation dialog explaining the consequences (Goals keep statuses; no new Goals,
Contributions or progress; Weekly Focus entries stay marked Archived) and archives on confirm; an
Archived Project gets **Restore**, which runs at once and shows a "Project restored" success
toast. Both call new same-origin BFF POST routes that forward to the US-02-05-api endpoints, never
retry, re-read the page on failure, and leave the Projects list showing the new status.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-015

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate with a toast; Goals keep their own states.

#### BR-009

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

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-006

> | PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |

#### PRJ-BR-013

> | PRJ-BR-013 | Archiving a Project preserves each Goal's own status and archive state. |

#### PRJ-BR-014

> | PRJ-BR-014 | While the parent Project is archived, creating Goals, adding Contributions and changing Goal Progress are blocked. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### PRJ-BR-016

> | PRJ-BR-016 | Archive requires a confirmation dialog explaining consequences for Goals, Contributions and Weekly Focus. |

#### PRJ-BR-017

> | PRJ-BR-017 | Goals belonging to an archived Project remain in the current Weekly Focus, marked Archived with a warning; plans are not automatically changed. |

#### PRJ-BR-018

> | PRJ-BR-018 | Restoring a Project makes it Active, preserves each Goal's own state, and does not automatically modify Weekly Focus. |

#### PRJ-BR-023

> | PRJ-BR-023 | Restore requires no confirmation; show a success notification when complete. |

#### §3 operation matrix — Archive, Restore

> | Archive | Allowed with confirmation | Not applicable |

> | Restore | Not applicable | Allowed immediately |

#### §4 routes — Details, Archive Confirmation, Archived, Restore Success

> | Project Details (Active) | `/projects/[id]` | View information and Goals; Edit and Archive actions. |

> | Archive Confirmation | `/projects/[id]` | Modal dialog; Cancel preserves Active; Confirm archives. |

> | Project Details (Archived / read-only) | `/projects/[id]` | View Goals and Restore action; no Edit/Create Goal. |

> | Restore Success | `/projects/[id]` | Restored Active state and success notification. |

#### §4 locale prefix

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10).

#### UF-04 — Archive Project

> 1. From Active Project Details, select **Archive**.
> 2. Show a confirmation dialog describing: existing Goals retain their statuses; no new Goals/Contributions/progress changes while archived; current Weekly Focus entries remain with an Archived warning.
> 3. **Cancel** closes dialog with no mutation.
> 4. **Archive Project** marks the Project Archived; historical records and plan versions are preserved.
> 5. Details becomes read-only and offers Restore.

#### UF-06 — Restore Project

> 1. From Archived Project Details, select **Restore**.
> 2. Restore executes immediately, without confirmation.
> 3. Project becomes Active; show **Project restored** success notification.
> 4. Goals retain their individual statuses; Weekly Focus and finalized history remain unchanged.

#### PRJ-AC-011

> - **PRJ-AC-011:** Active / Archived / All filters work and Archived Projects remain discoverable.

#### PRJ-AC-022

> - **PRJ-AC-022:** Archive is available only for Active Projects.

#### PRJ-AC-023

> - **PRJ-AC-023:** Archive requires a confirmation dialog explaining impact on Goals, Contributions, Progress and Weekly Focus.

#### PRJ-AC-024

> - **PRJ-AC-024:** Canceling confirmation does not change the Project.

#### PRJ-AC-029

> - **PRJ-AC-029:** Archived Project Details is read-only and offers Restore.

#### PRJ-AC-030

> - **PRJ-AC-030:** Restore is available for Archived Projects and requires no confirmation dialog.

#### PRJ-AC-031

> - **PRJ-AC-031:** Restore changes the Project to Active and shows a success notification.

#### PRJ-AC-037

> - **PRJ-AC-037:** The backend enforces Archived restrictions regardless of UI state.

#### PRJ-AC-040

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

#### §8 query invalidation

> - Invalidate relevant client queries after Create, Edit, Archive and Restore.

#### §9 security

> - Do not rely on disabled frontend controls for archive enforcement.

> - Protect BFF mutation requests against CSRF according to the chosen session-cookie architecture.

#### §10 design inventory 05–07

> | 05 | Archive Confirmation | `/projects/[id]` | Modal warning, Cancel, Confirm, pending/error feedback |

> | 06 | Archived Project Details | `/projects/[id]` | Archived badge, read-only, individual Goal statuses, Restore |

> | 07 | Restore Success | `/projects/[id]` | Active state, success toast, preserved Goal statuses |

#### §10 approved design corrections

> **Approved design corrections:** No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses; Restore requires no confirmation; include Empty/Error/Loading states.

#### §11 QA — Cancel, Restore

> | Cancel Archive dialog | Project remains Active |

> | Restore Archived Project | Immediate restoration and success notification |

#### §13.4 repeated transitions

> 4. ~~Error codes, optimistic concurrency handling and idempotency policy for mutations~~ — resolved: ADR-008, ADR-012, ADR-016. A repeated Archive or Restore of a Project already in that state succeeds without change (BRD D30).

#### Mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions — target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — state transitions without a payload

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
>   NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — 401 split by code

> - **401 is split by `code` (owner-approved 2026-11-13).** NestJS answers both a failed sign-in and a
>   dead session with `401`. `apps/web` maps `ApiError` to `BffError` in `lib/api` and keys on
>   `code`: only `session_invalid` means "session ended" (web-patterns §7: clear client state,
>   redirect to login); `invalid_credentials` reaches the sign-in form as a form-level error.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/stories/epic-02/decisions.md

#### D-02-01 — Goals section before Goals exist

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

#### D-02-03 — Weekly Focus effects

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

#### D-02-10 — Project response shape

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string |
> null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version,
> createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header);
>   a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and
>   restore endpoints return the same shape.

#### D-02-13 — Projects query keys

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
>   a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8).

#### D-02-14 — Toast position and success lifetime

> - **Decision:** Every toast of the product (one `Toaster`, every route group) sits at the top
>   right, its top edge just below the app header with a small gap, 16 px from the right edge, on
>   every width and page; it never covers the header controls (LocaleToggle, profile menu with Log
>   out). A `success` toast has the same lifecycle as the other tones (D-01-20): it stays until its
>   Close button, no auto-dismiss.

#### D-02-18 — Another Workspace's resource

> - **Decision:** (a). `403 forbidden` of a resource read by ID → an in-shell Access Denied page that
>   names no resource and shows nothing of it; `404` and malformed IDs stay "not found". Every later
>   resource page by ID follows it; web-patterns §6 changes. US-00-11-web delivers it and switches
>   `requireProject` for both by-ID Project pages (Details and Edit); until then US-02-04-web reads
>   through `requireProject` unchanged (backlog order note).

### docs/design/README.md

#### Foundations — Templates (Confirmation)

> Confirmation: a centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Badges (status)

> Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Messages

> A toast (top right, at header level, on every page) reports the result of an action; a banner reports a lasting
>   state of the page

#### EPIC-02 — screen row 03, 05–07

> | 03, 05–07 | [03-project-details.html](mockups/epic-02-projects/03-project-details.html) | `/projects/[id]`      | Active, Save success, Archive dialog (+ pending, error), Archived, Restore (+ pending, success, error), Loading, Error |

#### EPIC-02 — List (where Archive and Restore live)

> Archive and Restore stay on Details (UF-04, UF-06).

#### EPIC-02 — Details

> - **Details.** Priority badge next to the title; Edit and Archive as `outline` actions. Archived:
>   Archived badge, an info banner, and Restore as the only action.

#### EPIC-02 — Approved

> - **Approved** (owner, 2026-11-26): the row actions above, a `success` toast tone for Save and
>   Restore, and the Archive failure shown inside the dialog.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `POST /api/v1/projects/{id}/archive`, `…/restore` (no body, `200 ProjectResponseDto`; `400`, `401 session_invalid`/`session_expired`, `403 forbidden`, `404 project_not_found`; no `409`) | `docs/stories/epic-02/US-02-05-api/spec.md`; generated `ArchiveProjectData`/`RestoreProjectData`, `…Errors`, `…Response` in `packages/api-client/src/generated/types.gen.ts` | type-only imports in the two new `lib/api` adapters (`satisfies …Data['url']` as in `update-project.ts`) |
| `updateProject` adapter: token via `getLiveAccessToken`, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `apiFailure(response, { expected })`, `isProjectBody` shape check | `apps/web/src/lib/api/update-project.ts`, `get-project.ts`, `errors.ts` | template for `archive-project.ts` / `restore-project.ts` |
| `PATCH /api/projects/[id]`: `withSameOrigin`, `sessionFailureResponse`, `bffErrorResponse(unexpectedFailure)` | `apps/web/src/app/api/projects/[id]/route.ts` | template for `app/api/projects/[id]/archive/route.ts`, `…/restore/route.ts` |
| `patchUpdateProject` request (never rejects, `redirectIfEnded`, outcome mapped by `code`) | `features/projects/requests/patch-update-project.ts`, `utils/to-update-project-outcome.ts` | template for the two `post-*` requests |
| `useSessionEndedRedirect` | `src/hooks/use-session-ended-redirect.ts` | `session_*` → full-page redirect (§7, §13) |
| `PROJECTS_QUERY_KEY = ['projects']` | `features/projects/constants.ts` | invalidated on settle (D-02-13), as `use-edit-project-form.ts` does |
| `router.refresh()` in `useTransition` | `hooks/use-retry-project-load.ts`, `hooks/use-edit-project.ts` | re-read of the gate after success or failure |
| `ProjectDetails` (Server Component; `isArchived`; Edit link only when Active; Archived badge + info `Banner`) | `features/projects/components/project-details.tsx` | add Archive (Active) and Restore (Archived) to `actions` |
| `ProjectDetailsGate` → `requireProject` (`notFound()` for `403`/`404`/`400`, `null` → `ProjectLoadError`) | `components/project-details-gate.tsx`, `utils/require-project.ts` | the re-read after a mutation goes through it unchanged |
| `ProjectPageHeader` (`h1.page-title` with `tabIndex={-1}`, `actions` slot) | `components/project-page-header.tsx` | possible focus target (Q3) |
| `Button` (`isLoading`: spinner, `aria-busy`, label kept; `keepFocus` → `aria-disabled`) | `src/components/ui/button.tsx` | Archive Project / Restore pending |
| `showErrorToast` (tones incl. `success`), `useErrorToast` | `components/ui/error-toast.tsx`, `src/hooks/use-error-toast.ts` | Restore success / failure toast |
| `Banner` (`info`, `warning`) | `components/ui/banner.tsx` | no `destructive` tone today; the in-dialog error may need one or `ErrorToast` inline (§7 inline alert) |
| `Sheet` — Radix Dialog, left panel only; `focusFirstControl` | `components/ui/sheet.tsx`, `lib/utils/focus-first-control.ts` | no centered dialog exists; `@radix-ui/react-dialog` 1.3.1 is pinned (R4) |
| Messages `projects.details.*` (`statusArchived`, `archivedTitle`, `archivedText`…), `errors.unexpected`, `toast.dismiss` | `src/features/i18n/messages/en.json`, `uk.json` | new keys for Archive, dialog, Restore, restored toast in both files |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the Restore success toast dismiss itself? | No: `success` stays until Close (the story note's open point is already settled) | D-02-14 |
| R2 | Where is an Archive failure shown? | Inside the dialog, dialog stays open, nothing retried | design README EPIC-02 Approved; mockup state "05 Archive error" |
| R3 | Is the dialog its own URL? | No, local state on `/projects/[id]` | §4 Archive Confirmation row; pattern 03 |
| R4 | Which dialog primitive? | None centered exists; a new `components/ui` primitive on the pinned `@radix-ui/react-dialog` meets Foundations "Confirmation" without a new dependency (Radix gives focus trap, Esc, outside click, focus return; `aria-modal` set explicitly as in `sheet.tsx`). The mockup's `role="alertdialog"` with "click outside closes" does not match Radix AlertDialog defaults | pattern 03, `sheet.tsx`, `package.json` |
| R5 | Pending label "Archiving…" / "Restoring…" as drawn? | No: `Button isLoading` keeps the label and adds a spinner and `common.loading` | pattern 09a Loading (binds over the mockup's copy) |
| R6 | Success toast after Archive? | None: Details becomes read-only with Restore | UF-04 step 5; mockup state 06 |
| R7 | Is `version` sent? Any `409`? | No `version`; no body; no `409` from either endpoint | ADR-012 state transitions; US-02-05-api spec |
| R8 | Repeat on an already-reached state? | `200` = success: e.g. Archive after another tab archived → page shows Archived | ADR-016 §4, §13.4 |
| R9 | How does Details show the new state? | `router.refresh()` in a transition re-runs the gate (`use-router.md`: "Refresh the current route…"; `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`) | §13, `use-edit-project.ts` |
| R10 | Toast before a refresh that unmounts the caller | `showErrorToast` directly, not `useErrorToast` | pattern 07 |
| R11 | Error mapping | `session_invalid` / `session_expired` / `session_missing` → `useSessionEndedRedirect`; any other failure (`403`/`404`/`400`/`5xx`/timeout/network) → error shown + re-read; the re-read of a missing/foreign Project renders Not Found via `requireProject` | pattern 07; ADR-008; `require-project.ts`; D-02-18 (403 page later, US-00-11-web) |
| R12 | BFF routes | `POST /api/projects/[id]/archive` and `/restore`, `withSameOrigin`, no body forwarded, `sessionFailureResponse` on failure | pattern 11; epic §9 CSRF |
| R13 | Activity: Details stays mounted when navigating away | Dialog open, error and pending state reset in a `useLayoutEffect` cleanup (`02-guides/preserving-ui-state.md` → dropdown `isOpen` example) | pattern 10a, `use-edit-project-form.ts` |
| R14 | Double submit | Synchronous `useRef` lock + `isLoading`; convenience only | ADR-016 §6; pattern 10a; `use-edit-project-form.ts` |
| R15 | Archive offered only when Active; Restore only when Archived; server enforces anyway | UI shows by `status`; no reliance on it | PRJ-AC-022/030/037, epic §9 |
| R16 | Restore button variant | `default` (the only action when Archived, mockup); Archive `outline` next to Edit; dialog confirm `default`, Cancel `outline` | Foundations Actions; README Details |
| R17 | Dialog body content in EPIC-02 (no Goals yet) | Shown as drawn; Goals and Weekly Focus effects are promises delivered by EPIC-03/06 | PRJ-BR-016, D-02-01, D-02-03 |

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** AC-5 says the Projects list shows the new status "without a page reload", and
  D-02-13 says Archive/Restore invalidate `['projects']`. The list is a gate read with no
  TanStack cache (ADR-019), so the invalidation reaches nothing. A `Link` push to `/projects`
  (back link, sidebar) re-reads the dynamic page (`staleTimes.dynamic` default 0,
  `…/05-config/01-next-config-js/staleTimes.md`), but browser **Back** reuses the Client Cache
  ("reused during browser back/forward navigation", `…/01-app/04-glossary.md` → Client Cache;
  `router.refresh()` clears only the current route, `use-router.md`). Which paths must AC-5 cover?
- **Why it matters:** decides whether the story needs extra invalidation (e.g. revalidation of the
  list path, or refreshing on return) and what the tests and the manual check assert.
- **Recommended:** AC-5 covers link navigation (back link "Projects", sidebar); keep the
  D-02-13 invalidation for consistency; accept browser Back showing the cached list until refresh
  as a known Next.js limit, noted in the spec. Matches ADR-019 ("fresh because the user navigates
  to it or the page is refreshed").

### Q2 [states] — blocking

- **Question:** After an ambiguous failure (timeout 5 s, network, `5xx`) the page is re-read, and
  the re-read may show the target state already reached (the request did commit). ADR-016 §6 says
  the dialog "stays open … and shows the error"; NFR-003 D30 says "the user sees the current state
  and decides". Archive: the refresh re-renders the page Archived, which removes the Archive action
  and its dialog. Restore: an error toast stays over an Active page. What should the user see?
- **Why it matters:** the AC-3/AC-4 failure branches, dialog lifetime, focus and the tests.
- **Recommended:** the re-read decides. If it shows the target state, the dialog closes (Archive)
  and the page shows the true state; the error stays visible as the honest outcome of the
  attempt (no success toast is invented, PRJ-AC-040) — for Archive as a destructive toast once the
  dialog is gone, for Restore the already-shown error toast. If the re-read shows the old state,
  the dialog stays open with its error (Archive) or the page stays Archived with the toast
  (Restore), and the user may repeat.

### Q3 [a11y]

- **Question:** On success the trigger disappears: after Archive the dialog closes over a page
  whose Archive button is gone; after Restore the Restore button is replaced by Edit and Archive.
  Pattern 09a "returns focus to its trigger" has no target. Where does focus go?
- **Why it matters:** keyboard and screen-reader users must not lose focus to `<body>` (NFR-005).
- **Recommended:** to the page title `h1.page-title` (already `tabIndex={-1}` in
  `ProjectPageHeader`), which announces the Project with its new status badge; the Restore toast
  is a polite live region and takes no focus (pattern 07). On dialog open, focus starts on Cancel
  (mockup note); on Cancel/Esc, focus returns to Archive.

### Q4 [states]

- **Question:** While the archive request is pending, can the dialog be closed (Esc, outside
  click, Close), or only Cancel is disabled as drawn?
- **Why it matters:** a dialog closed mid-request hides its outcome (success or in-dialog error).
- **Recommended:** every close path is blocked while pending (Cancel `aria-disabled`, Esc and
  outside click ignored); the dialog closes only on success.

### Q5 [copy]

- **Question:** Confirm the copy from mockup 03 (`en` / `uk`): action "Archive" / «Архівувати»;
  dialog title "Archive this project?"; "“{name}” will be archived." / «Проєкт «{name}» буде
  архівовано.»; four bullets (goals keep statuses; no goals, contributions or progress until
  restored; Weekly Focus goals stay marked Archived; nothing is deleted, restore any time); Cancel;
  "Archive Project"; in-dialog error "Couldn't archive the project. Try again."; "Restore" /
  «Відновити»; toast "Project restored" / «Проєкт відновлено»; Restore failure toast
  `errors.unexpected`.
- **Why it matters:** the en/uk keys and the tests' accessible names.
- **Recommended:** as drawn, with the pending labels dropped (R5); the uk name quote uses «».

## Needs an ADR

None.

## Drift

- Epic §8 "Invalidate relevant client queries after … Archive and Restore" and D-02-13 vs ADR-019
  (the Projects list is a gate read; no client query holds it). ADR-019 is the later, more
  specific decision; the intent is met by reading on navigation. Scope of AC-5: Q1.
- The story's correction "not on the list as panel 7 draws it" refers to the removed PNG board;
  HTML mockup 03 already draws Restore success on Details (`/projects/[id]`). No conflict.
- Mockup pending labels "Archiving…" / "Restoring…" vs pattern 09a (label stays): pattern wins (R5).

## Mockups (web)

- `docs/design/mockups/epic-02-projects/03-project-details.html` — states: `active` (Edit +
  Archive `outline` actions), `archive` (dialog; note: local state, Cancel/Esc/outside click close
  with no change, focus starts on Cancel), `archive-pending` (Cancel `aria-disabled`, confirm
  busy), `archive-error` (destructive banner `role="alert"` inside the dialog; dialog stays open,
  nothing retried), `archived` (Archived badge, info banner, Restore as the only action),
  `restoring` (Restore busy), `restored` (Active page + `success` toast "Project restored"),
  `restore-error` (stays Archived + destructive toast `errors.unexpected`). Content area only; app
  shell per D17. Check 360 px (mobile gate): the dialog must fit without horizontal scroll.
- `docs/design/mockups/_shared/mockup.js` → `dialog()` — the drawn dialog markup
  (`role="alertdialog"`, `aria-modal`, `max-w-md`, warning icon, `section-title`).
