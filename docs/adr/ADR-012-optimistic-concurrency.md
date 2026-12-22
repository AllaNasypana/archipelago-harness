# ADR-012 — Optimistic concurrency for edited resources

- **Status:** Accepted (2026-11-25, project owner). Amended 2026-11-25 (ADR-016 §4), 2026-12-07 (owner: a Contribution carries `version`), 2026-12-15 (D-06-16: the order-only plan save)
- **Deciders:** project owner
- **Related:** AGENTS.md §3.11; `apps/api/docs/api-patterns.md` §1, §4; BRD NFR-003; EPIC-02 §8,
  §13.4; EPIC-05 §3.3, PRG-AC-36/37; EPIC-06 §4.3; EPIC-08 D31, WR-AC-43; ADR-008. First needed
  by the Edit Project api story of EPIC-02

## Context

NFR-003 requires that a stale write is rejected, never silently applied. Four epics describe it
in their own words: a Project edited after it changed (EPIC-02), a Goal's progress saved from a
stale dialog (EPIC-05, "version, ETag, or equivalent"), a Weekly Plan saved against an old
version (EPIC-06, `expectedCurrentVersion`), a Reflection draft autosaved with an old `revision`
(EPIC-08). Without one convention each module would pick its own field, status and error code,
and the BFF and the web hooks would handle four variants.

## Options

|       | Option                                    | For                                                                       | Against                                                         |
| ----- | ----------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **A** | Integer `version` in response and request | Visible in OpenAPI, typed in the generated client, passes the BFF as data | Not the HTTP-native mechanism                                   |
| **B** | `ETag` / `If-Match` headers, `412`        | Standard HTTP                                                             | Headers must be forwarded by hand through the BFF; weakly typed |
| **C** | Compare `updatedAt`                       | No extra column                                                           | Timestamp precision and clock issues; not a counter             |

## Decision

**Option A.**

- **Column.** A resource the user edits and that an epic protects against stale writes has
  `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
  on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
  week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
  progress.
- **Read.** Every response DTO of such a resource includes `version`.
- **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
  plan, autosave a draft) carries the `version` the client read (required integer ≥ 1; _noted 2026-12-21:_ `0` on the
  first create of a resource keyed by a natural key, the Weekly Plan — One name below,
  api-patterns §1). The
  adapter writes with a conditional statement in the use case's transaction —
  `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
  write is stale (api-patterns §1, conditional write). A Weekly Plan save that only reorders its
  Goals, or changes nothing, compares `version` under a `FOR UPDATE` lock of the plan row but does
  not increment it; only a change of Goals or Planned Attention stores a new version (D-06-16;
  noted 2026-12-15, project owner).
- **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
  and no copy of the current state. The client reads the resource again and shows the conflict.
  Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
  layer satisfies it by that re-read; the save stays blocked until it completes.
- **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
  EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
  when none exists), EPIC-08 `revision` is the draft's `version`.
- **State transitions without a payload** (archive, restore, complete, reopen) do not take
  `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
  success with the current resource and no change; one that is not allowed from the current state
  is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
  2026-11-25).
- **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index
  decides, and the loser gets the resource's `409 …_name_taken` code.
- **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
  form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

## Consequences

- EPIC-02's Edit Project story adds the column pattern and the `stale_write` code; later stories
  reuse both. api-patterns §4 drops "optimistic concurrency" and gains a short section at that
  story's acceptance; web-patterns §7 gains the `stale_write` handling with the first web story.
- One `version` per Goal means editing a Goal's name in one tab makes an open Update Progress
  dialog in another tab stale. This is accepted: the dialog reloads and the user saves again.
- The Finalize confirmation of EPIC-08 (D32: invalidated by any relevant change) needs more than
  one resource's `version`; its token is designed in that epic on top of these versions and the
  week lock of ADR-014.
- Idempotency of a repeated request: ADR-016.
