---
artifact_type: epic_decisions
epic: EPIC-02
version: 25
updated_at: 2026-12-25T12:07:00Z
produced_by: backlog-sync
feedback:
  - {
      at: 2026-11-28T13:12:48Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'Owner decisions BRD v1.4 (FR-049, FR-050): error-only toasts gone after 10 s; unsaved-changes guard for Create and Edit Project; record both as decisions that supersede the old ones',
    }
---

# EPIC-02 — Decisions

Seeded at BACKLOG_SYNC. D-02-02…04 record where the epic's cross-epic contracts (§7) are
delivered; they were placed by backlog-sync and are confirmed or changed by the human at
HUMAN_BACKLOG_APPROVAL.

### D-02-01 — Goals Count and the Goals section before Goals exist

- **Status:** DECIDED
- **Question:** PRJ-BR-002 / PRJ-AC-009 put a Goals Count column in the Projects List, and
  PRJ-BR-005 / PRJ-AC-013 a list of associated Goals on Project Details (mockup panels 1, 3, 6).
  Goals do not exist until EPIC-03 (module map: `goals` planned in EPIC-03), and `goals` depends
  on `projects`, so the EPIC-02 `projects` endpoints cannot count or list Goals without a cycle.
  What do the List and Details pages show in EPIC-02?
  - (a) **Recommended:** nothing Goal-related yet. The List has Name, Priority, Actions; Details
    has the Project information only. EPIC-03 adds the Goals Count column and the Goals section
    with real data (PRJ-AC-012, PRJ-AC-013/014/029 Goal parts move there).
  - (b) A Goals column and an empty Goals section ("No goals yet") now, with no data source;
    EPIC-03 replaces them with real data. Shows the final layout earlier, but the column shows a
    value the system does not compute.
  - (c) Another option.
- **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
  now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
  mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
  EPIC-03 replaces both with real data.
- **Source:** backlog-sync, 2026-11-26 (epic §2, §6.2 vs module map dependency direction); human,
  design review of the EPIC-02 HTML mockups, 2026-11-26
- **Affects:** US-02-02-web, US-02-03-web; EPIC-03 backlog (the api stories return no Goal data
  under either option)
- **Hands off to:** EPIC-03 (Goals Count incl. archived Goals, PRJ-AC-012; Goals on Details with
  their own statuses, PRJ-AC-013/014/029; where the combined read lives given `goals` →
  `projects` is settled in that epic)

### D-02-02 — Archived Project restrictions on Goals, Contributions and Progress

- **Status:** DECIDED
- **Decision:** EPIC-02 delivers the Project's archived state and refuses edits of an Archived
  Project (US-02-04-api). The restrictions that act on other data — no new Goal, no Goal
  edit/complete/reopen/restore, no new/edited/deleted Contribution, no Progress change while the
  parent Project is Archived (PRJ-BR-014, PRJ-AC-026, PRJ-AC-033 Goal part, PRJ-AC-037 Goal part,
  BR-009, BR-011, C10), and the proof that Archive/Restore keep each Goal's own status and
  archive flag (PRJ-AC-025, PRJ-AC-032) — are delivered by the epics that own that data. They
  read the Project's state through the `projects` contract (ADR-011 references); the first
  EPIC-03 story adds that contract method. EPIC-02 publishes none (no consumer yet). Epic §13.7
  (archive racing an in-flight Contribution/Progress request) is settled in the EPIC-04 and
  EPIC-05 specifications.
- **Source:** EPIC-02 §3, §7 (cross-epic compatibility contracts); placement proposed by backlog-sync, 2026-11-26; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-02-04-api, US-02-05-api; EPIC-03, EPIC-04, EPIC-05 backlogs
- **Hands off to:** EPIC-03, EPIC-04, EPIC-05

### D-02-03 — Weekly Focus effects of Archive, Restore and Priority changes

- **Status:** DECIDED
- **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
  Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
  Archived with a warning, Restore rebuilds nothing, a Priority change updates current
  recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
  PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.
