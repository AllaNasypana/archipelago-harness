# EPIC-02 — Projects Management

**Product:** Archipelago  
**Mockups:** [`docs/design/mockups/epic-02-projects/`](../design/mockups/epic-02-projects/) — index with sources and corrections: [design/README.md](../design/README.md#epic-02--projects)  
**Document type:** MVP functional specification  
**Language:** English  
**Status:** Business Rules, User Flows and Desktop Design Approved; implementation contracts proposed where noted  
**Dependencies:** EPIC-01 Authentication & User Onboarding; EPIC-03 Goals; EPIC-04 Contributions; EPIC-05 Progress Tracking; EPIC-06 Weekly Focus; EPIC-08 Weekly Reflection

## 1. Purpose and outcomes

Projects represent the user's major areas of importance and group related Goals. This epic enables authenticated users to create, browse, view, edit, archive and restore Projects in their personal Workspace, without deleting historical information or retroactively modifying weekly plans.

### In scope
- Create a Project with validated Name, Priority and optional Description.
- List Projects in a compact table; filter Active / Archived / All; sort by Priority then Name.
- View Project details and associated Goals.
- Edit active Projects.
- Archive with explicit confirmation; view archived Projects read-only; restore without confirmation.
- Support empty, loading, validation, conflict and server-error UI states.
- Enforce Workspace authorization and archive restrictions on the server.

### Out of scope
- Deleting Projects in the MVP.
- Project Roles, team collaboration or invitations.
- Changing Goal status or progress on Project archive/restore (the archive flag does follow the Project, PRJ-BR-013).
- Automatically removing or changing Weekly Focus entries on Project archive/restore.
- Fabricated or unsupported aggregate Project Progress and Activity metrics.
- Detailed Goal CRUD, Contribution and Progress workflows (covered by their respective epics).

## 2. Approved business rules

| ID | Rule |
|---|---|
| PRJ-BR-001 | A Project belongs to a Workspace and groups Goals. |
| PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. Below 640 px the Goals Count has no column of its own: it is shown under the Project name. |
| PRJ-BR-003 | Default ordering is Priority P1 → P2 → P3, then Name A–Z within each Priority. |
| PRJ-BR-004 | Projects List provides Active, Archived and All filters; Active is the default when no filter is specified (D14). |
| PRJ-BR-005 | Project Details shows Project information and associated Goals, without an additional Activity tab. |
| PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |
| PRJ-BR-007 | Name, Description and Priority of an Active Project can be edited at any time. |
| PRJ-BR-008 | Project Name is required, trimmed, and 2–100 characters long after trimming. |
| PRJ-BR-009 | Project Name is unique within a Workspace, ignoring case and surrounding whitespace; names of Archived Projects remain reserved (D10). Repeated inner spaces are stored as one; names that differ only by case, Unicode composition or apostrophe variant (`'`, `’`, `ʼ`) are duplicates (BRD D29, ADR-015). |
| PRJ-BR-010 | Description is optional, maximum 1,000 characters. |
| PRJ-BR-011 | Priority is required: P1, P2 or P3; no value is preselected during creation. |
| PRJ-BR-012 | Goals Count includes every associated Goal, including archived Goals. |
| PRJ-BR-013 | Archiving a Project also archives every Goal of it that is not archived yet, Active or Completed, in the same operation; each Goal keeps its status and progress (BRD BR-009, D43). |
| PRJ-BR-014 | While the parent Project is archived, creating Goals, adding Contributions and changing Goal Progress are blocked. |
| PRJ-BR-015 | Archived Projects are read-only; restore before editing. |
| PRJ-BR-016 | Archive requires a confirmation dialog explaining consequences for Goals, Contributions and Weekly Focus: the number of Goals archived with the Project and the weeks whose plans will need a review (BRD D45). |
| PRJ-BR-017 | Goals belonging to an archived Project remain in their weekly plans, marked as inactive with a warning; plans are not automatically changed, and those of the current and future weeks are marked Needs Review (BRD BR-019, D44). |
| PRJ-BR-018 | Restoring a Project makes it Active and restores exactly the Goals archived together with it; a Goal archived on its own before stays archived. Saved plans are not modified (BRD D43). |
| PRJ-BR-019 | Changing Project Priority affects current attention recommendations, but does not rewrite saved Weekly Plan versions. |
| PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |
| PRJ-BR-021 | After Create Project, navigate to Project Details. |
| PRJ-BR-022 | After Save Changes, navigate to Project Details; no success notification (BRD FR-049). |
| PRJ-BR-023 | Restore requires no confirmation; the Active state is the confirmation, no success notification (BRD FR-049). |
| PRJ-BR-024 | Notifications are shown only for errors and disappear after 10 seconds (BRD FR-049). |
| PRJ-BR-025 | Leaving Create or Edit Project with unsaved changes asks **Stay on Page** / **Discard Changes**; Cancel leaves without a question (BRD FR-050). |
| PRJ-BR-026 | Projects List shows its first 50 Projects and a **Load More** control that adds the next 50 (ADR-013). Rows are never loaded on scroll and the list is not virtualized. A filter change, a refresh or a shared link starts from the first 50. |

**Priority representation:** P1–P3 are the approved UI labels; integer persistence follows the architecture baseline. ~~Mapping and API representations are to be defined in implementation contracts~~ — resolved (D-02-06, [`docs/stories/epic-02/decisions.md`](../stories/epic-02/decisions.md)): the API carries `"P1"`, `"P2"`, `"P3"`; storage is a small integer 1–3 (P1 = 1, highest).

## 3. Project lifecycle and operation matrix

Project lifecycle: **Active ⇄ Archived**. No Delete transition in the MVP.

| Operation | Active Project | Archived Project |
|---|---|---|
| View Project and Goals | Allowed | Allowed (read-only) |
| Edit Name / Description / Priority | Allowed | Blocked until Restore |
| Create Goal | Allowed | Blocked |
| Add Contribution to a Goal | Subject to Goal/week rules | Blocked |
| Change Goal Progress | Subject to Goal rules | Blocked |
| Edit / delete a Contribution of its Goals | Subject to Goal/week rules | Blocked (EPIC-04 CON-AC-26, BRD C10) |
| Edit Goal metadata; complete, reopen, archive or restore a Goal | Subject to Goal rules | Blocked (BRD BR-011, EPIC-03 §2.4) |
| Archive | Allowed with confirmation | Not applicable |
| Restore | Not applicable | Allowed immediately |
| Delete | Not supported | Not supported |

Archiving a Project sets the archive flag of its Goals, never their status. After restoration, a Goal archived on its own before the Project remains archived. Operations also remain subject to Goal status and weekly finalization rules.

## 4. Approved desktop routes and navigation

| Screen / state | URL | Navigation and behavior |
|---|---|---|
| Projects List (Active / Archived / All; Empty / Loading / Error) | `/projects` | Open a Project or Create Project. |
| Create Project (Default / Validation / Duplicate / Loading / Error) | `/projects/create` | Success → `/projects/[id]`. |
| Project Details (Active) | `/projects/[id]` | View information and Goals; Edit and Archive actions. |
| Edit Project (Default / Validation / Loading / Error) | `/projects/[id]/edit` | Save or Cancel → `/projects/[id]`. |
| Archive Confirmation | `/projects/[id]` | Modal dialog; Cancel preserves Active; Confirm archives. |
| Project Details (Archived / read-only) | `/projects/[id]` | View Goals and Restore action; no Edit/Create Goal. |
| Restore Success | `/projects/[id]` | Restored Active state. |

URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL. `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments. **Every future Archipelago mockup must display URL, screen name and UI state.**

App Router structure (`apps/web/AGENTS.md`):

```text
apps/web/src/app/[locale]/(protected)/projects/
├── page.tsx
├── create/page.tsx
└── [id]/
    ├── page.tsx
    └── edit/page.tsx
```

## 5. User flows

### UF-01 — Create Project
1. Authenticated user opens `/projects` and selects **Create Project**, or arrives from first-time onboarding.
2. Navigate to `/projects/create`; Name and Description are blank; Priority has no default selection.
3. User enters Name, explicitly selects P1/P2/P3, optionally enters Description.
4. Client validates; server independently validates Workspace access, field rules and name uniqueness.
5. On success, Project is Active and user navigates to `/projects/[id]`.
6. On validation or duplicate-name error, preserve entered values and show inline feedback; on server failure, show a recoverable error without claiming success.

### UF-02 — Browse, filter and open Projects
1. Open `/projects`; display the table with Name, Priority, Goals Count and Actions.
2. Apply Active / Archived / All filter.
3. Default order is Priority P1→P3, then Name A–Z.
4. Open a Project at `/projects/[id]`; show its details and all associated Goals with their own statuses.

### UF-03 — Edit an Active Project
1. From `/projects/[id]`, select **Edit** → `/projects/[id]/edit`.
2. Edit Name, Description and/or Priority.
3. Validate the same constraints as creation; submit.
4. On success, return to Details.
5. Changing Priority updates current recommendations but does not rewrite saved plan versions.
6. If the Project has become Archived before save, reject the update and show its current state.

### UF-04 — Archive Project
1. From Active Project Details, select **Archive**.
2. Show a confirmation dialog describing: how many Goals will be archived with the Project, keeping their statuses; no new Goals/Contributions/progress changes while archived; the weeks whose plans contain these Goals and will need a review. A line that does not apply is not shown. If these data cannot be read, Confirm is not available and the user can try again.
3. **Cancel** closes dialog with no mutation.
4. **Archive Project** marks the Project and its Goals that are not archived yet Archived, together; historical records and plan versions are preserved.
5. Details becomes read-only and offers Restore.

### UF-05 — View Archived Project
1. Open Archived filter or direct authorized `/projects/[id]` URL.
2. Display Archived status, Project information and associated Goals (including their independent statuses).
3. Do not offer edit/create operations; server rejects attempted mutations.

### UF-06 — Restore Project
1. From Archived Project Details, select **Restore**.
2. Restore executes immediately, without confirmation.
3. Project becomes Active; no success notification is shown.
4. The Goals archived together with the Project are restored with their statuses and progress; Goals archived before it stay archived. Saved plans and finalized history remain unchanged; a plan that needed a review only because of these Goals no longer does.

## 6. Acceptance criteria

### 6.1 Create and validation
- **PRJ-AC-001:** Only an authenticated, authorized Workspace member may create a Project in that Workspace.
- **PRJ-AC-002:** Name is required, trimmed, and contains 2–100 characters after trimming.
- **PRJ-AC-003:** Names are unique per Workspace after case-insensitive comparison and trimming; uniqueness is enforced against concurrent requests.
- **PRJ-AC-004:** Description is optional and at most 1,000 characters.
- **PRJ-AC-005:** Priority must be explicitly selected from P1/P2/P3; no default value is selected in Create.
- **PRJ-AC-006:** Invalid inputs show inline errors; server validation is authoritative.
- **PRJ-AC-007:** A successful Create yields an Active Project and redirects to Project Details.
- **PRJ-AC-008:** Loading state prevents duplicate submission from repeated clicks; a server failure does not show a false success state.

### 6.2 List and details
- **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions. Below 640 px the Goals Count is shown under the Project name instead of in its own column, and the table fits the screen without horizontal scroll down to 320 px (NFR-006).
- **PRJ-AC-010:** Default ordering is Priority P1→P2→P3 and then Name A–Z.
- **PRJ-AC-011:** Active / Archived / All filters work and Archived Projects remain discoverable.
- **PRJ-AC-012:** Goals Count includes archived Goals.
- **PRJ-AC-013:** Project Details displays Project information and associated Goals, without an Activity tab or fabricated aggregate progress.
- **PRJ-AC-014:** An authorized user can view Archived Project Details read-only.
- **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.
- **PRJ-AC-046:** With more than 50 Projects in the selected filter the list shows the first 50 in the default order and a Load More control; each use adds the next 50 with no duplicate and no gap, and the control disappears after the last Project. With 50 or fewer there is no control (PRJ-BR-026).

### 6.3 Edit
- **PRJ-AC-016:** Name, Description and Priority can be edited while Project is Active.
- **PRJ-AC-017:** Editing applies the same name, description, uniqueness and priority rules as creation.
- **PRJ-AC-018:** Updating a Project does not change its ID or its Goal associations.
- **PRJ-AC-019:** On success, navigate to Details; no success notification is shown.
- **PRJ-AC-020:** An Archived Project cannot be edited, including by direct API request.
- **PRJ-AC-021:** Priority changes update current recommendations without rewriting stored Weekly Plan versions.

### 6.4 Archive
- **PRJ-AC-022:** Archive is available only for Active Projects.
- **PRJ-AC-023:** Archive requires a confirmation dialog explaining impact on Goals, Contributions, Progress and Weekly Focus, with the number of Goals archived with the Project and the weeks whose plans will need a review; it cannot be confirmed while these data are unavailable.
- **PRJ-AC-024:** Canceling confirmation does not change the Project or its Goals.
- **PRJ-AC-025:** Archiving archives every Goal of the Project that is not archived yet, Active or Completed, in one atomic operation, and preserves Goal statuses and progress.
- **PRJ-AC-026:** While archived, the Project cannot accept new Goals, new Contributions or Goal Progress updates.
- **PRJ-AC-027:** Goals already in Weekly Focus remain in place and display Archived status/warning; plans of the current and future weeks follow the Needs Review rule of BRD BR-019.
- **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.
- **PRJ-AC-029:** Archived Project Details is read-only and offers Restore.

### 6.5 Restore
- **PRJ-AC-030:** Restore is available for Archived Projects and requires no confirmation dialog.
- **PRJ-AC-031:** Restore changes the Project to Active; no success notification is shown.
- **PRJ-AC-032:** Restore restores exactly the Goals archived together with the Project, leaves Goals archived before it archived, and does not change Goal status, progress or saved plans.
- **PRJ-AC-033:** After Restore, editing and Goal operations are available only insofar as their own business rules permit.
- **PRJ-AC-034:** Restore does not rewrite finalized historical records.

### 6.5a Notifications and unsaved changes (BRD FR-049, FR-050)
- **PRJ-AC-042:** A notification is shown only for an error; it disappears after 10 seconds, pauses while hovered or focused and can be closed earlier.
- **PRJ-AC-043:** Leaving Create or Edit Project with changed values by an in-app navigation (link, navigation, browser Back, language toggle, Log out) shows the Unsaved Changes dialog: Stay on Page keeps the edits, Discard Changes leaves.
- **PRJ-AC-044:** Closing or reloading the tab with changed values shows the browser's confirmation.
- **PRJ-AC-045:** Cancel, an unchanged form and a saved form leave without a question.

### 6.6 Security and consistency
- **PRJ-AC-035:** All Project operations require a valid authenticated session.
- **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.
- **PRJ-AC-037:** The backend enforces Archived restrictions regardless of UI state.
- **PRJ-AC-038:** Concurrent create/update operations cannot bypass per-Workspace name uniqueness.
- **PRJ-AC-039:** Delete Project is unavailable in MVP UI and public API.
- **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.
- **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

## 7. Cross-epic compatibility contracts

### EPIC-03 — Goals Management
- Goals belong to a Project; Goal creation requires an Active parent Project.
- Project archive/restore cascades to the Goal archived flag (PRJ-BR-013, PRJ-BR-018) and must **not** change Goal status or progress. Both run in one transaction across the two modules, and each Goal change is recorded in the Goal lifecycle history (EPIC-03 §7).
- Effective permissions on a Goal depend on both its own state and its parent Project state.
- Details and Goals Count include archived Goals, preserving their individual statuses.

### EPIC-04 — Contributions and EPIC-05 — Progress Tracking
- An Archived Project blocks new Contributions and changes to Goal Progress, enforced on the NestJS side.
- Historical Contributions and Progress Events are retained.
- Additional Goal/week-specific edit restrictions remain governed by their respective epics; this epic does not override finalized-week immutability.

### EPIC-06 — Weekly Focus Planning
- Archiving a Project does not remove its Goals from an existing Weekly Focus or silently alter the current/saved plan.
- Such entries display Archived state and a warning; the plan needs a review under BRD BR-019.
- Priority changes may influence current attention recommendations, but Original Plan and other saved versions are not overwritten.
- Restoring a Project does not automatically rebuild Weekly Focus.

### EPIC-08 — Weekly Reflection & Finalization
- Archive/Restore and Priority edits do not change finalized Weekly Reflections or historical Contribution/Progress records.
- Historical views must remain faithful to the values and plan versions relevant to their period. The storage/snapshot approach is an implementation decision.

## 8. Architecture and API boundaries

### Approved architecture constraints
- **Next.js App Router BFF:** handles same-origin browser requests, page routing and server-side API access; does not become the source of business rules.
- **NestJS modular monolith:** sole authority for Project validation, authorization, state transitions and cross-module business invariants.
- **PostgreSQL + Prisma:** persistence for Projects and Workspace relationships; maintain concurrency-safe uniqueness.
- **Authentication:** browser holds only an opaque secure HttpOnly BFF session cookie; BFF keeps access/refresh credentials server-side, consistent with EPIC-01.
- **Inter-module boundaries:** use DTOs, IDs and application contracts; avoid direct cyclic module dependencies or shared mutable domain objects.

### API capabilities (as proposed; the delivered contract is the generated OpenAPI)
| Capability | Suggested method/path | Notes |
|---|---|---|
| List/filter Projects | `GET /api/v1/projects` | Filter `status` (D-02-15); envelope and ordering: ADR-013, ADR-018 |
| Create Project | `POST /api/v1/projects` | Workspace-scoped; validated fields |
| Get Project Details | `GET /api/v1/projects/:id` | Includes or separately fetches associated Goals |
| Update Project | `PATCH /api/v1/projects/:id` | Active only |
| Archive Project | `POST /api/v1/projects/:id/archive` | Active → Archived |
| Restore Project | `POST /api/v1/projects/:id/restore` | Archived → Active |

These paths were proposals; the delivered contract is the generated OpenAPI. The public Next.js routes in Section 4 are approved. NestJS authorization must not trust client-provided Workspace IDs without server-side verification.

### Proposed persistence/validation considerations
- The stored name and its comparison key follow ADR-015: NFC, inner whitespace collapsed, trimmed; key = lower case with apostrophe variants unified, in a `name_key` column with a unique index `(workspace_id, name_key)`; a duplicate is `409 project_name_taken`.
- Scope the uniqueness key by Workspace; archived names remain reserved (PRJ-BR-009, D10), so the constraint covers Active and Archived Projects alike.
- This is the first epic with Workspace-owned data. The project-wide conventions it needs are: Workspace resolution and `403` for another Workspace's Project (ADR-011), the stale-write `version` and `409 stale_write` (ADR-012), the list envelope (ADR-013) and the name comparison key (ADR-015) — all Accepted. Goals, Contributions and Weekly Focus reuse them.
- Apply optimistic or transactional safeguards to prevent stale edit/archive races.
- Coordinate archive restrictions through application contracts so Contributions/Progress cannot mutate Goals under an archived Project.
- Invalidate relevant client queries after Create, Edit, Archive and Restore.

## 9. Security and reliability

- Enforce authentication, Workspace authorization and server-side validation on every mutation.
- Prevent insecure direct object reference (IDOR) access to Projects and Goals across Workspaces.
- Use parameterized ORM operations and concurrency-safe uniqueness enforcement.
- Do not rely on disabled frontend controls for archive enforcement.
- Ensure state transitions are atomic; do not partially modify Project/Goal state during Archive/Restore.
- Protect BFF mutation requests against CSRF according to the chosen session-cookie architecture.
- Provide safe, non-sensitive API errors and log operational failures without exposing session tokens or secrets.
- Ensure saved Weekly Plan versions and finalized historical records are immutable under Project operations.

## 10. Desktop design inventory — approved with corrections

| # | Mockup | Route | Required states / annotations |
|---|---|---|---|
| 01 | Projects List | `/projects` | Active / Archived / All, sorting, Empty, Loading, Error |
| 02 | Create Project | `/projects/create` | Default, required Priority unselected, Validation, Duplicate Name, Loading, Error |
| 03 | Project Details | `/projects/[id]` | Active, Project information and Goals list, Edit, Archive |
| 04 | Edit Project | `/projects/[id]/edit` | Default, Validation, Duplicate Name, Loading, Error (no success notification, BRD FR-049) |
| 05 | Archive Confirmation | `/projects/[id]` | Modal warning, Cancel, Confirm, pending/error feedback |
| 06 | Archived Project Details | `/projects/[id]` | Archived badge, read-only, individual Goal statuses, Restore |
| 07 | Restore Success | `/projects/[id]` | Active state, preserved Goal statuses (no success toast, BRD FR-049) |

**Approved design corrections:** No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses; Restore requires no confirmation; include Empty/Error/Loading states. All mockups use the light Grafana-inspired Archipelago system (white/gray surfaces, orange accents, shared authenticated header and sidebar). URL, screen name and state are mandatory annotations for subsequent mockups.

## 11. QA scenario matrix

| Scenario | Expected result |
|---|---|
| Create `Health`, then ` health ` in same Workspace | Second rejected as duplicate |
| Archive `Health`, then create `Health` | Rejected: archived names stay reserved |
| Name is whitespace only | Required/min-length validation error |
| Name shorter than 2 or longer than 100 after trim | Validation error |
| Description exceeds 1,000 characters | Validation error |
| Create without Priority | Validation error |
| Multiple Projects have P1 | Sort by Name A–Z |
| Archived Project has archived Goals | Goals Count includes them |
| Archive Project containing Goals in a current or future plan | The dialog names the weeks; keep entries, mark Archived, plan needs a review |
| Archive Project containing Goals that are not archived | The dialog states their number; they are archived with it, statuses unchanged |
| Attempt API update on Archived Project | Rejected by server |
| Restore Project with individually archived Goals | Project Active; those Goals remain archived, the Goals archived with it are restored |
| Change Project Priority P3→P1 | Current recommendations update; saved plan versions unchanged |
| Archive after weekly finalization | Finalized historical records unchanged |
| Concurrent create of same normalized Name | At most one succeeds in Workspace |
| Access another Workspace's Project ID | Denied |
| Cancel Archive dialog | Project remains Active |
| Restore Archived Project | Immediate restoration, no success notification |
| Leave Create or Edit Project with changed values | Stay on Page / Discard Changes dialog; Cancel leaves without it |
| A failed action | Error notification that disappears after 10 seconds |

## 12. Definition of Done

- All approved Project lifecycle rules and page routes are implemented.
- Server-side authorization, validation, uniqueness and archived-state restrictions pass automated tests.
- All User Flows and Acceptance Criteria above pass QA.
- UI includes approved design states and responsive/accessibility behavior consistent with Archipelago design standards.
- Cross-epic tests verify no mutation of saved Weekly Plans, finalized Reflections or historical Contributions/Progress Events.
- OpenAPI contracts and generated clients are updated.
- English is the default UI language; both English (en) and Ukrainian (uk) must be supported in the first MVP release. Implement localization-ready UI from the start; every string has its `en` and `uk` key from the start (`AGENTS.md` §1), and the Ukrainian text is reviewed in EPIC-11 (REL-10…13) before launch.
- No Project Delete action or endpoint is exposed.

## 13. Open implementation decisions (not approved business rules)

1. ~~Archived Project names reserved?~~ — resolved: yes (PRJ-BR-009, D10).
2. ~~Exact Unicode case-folding/normalization semantics and database constraint implementation~~ — resolved: ADR-015 (BRD D29).
3. ~~Exact NestJS REST endpoints, request/response DTOs, pagination and filter parameter names~~ — resolved: the Project response shape is D-02-10, the list filter parameter `status` is D-02-15, pagination is ADR-013; the endpoints are the generated OpenAPI contract.
4. ~~Error codes, optimistic concurrency handling and idempotency policy for mutations~~ — resolved: ADR-008, ADR-012, ADR-016. A repeated Archive or Restore of a Project already in that state succeeds without change (BRD D30).
5. ~~Historical Priority snapshots/plan-version representation and cross-module contract details~~ — resolved (EPIC-06 D-06-03): a plan version stores Goal IDs and allocations and no priority, so a priority change moves Expected Attention only.
6. ~~Default filter on `/projects`~~ — resolved: Active (PRJ-BR-004, D14).
7. ~~Specific handling of archive operations racing with in-flight Contribution/Progress requests~~ — resolved in the epics that own the data (D-02-02): a mutation locks its parent Project row for sharing, so it either commits before the archive or is refused `409 project_archived`. Goals: D-03-14; Progress: D-05-01 item 3 (US-05-03-api); Contributions: US-04-03-api (EPIC-04 backlog, carried decision D-02-02 — it has no decision ID of its own).

---

**Approval boundary:** Product behavior, desktop routes and visual direction in this document reflect approved decisions. The API and persistence details of Section 8 and the questions of Section 13 were settled during delivery (the ADRs and `docs/stories/epic-02/decisions.md`); the contract is the generated OpenAPI.

## Carried over from EPIC-01

The EPIC-02 backlog also slices the work EPIC-01 handed to this epic ([`docs/stories/epic-01/decisions.md`](../stories/epic-01/decisions.md)):

| Decision | Work |
|---|---|
| D-01-09 | The Create Project form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it: the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation. |
| D-01-35 | `proxy.ts` and the BFF route handlers get an auth entry point that pulls no client code (removes the two `BroadcastChannel` build warnings). |
| D-01-37 | Protected pages move from `instant = false` to reading the session inside `<Suspense>`, keeping the server-side redirect on an ended session; `web-patterns.md` §6 is updated in that story. |

## Shared MVP mobile release gate (BRD NFR-006, D9)

Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.


## Shared MVP localization release gate (approved 2026-11-09)

The **first MVP release** must support both **English (`en`) and Ukrainian (`uk`)** user-interface localization. English is the default language. Every UI string has its `en` and `uk` key from the start (`AGENTS.md` §1); the review of the Ukrainian text is EPIC-11 (REL-10…13), and the initial MVP cannot launch until both languages cover navigation, forms, validation, status and error messages, analytics, Weekly Focus, and Weekly Reflection. UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically. This is a cross-epic release criterion, not a requirement to finish Ukrainian translation within each feature epic's initial development sprint.

## Revision log (2026-11-09, aligned with `archipelago-business-requirements.md` (BRD v0.4))

| Change | Decision / conflict |
|---|---|
| Archived Project names stay reserved; open decision 1 closed | D10 (Q11) |
| Active is the default filter; open decision 6 closed | D14 (Q15) |
| 2026-11-25: §13.4 closed — repeated transitions succeed, no automatic retry | BRD D30, ADR-016 |
| 2026-11-25: name storage and comparison settled (inner spaces, case, NFC, apostrophes); §13.2 closed | BRD D29, ADR-015 |
| 2026-11-25: route structure aligned with `[locale]/(protected)` and UUID IDs; §8 stale "archived names" note closed; operation matrix completed from BR-011 and C10; EPIC-01 carry-overs and mobile gate listed; project-wide conventions referenced. No business rule changed | D-01-09/10/35/37, ADR-005, BR-011, C10, NFR-006 |
| 2026-11-28: §10 row 04 — "Save success" removed from the Edit Project states | BRD FR-049, D-02-22 |
| 2026-11-28: mobile gate and PRJ-AC-009 width 360 → 320 px | BRD D33 (NFR-006) |
| 2026-12-05: Projects List loads 50 rows, then Load More (PRJ-BR-026, PRJ-AC-046); delivered in EPIC-03 by US-03-17-web | Owner decision D-03-39; ADR-013, ADR-019 |
| 2026-12-17: archiving a Project archives its Goals and Restore brings them back (§1, PRJ-BR-013, 016…018, §3, UF-04, UF-06, PRJ-AC-023…027, 032, §7, §11); the dialog names the Goals and the weeks whose plans will need a review | BRD D43–D45 |
| 2026-12-21: stale open markers replaced by pointers to the decisions that closed them (§2 priority representation, §13.3, §13.5, §13.7). No business rule changed | D-02-06, D-02-10, D-02-15, ADR-013, D-06-03, D-02-02, D-03-14, D-05-01 |
| 2026-12-22: §8, §12, approval boundary — "proposed / to be defined" markers closed; the contract is the generated OpenAPI | documentation review |
