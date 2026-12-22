# ADR-016 — Idempotency of repeated mutations

- **Status:** Accepted (2026-11-25, project owner) — the three choices under Decision were made
  by the owner; the details marked _(detail)_ were added while writing and can be vetoed
- **Deciders:** project owner
- **Related:** AGENTS.md §3.10, §5; `apps/api/docs/api-patterns.md` §1, §4;
  `apps/web/docs/web-patterns.md` §7; BRD NFR-003, BR-029, D30; EPIC-02 PRJ-AC-008, §13.4;
  EPIC-03 GOAL-AC-41; EPIC-04; EPIC-08 D23, D24, §7.2, §7.3, WR-AC-30; D-01-25 (BFF timeout);
  ADR-008, ADR-011, ADR-012, ADR-014, ADR-015. First needed by the first state transition of
  EPIC-02 (Archive Project) and by Create Contribution in EPIC-04

## Context

A request can succeed on the server while the caller sees a failure: the BFF gives up after 5
seconds, a connection drops, a tab is closed. The user then repeats the action. Nothing repeats a
mutation automatically today — the BFF and the TanStack mutations do not retry — so every repeat
is a person pressing the button again, in the same tab or in another one.

Most mutations are already safe to repeat: an edit carries `version` (ADR-012), a Project or Goal
create is stopped by the unique name (ADR-015). Two cases are not covered:

- a **create without a natural key**: two identical Contributions are legitimate, so a repeated
  create silently adds a second one;
- a **state transition repeated after it happened** (Archive twice, Finalize twice): EPIC-08 D23
  requires finalization to be idempotent, and ADR-012 answered `409` for the others.

## Options

|       | Option                                                        | For                                              | Against                                                                             |
| ----- | ------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------- |
| **A** | State-based idempotency, plus a request key only where needed | No new table; each rule is visible in the schema | Each mutation must be designed for it                                               |
| **B** | An `Idempotency-Key` header on every mutation, stored replies | Uniform                                          | A table, retention, cleanup, body comparison, header forwarding — too much at 100 users |
| **C** | The UI submit guard only                                      | Nothing to build                                 | A repeat after a timeout duplicates a Contribution                                  |

## Decision

**Option A.** There is no generic idempotency store. Every mutation is safe to repeat by one of
the rules below, and its specification names which.

### 1. Edits — `version`

A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
`409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

### 2. Creates with a natural key — the unique index

A repeated Project or Goal create is `409 …_name_taken` (ADR-015); the client re-reads the list.

### 3. Creates without a natural key — `requestId`

- A create whose duplicates are legitimate takes a client-generated `requestId` (UUID, required)
  in the request body. In the MVP this is **Create Contribution**; any later create of this kind
  follows the same rule.
- The row stores it (`request_id uuid NOT NULL`) under a unique index
  `(workspace_id, request_id)`. The use case writes; on a unique violation of that index it
  loads the existing row and returns it. _Noted (D-04-24, US-04-16-api):_ as delivered, the use
  case first looks the row up and answers `200` before any refusal; otherwise it inserts with
  `ON CONFLICT … DO NOTHING RETURNING` and re-reads when no row comes back (api-patterns §1).
- The first request answers `201`; a repeat answers `200` with the same resource. Both are
  success for the client. _(detail)_
- The first request wins: a repeat with the same `requestId` and a different payload returns the
  stored resource unchanged. _(detail)_
- `requestId` is not a secret and not an ID of the resource; it is never returned and never used
  in a URL. It is scoped to the Workspace, so a key of another Workspace can never match.
- The browser generates it when the form or dialog opens and keeps it for every retry of that
  submission; a new one is generated after a success or when the dialog is opened again. It
  travels through the BFF as ordinary body data.
- If the row was deleted meanwhile, a late repeat creates a new one. Accepted: a hard delete
  keeps no trace, and the window is a repeat arriving after the user deleted the entry. _(detail)_

### 4. State transitions — the target state

- A transition whose target state is already reached is a **success**: `200` with the current
  resource, no change, no `version` increment, no outbox event or other side effect. This holds
  for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
- A transition that is not allowed from the current state (Complete an archived Goal, a mutation
  in a finalized week) stays a `409` with the resource's own code.
- The adapter still writes conditionally (`WHERE … AND archived_at IS NULL`); zero rows leads to a
  re-read that decides between the two cases above.
- Finalize repeated on a finalized week returns the finalized status even when the confirmation
  it carries is out of date; on a week that is still open, a stale confirmation is refused as
  EPIC-08 describes (D32).

### 5. Deletes

A repeated delete finds nothing and answers `404 <resource>_not_found`. The web treats a `404`
on a delete as "already deleted": it closes the dialog and refreshes the list. _(detail)_

### 6. Web: no automatic retry

- Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
  affected.
- After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
  open with the entered values and shows the error; the queries of the affected resource are
  invalidated so the user sees the authoritative state; the user repeats the action. The repeat
  is safe by rules 1–5.
  _Noted (owner, 2026-12-22; US-02-04-web):_ as delivered, an edit form keeps its input and does
  not re-read its resource after a timeout or `5xx`; list queries are still invalidated when the
  mutation settles (web-patterns §7).
- The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
  convenience, not the protection.

## Consequences

- ADR-012's paragraph on state transitions is narrowed: "already in the target state" is a
  success, not a `409` (amended there).
- Create Contribution's api story adds `requestId` and the index; its web story generates the
  key. api-patterns §4 drops "idempotency" and gains a section, and web-patterns §7 gains the
  ambiguous-failure rule, at the acceptance of the first stories that implement them.
- After an edit that did apply but looked failed, the user sees a stale-write conflict on the
  repeat. The re-read of rule 6 usually prevents it: the form reloads with the saved value.
- A Progress update needs no key: it carries the Goal's `version`, and an unchanged value cannot
  be saved (BR-016).
- An integration that retries on its own (a mobile client, a public API) would need more than
  this — a stored-reply mechanism — and a new ADR.