- **Source:** EPIC-02 §7; placement proposed by backlog-sync, 2026-11-26; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-02-04-api, US-02-05-api; EPIC-06 backlog
- **Hands off to:** EPIC-06
- **Superseded in part (2026-12-17):** BRD D43 (BR-009) and EPIC-06 D-06-29 replace "Restore
  rebuilds nothing": archiving a Project archives its Goals, and Restore Project restores exactly
  the Goals archived with it. The rest of this decision stands.

### D-02-04 — Historical records untouched by Project operations

- **Status:** DECIDED
- **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
  The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
  rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
  (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
  once it exists.
- **Source:** EPIC-02 §7, §12; placement proposed by backlog-sync, 2026-11-26; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-02-04-api, US-02-05-api; EPIC-04, EPIC-05, EPIC-06, EPIC-08 backlogs
- **Hands off to:** EPIC-04, EPIC-05, EPIC-06, EPIC-08

### D-02-05 — Session read on protected pages (Suspense rule)

- **Status:** DECIDED
- **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
  `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`
  (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits
  the session before its frame; no page under those groups exports `instant = false`. On a first
  document load an ended session may briefly paint the shell and the page's static frame before
  the streamed redirect, as long as no account or page data reaches the browser. The session read
  stays in React `cache`, never `'use cache'` / `'use cache: private'`. Written into web-patterns
  §6 and §11 by US-00-07-web.
- **Source:** D-01-37; human, US-00-07-web CLARIFICATION Q1, Q3, Q6, 2026-11-26
- **Affects:** US-00-07-web; every EPIC-02 web story that adds a protected page

### D-02-06 — Priority representation (wire and storage)

- **Status:** DECIDED
- **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response,
  OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority
BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter. Ascending order
  by the stored value is P1 → P3. The web uses the API values as-is and maps them only to labels.
- **Source:** EPIC-02 §2 "Priority representation"; human, US-02-01-api CLARIFICATION Q1, 2026-11-26
- **Affects:** US-02-01-api … US-02-05-api, the EPIC-02 web stories; EPIC-03 Goal priority

### D-02-07 — Project Description normalization

- **Status:** DECIDED
- **Decision:** Description is trimmed at both ends only (no NFC, no inner collapse; line breaks
  and inner text kept as typed). Empty or whitespace-only after trim, `null` and absent are all
  stored as `NULL`. The ≤1,000 bound (PRJ-BR-010) is counted in UTF-16 units on the trimmed text.
  Responses carry `description: string | null`. Create and Edit apply the same rule; the web form
  mirrors it through the shared `descriptionVectors` set (ADR-004).
- **Source:** PRJ-BR-010; human, US-02-01-api CLARIFICATION Q2, 2026-11-26
- **Affects:** US-02-01-api, US-02-04-api, the EPIC-02 web Create/Edit stories

### D-02-08 — Control characters in stored names

- **Status:** DECIDED
- **Decision:** After ADR-015 normalization (whitespace matched by `\s` becomes a space), a stored
  name that still contains a `\p{Cc}` character (e.g. NUL, DEL, U+0085) is rejected with
  `400 validation_failed`, code `control_characters` on `name` — the Full Name precedent. The rule
  belongs to the stored-name rule, so Goal names (EPIC-03) follow it, and its cases are in the
  shared stored-name reject vectors.
- **Source:** ADR-015 (silent); human, US-02-01-api CLARIFICATION Q3, 2026-11-26
- **Affects:** US-02-01-api, US-02-04-api, the EPIC-02 web Create/Edit stories; EPIC-03 Goal names

### D-02-09 — Shared vectors carry the expected stored form

- **Status:** DECIDED
- **Decision:** Accept entries of a normalizing rule's vector set may carry an optional `stored`
  field, the expected stored string; the api and the web tests both assert it. Used by
  `storedNameVectors` (BR-007 D29 / ADR-015; named for the rule, Goal names reuse it) and
  `descriptionVectors` (PRJ-BR-010, D-02-07). It is a value, not a message or code, so it stays
  within ADR-004's "values and a one-line reason only"; promote it to ADR-004 at the story's
  HUMAN_ACCEPTANCE.
- **Source:** ADR-004 shape; human, US-02-01-api CLARIFICATION Q4, 2026-11-26
- **Affects:** US-02-01-api, US-02-04-api, the EPIC-02 web Create/Edit stories; EPIC-03 Goal names

### D-02-10 — Project response shape

- **Status:** DECIDED
- **Decision:** A Project in an API response is `{ id, name (stored form), description: string |
null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version,
createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header);
  a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and
  restore endpoints return the same shape.
- **Source:** ADR-008, ADR-012 Read, ADR-015; human, US-02-01-api CLARIFICATION Q6, 2026-11-26
- **Affects:** US-02-01-api … US-02-05-api, the EPIC-02 web stories

### D-02-11 — ADR-011 load-then-check helper placement

- **Status:** DECIDED
- **Decision:** US-02-01-api adds only the `workspaces` contract method that returns the caller's
  Workspace for a `userId` inside the caller's transaction. The load-then-check helper (`403` for
  another Workspace's Project, ADR-011 Consequences) is added by US-02-03-api together with its
  first use case, a read by ID.
- **Source:** ADR-011 Consequences; AGENTS.md §5 (no speculative abstractions); human,
  US-02-01-api CLARIFICATION Q7, 2026-11-26
- **Affects:** US-02-01-api, US-02-03-api

### D-02-12 — Control characters in Description

- **Status:** DECIDED
- **Decision:** After the D-02-07 trim, a Description that contains a `\p{Cc}` character other than
  tab (U+0009), line feed (U+000A) or carriage return (U+000D) — e.g. NUL, DEL, U+0085 — is
  rejected with `400 validation_failed`, code `control_characters` on `description` (the code of
  D-02-08). Nothing is stripped. Create and Edit apply it; its cases are in the shared
  `descriptionVectors` reject entries.
- **Source:** D-02-07 (silent), PRJ-BR-010; spec review F1 (NUL → 500 at insert); human,
  US-02-01-api CLARIFICATION Q8, 2026-11-26
- **Affects:** US-02-01-api, US-02-04-api, the EPIC-02 web Create/Edit stories

### D-02-13 — Projects query keys and post-create navigation

- **Status:** DECIDED
- **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
  a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8). Create
  navigates to `/<locale>/projects/<id>` (PRJ-BR-021) even before US-02-03-web delivers the page;
  US-02-01-web tests assert the target URL, and the end-to-end landing and list inclusion are
  checked at the acceptance of US-02-03-web and US-02-02-web.
- **Source:** PRJ-BR-021, PRJ-AC-007, epic §8 (query invalidation); human, US-02-01-web
  CLARIFICATION Q1, 2026-11-26
- **Affects:** US-02-01-web, US-02-02-web, US-02-03-web, US-02-04-web, the Archive/Restore web stories

### D-02-14 — Toast position and the success tone's lifetime

- **Status:** DECIDED
- **Decision:** Every toast of the product (one `Toaster`, every route group) sits at the top
  right, its top edge just below the app header with a small gap, 16 px from the right edge, on
  every width and page; it never covers the header controls (LocaleToggle, profile menu with Log
  out). A `success` toast has the same lifecycle as the other tones (D-01-20): it stays until its
  Close button, no auto-dismiss. This refines the design README Foundations "top right, at header
  level" and the drawn overlay in the mockups.
- **Source:** design README Foundations, D-01-20, WCAG 2.2.1 and 2.4.11 (NFR-005); human,
  US-00-08-web CLARIFICATION Q1, Q2, 2026-11-26
- **Affects:** US-00-08-web, US-02-04-web (Save), US-02-05-web (Restore), every later story that
  shows a toast
- **Superseded in part by D-02-22** (2026-11-28): the `success` tone and the "stays until Close"
  lifetime are withdrawn; the position stays as decided here.

### D-02-15 — Projects list filter parameter

- **Status:** DECIDED
- **Decision:** `GET /api/v1/projects` takes the query parameter `status` with the values
  `active`, `archived`, `all`; an absent `status` means `active` (PRJ-BR-004). An unknown value
  is `400 validation_failed` with `fieldErrors.status: ["is_in"]`. The web keeps its own rule
  that an unknown filter in the page URL shows Active (US-02-02-web AC-2) and always sends a known
  value.
- **Source:** epic §8, §13.3 (names open), ADR-013 (filters per epic), D-02-10 (item `status`);
  human, US-02-02-api CLARIFICATION Q1, 2026-11-26
- **Affects:** US-02-02-api, US-02-02-web

### D-02-16 — Where the ADR-011 load-then-check helper lives

- **Status:** DECIDED
- **Decision:** The shared helper lives in `workspaces/contracts/`, next to `CallerWorkspace`. It
  takes the loaded owner `workspaceId` (or `null` when no row exists) and the caller's Workspace,
  and throws a not-found error carrying the resource type or a forbidden error, both exported from
  `workspaces/contracts`. Each module's presentation maps them to `404 <resource>_not_found` and
  `403 forbidden` with `ApiErrorException`; the error filter stays module-free. Not in
  `src/common/`. The helper itself writes the one `warn` on a refused access: message
  `workspace resource access refused`, fields `userId`, `resourceType`, `resourceId`; never a
  Workspace ID, a name or a description; `404` is not logged.
- **Source:** ADR-011 Consequences, ADR-007, D-02-11, `apps/api/AGENTS.md` (`common/` holds no
  business logic); human, US-02-03-api CLARIFICATION Q1, Q2, 2026-11-26
- **Affects:** US-02-03-api, US-02-04-api, US-02-05-api, every later module that loads a
  Workspace resource by ID

### D-02-17 — Edit of an Archived Project: code and precedence

- **Status:** DECIDED
- **Decision:** An edit of an Archived Project is `409 project_archived` in the ADR-008 format,
  with no `fieldErrors` and no copy of the current state. The conditional write is `UPDATE …
WHERE id = $1 AND version = $2 AND archived_at IS NULL`; when it changes zero rows, the use case
  re-reads the Project in the same Unit of Work: Archived → `project_archived` whatever the
  `version` (it wins over `stale_write`), otherwise `409 stale_write`. The web re-reads the
  Project in both cases and shows its current state (UF-03 step 6).
- **Source:** ADR-012 (Refusal, State transitions), ADR-016 §4, PRJ-AC-020, PRJ-AC-037, UF-03
  step 6; human, US-02-04-api CLARIFICATION Q1, 2026-11-27
- **Affects:** US-02-04-api, US-02-04-web

### D-02-18 — A resource of another Workspace: Not Found or Access Denied

- **Status:** DECIDED
- **Question:** NestJS answers `403 forbidden` for a resource of another Workspace (ADR-011). The
  web shows `403`, `404` and `400` of a resource read alike as "not found" (web-patterns §6,
  US-02-03-web AC-3). The system-page mockup 02 proposes its own Access Denied page for `403`.
  - (a) **Proposed by the mockup:** `403` → an in-shell Access Denied page that names no resource
    and shows nothing of it; `404` and malformed IDs stay "not found". Every later resource page
    (Goals, Contributions…) follows it; web-patterns §6 changes.
  - (b) Keep the built rule: all three stay "not found"; US-00-11-web is dropped.
  - (c) Another option.
- **Decision:** (a). `403 forbidden` of a resource read by ID → an in-shell Access Denied page that
  names no resource and shows nothing of it; `404` and malformed IDs stay "not found". Every later
  resource page by ID follows it; web-patterns §6 changes. US-00-11-web delivers it and switches
  `requireProject` for both by-ID Project pages (Details and Edit); until then US-02-04-web reads
  through `requireProject` unchanged (backlog order note).
- **Answer:** "a" — human, US-02-04-web CLARIFICATION Q5, 2026-11-27
- **Source:** design README → System pages (owner review pending), ADR-011; backlog-sync,
  2026-11-27
- **Affects:** US-00-11-web, US-02-03-web (built), US-02-04-web (Edit reads by ID); every later
  resource page by ID

### D-02-19 — System pages: the shared block, the frames and the sidebar

- **Status:** DECIDED
- **Decision:** The system-pages PROPOSALs of mockup 01 are confirmed as drawn and bind every
  system page (Not Found, Access Denied, Error): one page-level block (status icon, code line,
  `h1.page-title` with `tabIndex={-1}` and no programmatic focus move, one sentence, at most two
  actions) is a `components/ui` component that takes its strings and actions as props (separate
  from `StateBlock`); in the shell it is a `.card` in the page column with no page header above;
  without the shell it sits in the `AuthLayout`-style card under the logo, English, no language
  toggle. On a system page the sidebar item follows the URL (`isActivePath` unchanged): no item is
  active only when the URL is under no sidebar destination. Document titles use " · ".
- **Source:** design README → System pages (owner review pending), mockup 01; human,
  US-00-09-web CLARIFICATION Q1–Q5, 2026-11-27
- **Affects:** US-00-09-web, US-00-10-web, US-00-11-web

### D-02-20 — Edit Project returns to where Edit was started

- **Status:** DECIDED
- **Decision:** Save, Cancel and the back link of the Edit Project page return to the page Edit was
  started from. Edit on a Projects list row → the Projects list in the filter it showed (Active or
  All), and the back link reads "Projects". Edit on Details, an edit URL opened directly, or an
  unknown or tampered origin → the Project's Details. `409 project_archived` and the archived-gate
  redirect always go to Details. Overrides PRJ-BR-022, PRJ-AC-019, UF-03 step 4, epic §4 ("Save or
  Cancel → `/projects/[id]`") and C8 of US-02-04-web for the list origin only; D-02-13 and D-02-14
  are unchanged.
- **Source:** human, US-02-04-web HUMAN_ACCEPTANCE comment 2026-11-27T18:43:24Z and CLARIFICATION
  Q9, 2026-11-27
- **Affects:** US-02-04-web

### D-02-21 — Language of the no-shell frame on the App error

- **Status:** DECIDED
- **Decision:** The App error (a failure of the shell or the root layout) shows its text in the
  locale of the URL when the first path segment is a supported locale, else in `en`; still no
  language toggle. D-02-19's "English" in the frame without the shell applies only to a URL with
  no usable locale (Not Found under a missing or unknown locale).
- **Source:** human, US-00-10-web CLARIFICATION Q1, 2026-11-27; story AC-3, mockup 03 "App error"
- **Affects:** US-00-10-web

### D-02-22 — Notifications only for errors, gone after 10 seconds

- **Status:** DECIDED
- **Decision:** A toast is shown only when an action fails (form-level, server or unexpected
  error); field errors stay under their fields. Every toast disappears by itself 10 seconds after
  it appears; the countdown pauses while the pointer or the keyboard focus is on it, and Close
  dismisses it earlier. A success shows no notification: the result is the confirmation (the page
  opened after Save, the Active state after Restore, a closed dialog with refreshed data). Banners,
  inline alerts and inline save status are not notifications and are unchanged. The `success`
  toast tone is withdrawn. Supersedes the lifetime part of D-01-20 (EPIC-01; that file is not
  edited) and of D-02-14, and the success part of PRJ-BR-022, PRJ-BR-023, PRJ-AC-019, PRJ-AC-031
  as they read before epic revision 9dd7937. The position of D-02-14 stays. D-01-20 kept toasts
  until dismissed for WCAG 2.2.1; the owner chose 10 s with pause on hover and focus instead.
- **Source:** BRD v1.4 FR-049 (Q32/D31); EPIC-02 PRJ-BR-022…024, PRJ-AC-019, PRJ-AC-031,
  PRJ-AC-042; design README Foundations "Messages"; human, HUMAN_EPIC_ACCEPTANCE comment
  2026-11-28T13:12:48Z
- **Affects:** US-00-12-web; the delivered US-00-05-web, US-00-08-web, US-02-04-web, US-02-05-web
  and EPIC-01 resend toasts (changed by US-00-12-web); every later story that shows a toast
- **Hands off to:** EPIC-03, EPIC-04, EPIC-05 (no success toast on Restore Goal, Reopen,
  Contribution save, Progress save; their epics already say so)

### D-02-23 — Unsaved-changes guard on create and edit forms

- **Status:** DECIDED
- **Decision:** A create or edit page form whose values differ from the ones it opened with asks
  before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
  Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
  and drops them), no Save action. Closing or reloading the tab shows the browser's own
  confirmation. Cancel, an unchanged form and a just-saved form leave without a question. The
  guard is one reusable piece outside any feature folder, built by US-02-07-web for Create
  Project and reused by US-02-08-web (Edit Project) and the later create and edit page forms.
  Forms in dialogs are not covered (BRD §14, open before EPIC-04).
- **Source:** BRD v1.4 FR-050 (Q33/D32); EPIC-02 PRJ-BR-025, PRJ-AC-043…045; design README
  EPIC-02 "Unsaved changes"; human, HUMAN_EPIC_ACCEPTANCE comment 2026-11-28T13:12:48Z
- **Affects:** US-02-07-web, US-02-08-web
- **Hands off to:** EPIC-03 (Create and Edit Goal reuse the guard); EPIC-06 (the Weekly Focus
  dialog of FR-030 may reuse it; whether the onboarding Create step of D-01-09 is guarded is
  asked at US-02-07-web CLARIFICATION C4)

### D-02-24 — The Unsaved Changes dialog: copy, actions, closing, silent exits

- **Status:** DECIDED
- **Decision:** The dialog of D-02-23 reads, en: "Unsaved changes" / "You have changes that are
  not saved. If you leave this page, they will be lost." / **Stay on Page** / **Discard Changes**;
  uk: "Незбережені зміни" / "Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде
  втрачено." / **Залишитися на сторінці** / **Відхилити зміни**. Stay on Page is `outline`, comes
  first and gets the initial focus; Discard Changes is the one `default` (primary) action. Escape
  and a click outside count as Stay on Page. After Stay, focus returns to the control that started
  the exit when it is still focusable, otherwise to the page title. The guard is silent (no
  dialog, no browser confirmation) on an exit the application starts itself: the session-ended
  redirect to Session Expired (D-02-05), the signed-out redirect from another tab, and the
  navigation after a successful save.
- **Source:** human, US-02-07-web CLARIFICATION Q1–Q3, 2026-11-28; BRD FR-050; design README
  Foundations "Actions"
- **Affects:** US-02-07-web, US-02-08-web
- **Hands off to:** EPIC-03 (Create and Edit Goal get the same dialog through the guard)

### D-02-25 — An application exit closes an open Unsaved Changes dialog

- **Status:** DECIDED
- **Decision:** When the Unsaved Changes dialog is open (an exit is held) and the application
  itself then leaves the page or resets the form — a save in flight succeeds, is refused with
  `409 project_archived`, or the `409 stale_write` reload makes the form clean again — the dialog
  closes and the held exit is dropped: the application's result wins and Discard never runs the
  held exit from the new page. One change in the shared leave guard, so every guarded create and
  edit form behaves the same.
- **Source:** human, US-02-08-web CLARIFICATION Q4, 2026-11-28; BRD FR-050; D-02-23, D-02-24
- **Affects:** US-02-08-web (implements it in the shared guard), US-02-07-web (Create gets it
  through the guard)
- **Hands off to:** EPIC-03 (Create and Edit Goal through the guard)

### D-02-26 — Browser Back during the `stale_write` re-read leaves Edit without asking

- **Status:** DECIDED
- **Decision:** Accepted gap, no fix in EPIC-02. While an edit form re-reads after
  `409 stale_write`, browser Back leaves Edit without the Unsaved Changes dialog. The edits are
  lost only if the re-read then brings no new version.
- **Source:** human, US-02-08-web HUMAN_ACCEPTANCE, 2026-11-28 (plan F9 and F13, review F13);
  recorded after EPIC_REVIEW (epic-review v2 F12)
- **Affects:** US-02-08-web (origin; unchanged)
- **Hands off to:** EPIC-03 (Edit Goal meets the same window)
