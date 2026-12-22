# ADR-011 — Workspace scoping and authorization of Workspace data

- **Status:** Accepted (2026-11-25, project owner). Amended 2026-12-15 (owner, D-05-20): the Workspace revision trigger, see Amendment
- **Deciders:** project owner
- **Related:** AGENTS.md §3.2, §3.6, §7; `apps/api/AGENTS.md` (Backend rules);
  `apps/api/docs/api-patterns.md` §4, §8; BRD NFR-002; EPIC-02 PRJ-AC-036, §8; D-01-27;
  ADR-005, ADR-008. First needed by the first api story of EPIC-02

## Context

EPIC-02 is the first epic that stores data owned by a Workspace. Every later module (Goals,
Contributions, Progress, Weekly Focus, Reflection) must answer the same three questions: which
Workspace does this request act in, how is a row tied to its Workspace, and what does a caller
get for a resource of another Workspace. NFR-002 requires server-side authorization of every read
and write, and "guessing IDs grants nothing". Today a user has exactly one personal Workspace
with an `OWNER` Membership (`memberships.user_id` is unique, D-01-27); shared workspaces are
post-MVP. If each module answers on its own, isolation is only as strong as the weakest module.

## Options

**How the Workspace is resolved**

|       | Option                                                     | For                                              | Against                                              |
| ----- | ---------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| **A** | From the principal, through the `workspaces` contract      | The client cannot choose it; one place to change | One lookup per request                               |
| **B** | Workspace ID in the URL or body, checked against membership | Ready for several workspaces per user            | A parameter every endpoint must check; easy to forget |
| **C** | Workspace ID inside the access token                       | No lookup                                        | Token must be reissued when memberships change       |

**What a caller gets for another Workspace's resource**

|       | Option            | For                                                         | Against                                                        |
| ----- | ----------------- | ----------------------------------------------------------- | -------------------------------------------------------------- |
| **X** | `403 forbidden`   | Says what happened; distinguishes "not yours" from "gone"   | Confirms that the ID exists; needs a load, then a check        |
| **Y** | `404 … not_found` | Reveals nothing; one filtered query                         | The client cannot tell a wrong link from a foreign resource    |

## Decision

**Option A and option X.**

- **Resolution.** The `workspaces` module publishes one application contract that returns the
  caller's Workspace for a `userId` inside the caller's transaction. A use case takes
  `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
  contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
  body.
- **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
  with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
  Event, a plan version, a Reflection), not only the root of an aggregate. A child's
  `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
  composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
  Workspace start with `workspace_id`.
- **Lists and searches** always filter by `workspace_id`. They never return a row of another
  Workspace and never answer `403`.
- **A single resource by ID** is loaded by ID, then checked:
  1. no row → `404 <resource>_not_found`;
  2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
  3. otherwise the use case continues.
  The check is one shared application helper used by every module's use cases, so the order and
  the codes cannot differ between modules. A write uses the same load-then-check inside its
  transaction before it changes anything.
- **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
  Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
  and follow the same `404` / `403` rule.
- **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource
  type and ID (ADR-007); it is a signal of a bug or of probing.
- **Tests.** Every module has an integration or e2e test that reads and mutates each of its
  resources as a user of another Workspace and expects `403`, and lists them and expects an empty
  result.

## Consequences

- A `403` confirms that an ID exists. IDs are UUIDv7 (ADR-005), not enumerable, so the exposure is
  small; it is accepted with this decision. If the owner later prefers `404`, only the shared
  helper changes.
- EPIC-02's first api story adds the `workspaces` contract method and the helper; later modules
  reuse both. api-patterns §4 drops "workspace scoping" and gains a section at that story's
  acceptance.
- Several workspaces per user (post-MVP) change only the resolution step: the contract then needs
  to know which Workspace the request is for. Tables, queries and the check stay as they are.
- Account deletion (FR-046, EPIC-09) can delete by `workspace_id` in every module.
- Roles inside a Workspace (post-MVP) add a permission check next to the ownership check, in the
  same helper.

## Amendment (2026-12-15, owner, D-05-20)

The Decision stands; one write across module tables is allowed, and only this one.

- **The Workspace revision.** `app.workspaces.revision` is raised by the PostgreSQL function
  `workspaces_bump_revision()`, run by a deferred constraint trigger on every table of schema
  `app` that has `workspace_id`, in the writer's own transaction (US-05-13-api). The trigger
  writes the `workspaces` module's table from other modules' tables. This amendment allows
  exactly that write; no application code of another module writes `app.workspaces`.
- **Every new table with `workspace_id` carries the trigger.** An integration test reads the
  catalog and fails when such a table has none.
- **One Workspace per transaction.** The triggers are deferred, so the Workspace row is locked
  at `COMMIT`, after every lock of ADR-014's order; a transaction that writes rows of two
  Workspaces is not supported.
- **Reading it.** The revision is read through the `workspaces` module contract
  (`GET /api/v1/workspace/revision`, Workspace from the principal). It is a `bigint` sent as an
  opaque decimal string and compared only for equality; it is not an ADR-012 `version` and no
  caller does arithmetic on it or orders by it.
- **EPIC-09.** Account deletion keeps to one Workspace per transaction and runs
  `SET CONSTRAINTS ALL IMMEDIATE` before any `ALTER` that follows a write (D-05-10, D-05-20).
