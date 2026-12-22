# ADR-018 — Ordering by Name

- **Status:** Accepted (2026-11-26, project owner) — the collation was chosen by the owner; the
  details marked _(detail)_ were added while writing and can be vetoed
- **Deciders:** project owner
- **Related:** AGENTS.md §1, §5; `apps/api/docs/api-patterns.md` §4; EPIC-02 PRJ-BR-003,
  PRJ-AC-010; EPIC-03 Goals list; ADR-013, ADR-015. First needed by the List Projects api story
  of EPIC-02 (US-02-02-api)

## Context

The Projects List is ordered by Priority, then "Name A–Z" (PRJ-BR-003, PRJ-AC-010); the Goals
list of EPIC-03 also sorts by Name. Ukrainian is mandatory in the MVP, and the epics do not say
how letter case, Ukrainian letters and mixed Latin/Cyrillic names are ordered.

ADR-013 makes every list a keyset query on its sort tuple, so the order must come from
PostgreSQL, not from sorting in code. The database is created with `en_US.utf8` on Alpine
(musl), where plain `ORDER BY name` is code-point order. Checked on the local
`postgres:18.6-alpine` (2026-11-26):

| Collation  | Result                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `C`        | Apple, Banana, apple, Єдність, Інвестиції, Їжа, Гра, Енергія, Здоров'я, Якість, здоров’я, Ґанок |
| `uk-x-icu` | Гра, Ґанок, Енергія, Єдність, Здоров'я, здоров’я, Інвестиції, Їжа, Якість, apple, Apple, Banana |

Code-point order puts Є, І, Ї before А and Ґ after Я, and separates upper and lower case.

## Options

|       | Order                           | For                                           | Against                                         |
| ----- | ------------------------------- | --------------------------------------------- | ----------------------------------------------- |
| **A** | ICU `uk-x-icu`                  | Ukrainian alphabet, case-insensitive grouping | Cyrillic before Latin for every user; needs ICU |
| **B** | ICU `und-x-icu` (CLDR root)     | Latin before Cyrillic                         | Not checked for Ґ, Є, І, Ї placement            |
| **C** | Code point (`C`, or `name_key`) | No collation dependency                       | Wrong for Ukrainian letters and for case        |
| **D** | Sort in code (`Intl.Collator`)  | Any locale                                    | Breaks the keyset cursor of ADR-013             |

## Decision

**Option A.** Every list ordered by a name uses the ICU collation `uk-x-icu`, the same for every
UI locale.

- **Where.** In `ORDER BY` and in the keyset condition, both as `name COLLATE "uk-x-icu"`; `id`
  stays the last key (ADR-013). Projects: `priority` ascending, then name, then `id`. The cursor
  carries the stored name, not `name_key`.
- **Query.** Prisma Client `orderBy` cannot express a collation, so the list query is
  `$queryRaw` with bound parameters in the module's `infrastructure/` repository, as identity
  repositories already do. _(detail)_ The column keeps the database default collation: no
  collation in a migration, no change to `schema.prisma`.
- **Index.** _(detail)_ None for the MVP (pages of at most 100 rows, ADR-013; MVP Workspaces are small). If a
  list gets slow, an index on `(workspace_id, priority, name COLLATE "uk-x-icu", id)` is added in
  that list's epic.
- **Equality is not ordering.** Uniqueness stays `name_key` (ADR-015); two names that differ
  only in case or apostrophe sort next to each other, and the deterministic `uk-x-icu` collation
  decides their order; `id` decides only between byte-identical names (corrected at the
  acceptance of US-02-02-api, 2026-11-26).
- **Web.** The web shows the API order and never sorts again.

## Consequences

- Latin names come after Cyrillic ones for every user, also in the `en` UI. Accepted by the
  owner.
- PostgreSQL must be built with ICU. The `postgres:18.6-alpine` image is; a change of image is
  checked against `SELECT 1 FROM pg_collation WHERE collname = 'uk-x-icu'`.
- An ICU upgrade with a PostgreSQL upgrade can change the order slightly; a cursor issued before
  it may repeat or skip a row once. Accepted; an index on the collated name is reindexed after
  such an upgrade.
- The list's integration test asserts the order of the `uk-x-icu` row above.
- api-patterns §4 gains a row now and a topic section at the acceptance of US-02-02-api.
