# Module map

Which backend modules, cross-module workflows and web features exist or are planned, what each
owns, and the decision behind it. The rules every module follows are in
[`apps/api/AGENTS.md`](../../apps/api/AGENTS.md) and [`apps/web/AGENTS.md`](../../apps/web/AGENTS.md);
this file only says **which** modules there are. It is updated at the `HUMAN_ACCEPTANCE` of the
story that adds or changes one.

Status: **delivered** — has code on `dev`; **planned** — named by an accepted ADR or an approved
epic, created by the first story that needs it; **candidate** — a placeholder name without a
decision yet.

## Backend modules (`apps/api/src/modules/`)

| Module          | Owns                                                                                              | Status    | Introduced by | Decision                       |
| --------------- | ------------------------------------------------------------------------------------------------- | --------- | ------------- | ------------------------------ |
| `identity`      | Accounts, credentials, sessions, email verification, password reset, external (Google) identities | delivered | EPIC-01       | ADR-002, ADR-009, ADR-010      |
| `workspaces`    | Workspace, Membership; resolves the caller's Workspace for every other module                     | delivered | EPIC-01       | D-01-27, ADR-011               |
| `projects`      | Projects and their lifecycle                                                                      | delivered | EPIC-02       | ADR-011, ADR-012, ADR-015      |
| `goals`         | Goals, their lifecycle history, progress value and Progress Events                                | delivered | EPIC-03, 05   | ADR-012, ADR-015               |
| `weeks`         | Per-week timezone, week identity and boundaries, "today", finalized state                         | planned   | EPIC-04       | ADR-014, ADR-017               |
| `contributions` | Contributions                                                                                     | planned   | EPIC-04       | ADR-013, ADR-016               |
| `focus`         | Weekly Plans and their versions                                                                   | planned   | EPIC-06       | ADR-012                        |
| `analytics`     | The attention calculation (Actual, Focus, Unplanned) and the Dashboard read models                | candidate | EPIC-06, 07   | Named in the EPIC-06 api story |
| `reflections`   | Reflection drafts and finalized Reflections                                                       | planned   | EPIC-08       | ADR-012                        |

Dependencies point one way (root `AGENTS.md` §3.7). Decided:

- Every module that stores Workspace data depends on the `workspaces` contract (ADR-011):
  `CallerWorkspace` resolves the caller's Workspace, `assertWorkspaceResource` answers for a
  resource read by ID.
- `projects` publishes `ProjectReferences` (`contracts/`): `lockForNewChild` resolves and locks the parent Project of a new Goal (D-02-02, D-03-14); `lockOfChild` locks `FOR SHARE` the Project of an existing Goal for a mutation that an archived Project refuses (BR-011). A missing Project is an invariant breach (`500`), and a foreign one is `403` (D-03-14, US-03-06-api). `summaryOf` reads a Goal's Project id, name and archived state without a lock, checked against the caller's Workspace (D-03-17, US-03-02-api). `summariesOf` reads a page's Projects' id, name and archived state in one query, filtered by the caller's Workspace; a missing ID is an invariant breach (`500`), never `403` (D-03-22, US-03-04-api).
- `contributions`, `goals` (progress), `focus`, `analytics` and `reflections` depend on `weeks`;
  `weeks` depends on no domain module (ADR-014).
- A reference to another module's resource (a `projectId` in a Goal, a `goalId` in a
  Contribution) is resolved through the owning module's contract (ADR-011): `goals` → `projects`,
  `contributions` → `goals`, `focus` → `goals`.

Expected, settled in the specification of the story that creates the module: `analytics` reads
through the contracts of `contributions`, `focus`, `goals` and `weeks`; `reflections` reuses the
`analytics` calculation (EPIC-06 §8, EPIC-08 §5.1).

A dependency in the opposite direction of one listed here is a cycle and is not allowed; a new
module or a change of what a module owns needs an ADR (root §3.12).

## Workflows (`apps/api/src/workflows/`)

Use cases that must be atomic across modules: one Unit of Work, one transaction (root §3.9).

| Workflow            | Coordinates                                                                                      | Status    | Introduced by | Decision         |
| ------------------- | ------------------------------------------------------------------------------------------------ | --------- | ------------- | ---------------- |
| `registration`      | User + personal Workspace + OWNER Membership + outbox event; the same for a new Google account   | delivered | EPIC-01       | BR-001, D-01-27  |
| `week-finalization` | The finalized Reflection (`reflections`) and the finalized state of the week (`weeks`)           | planned   | EPIC-08       | ADR-014, ADR-016 |
| `account-deletion`  | Proof through `identity`, then every module's "delete this Workspace" contract, then the account | planned   | EPIC-09       | EPIC-09 §5       |

## Web features (`apps/web/src/features/`)

A feature mirrors a product area, not a backend module one to one.

| Feature         | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Status    | Introduced by |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------- |
| `i18n`          | Locale routing, messages, the language toggle and the narrow-header language menu                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | delivered | EPIC-01       |
| `app-shell`     | Header, sidebar, profile menu                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | delivered | EPIC-01       |
| `auth`          | Registration, sign-in, Google, verification, reset, session expiry                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | delivered | EPIC-01       |
| `projects`      | Projects pages and forms                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | delivered | EPIC-02       |
| `goals`         | Goals List page (read on the server, ADR-019, URL filters `view`/`status`/`projectId`/`priority`, Archived and filtered empty states, Edit row action on editable Goals), Goal Details page (read on the server; Edit; Archive with a confirmation dialog and Restore Goal via BFF `POST /api/goals/[id]/archive` and `/restore`, re-read by `router.refresh()`; Restore disabled while the Project is archived), Create Goal page (from the list or from a Project via `?projectId=`) and its reusable form (`onCreated`, D-01-09), Edit Goal page (`/goals/[id]/edit`, BFF `PATCH /api/goals/[id]`, returns to its origin per D-03-26, archived Goal or Project → Details, `stale_write` banner); later Goals pages, Update Progress, Progress History | delivered | EPIC-03, 05   |
| `contributions` | Contributions list and dialogs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | planned   | EPIC-04       |
| `focus`         | Weekly Focus planning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | planned   | EPIC-06       |
| `analytics`     | Alignment Dashboard                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | planned   | EPIC-07       |
| `reflections`   | Weekly Reflection and finalization                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | planned   | EPIC-08       |
| `workspaces`    | Account and Settings pages                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | candidate | EPIC-09       |

Shared by every create and edit page form, not a feature: the unsaved-changes leave guard
(`providers/leave-guard-provider`, `hooks/use-unsaved-changes-guard`, `hooks/use-leave-guard`,
`components/ui/guarded-link`; BRD FR-050, D-02-23). EPIC-03 and EPIC-06 forms reuse it.

Route groups under `app/[locale]/`: `(public)`, `(auth)`, `(onboarding)`, `(protected)`. BFF
route handlers live under `app/api/` and are not localized.

## Not planned

No module exists for AI insights, real-time features or administration; each needs an approved
ADR first (root `AGENTS.md` §3.1, §3.13, §9).
