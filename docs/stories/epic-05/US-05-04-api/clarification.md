---
artifact_type: clarification
story: US-05-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T14:41:30Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
---

# US-05-04-api — Clarification

## Questions

### Q1 [response] — `totalCount` on every page or only the first

- **Status:** answered
- **Question:** Is `totalCount` returned on every page, or only on the first one? It counts all the
  Goal's Events at the time of that request, so a save made between two pages changes it by one.
- **Why it matters:** It decides the response DTO and the tests. US-05-04-web shows "Showing X of
  Y" from it (§2.2, §6 correction "Showing X of Y").
- **Recommended:** Return it on every page, counted in the same transaction as the page. The
  envelope stays the same on every page and the web's Y is always the latest count; after a save
  the web re-reads from the first page anyway (ADR-019).
- **Answer:** "Every page (Recommended)"
- **Decision:** `totalCount` is in the envelope of every page, counted in the same transaction as
  the page read.

### Q2 [response] — Signed change in the response

- **Status:** answered
- **Question:** Should each Event also carry the signed change (`new − previous`), or only
  `previousProgress` and `newProgress`?
- **Why it matters:** One more DTO field and test assertion, or a computation in the web.
- **Recommended:** Do not return it. It is display arithmetic on two values already in the
  response; a third field could disagree with the other two. No business rule is involved.
- **Answer:** "Not returned (Recommended)"
- **Decision:** An Event carries `previousProgress` and `newProgress` only; the web computes and
  formats the signed change (PRG-AC-19).

## Decisions

- C1 (Q1): `totalCount` comes on every page, counted in the same transaction as the page.
- C2 (Q2): the api does not return the signed change; US-05-04-web computes `new − previous`.
- C3 (context Drift): the timezone an Event carries is the one `weeksOfInstants` returns, the
  timezone of the entry that owns the instant (D-05-07), not a recomputed "fixed timezone of the
  week".

## Assumptions

- None.

## Out of scope

- The signed change as a response field (C2).
- Any write, lock or week-row creation: the endpoint only reads.
- Fixing the eastward-move case of D-05-08; tests seed only a second timezone entry that a real
  change could write (context R15).

## Needs an ADR

- None.

## Spec checklist

- Endpoint path and operationId (epic §10 item 1), protected, module `goals`; `GoalIdParamDto`.
- Query: `limit` 1–100 default 10, optional `cursor` of `[occurredAt, id]`;
  `400 validation_failed` with `fieldErrors` for either.
- Response: `pageOf` envelope plus `totalCount` on every page (C1); item fields `id`,
  `previousProgress`, `newProgress`, `note` (or null), `occurredAt`, `weekStart`, `timeZone`,
  `finalized`; no signed change (C2).
- Order `occurred_at` DESC, `id` DESC by keyset; no repeat or skip across pages, including Events
  with the same instant.
- Authorization: load the Goal, `404 goal_not_found` / `403 forbidden` before any Event is read;
  the Event query also filters by `workspace_id`; any lifecycle state is readable.
- Week and timezone from one `weeksOfInstants` call per page (C3); finalized flag from one
  `WeekStatus.finalizedOf`, injected into `GoalsModule`; no lock, no week row created.
- One short `UnitOfWork.run` for page, count and week reads.
- Empty history: `items: []`, `nextCursor: null`, `totalCount: 0`.
- Tests: the new fixture that inserts an Event at a chosen `occurred_at`; a seeded finalized week
  and a second timezone entry (D-05-03, R15); cross-Workspace e2e (ADR-011); OpenAPI and the
  generated client in step.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1: "and `totalCount` of all its Events" changed to "and, on every page, `totalCount` of all
  its Events".
- AC-3: "and that week's timezone" changed to "and the timezone that owns its timestamp
  (D-05-07)".
- Notes: "The signed change is `new − previous`; whether the api returns it is settled at
  SPECIFICATION." changed to "The signed change (`new − previous`) is not returned; the web
  computes it."
