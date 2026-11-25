# ADR-015 — Stored form and comparison key of unique names

- **Status:** Accepted (2026-11-25, project owner) — the four choices under Decision were made by
  the owner; the details marked _(detail)_ were added while writing and can be vetoed
- **Deciders:** project owner
- **Related:** AGENTS.md §5, §6; `apps/api/docs/api-patterns.md` §4, §7; BRD BR-007, BR-008, D10,
  D29; EPIC-02 PRJ-BR-008/009, PRJ-AC-003, PRJ-AC-038, §13.2; EPIC-03 §2.1, GOAL-AC-03,
  GOAL-AC-41; D-01-15; ADR-004, ADR-008, ADR-011, ADR-012. First needed by the Create Project api
  story of EPIC-02

## Context

A Project name is unique in its Workspace and a Goal name in its Project, "ignoring case and
surrounding whitespace", archived items included (BR-007, BR-008, D10), also under concurrent
requests. The epics leave open what "ignoring case" means for Unicode text and how the database
enforces it. Ukrainian is mandatory in the MVP, so the rule must work for Cyrillic, and for the
apostrophe, which a desktop keyboard, a phone and the orthography write as three different
characters. Projects and Goals must compare names the same way.

## Options

|       | Enforcement                                   | For                                                             | Against                                                                         |
| ----- | --------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **A** | A stored key column and a unique index        | One function in code, testable with vectors; same as the email  | One more column                                                                 |
| **B** | A functional index (`lower(name)`)            | No column                                                       | PostgreSQL and JavaScript rules can differ; the whole rule is duplicated in SQL |
| **C** | `citext`                                      | Built in                                                        | An extension; no normalization; depends on the database collation               |

Comparison: Unicode NFC with `toLowerCase()` (chosen), NFKC with `toLowerCase()` (also equates
ligatures and full-width letters — too aggressive), or `toLowerCase()` alone as for the email
(leaves visually identical names different).

## Decision

**Option A, with the rules below.** They apply to Project Name and Goal Name, and to any later
field an epic declares unique by name.

### Stored name

The name is normalized once, at the server boundary, before validation, and stored in that form:

1. Unicode normalization **NFC**.
2. Every run of whitespace is replaced by one space (U+0020), then the ends are trimmed — so
   `Health  Plan` is stored as `Health Plan`. _(detail)_ Whitespace is what JavaScript `\s`
   matches; tabs and line breaks therefore become a space.
3. The length rule of the epic (2–100) is checked on the result, in UTF-16 units like every other
   length bound (api-patterns §7).

Nothing else is changed: letter case, punctuation and the apostrophe the user typed are kept.

### Comparison key

`nameKey(storedName)`:

1. `toLowerCase()` — locale-independent, the same function as for the email (D-01-15).
2. The apostrophe variants **U+2019** (’), **U+02BC** (ʼ) and _(detail)_ **U+2018** (‘),
   **U+0060** (`) are replaced by **U+0027** ('), so `Здоров'я`, `Здоров’я` and `Здоровʼя` are
   one name.

The key is never shown and never returned by the API.

### Database

- `projects.name_key` with a unique index on `(workspace_id, name_key)`;
  `goals.name_key` with a unique index on `(project_id, name_key)`. The index covers archived rows
  (D10). The key column is written by the application in the same statement as the name.
- The use case does not check-then-insert: it writes, and a unique violation on that index is the
  domain error `409 project_name_taken` / `409 goal_name_taken` (ADR-008) with
  `fieldErrors.name`. This is what makes the rule hold under concurrency (PRJ-AC-038, GOAL-AC-41).
- Renaming to a name whose key equals the row's own key (a change of case or apostrophe) is
  allowed.

### Code and tests

- One pure function pair (`normalizeName`, `nameKey`) in `apps/api/src/common/`, used by both
  modules; neither module has its own variant.
- The web form mirrors only the stored-name normalization and the length rule (Zod). It never
  computes the key and never decides that a name is a duplicate: it shows the `409` from the
  server.
- Shared vectors (ADR-004) cover the stored name and its length: inner whitespace, tabs, NFC and
  decomposed forms, Cyrillic, boundaries 2 and 100 after normalization. Key equality — case,
  the apostrophe variants, `Health` / ` health ` — is tested in the api.

## Consequences

- A name can differ from what was typed only in whitespace and Unicode composition; the response
  returns the stored name and the form shows it.
- Two names that differ only by a look-alike letter of another script (Latin `a`, Cyrillic `а`) or
  by a dash variant stay different. This is accepted; extending the key later means recomputing
  `name_key` in a migration, which can fail on rows that then collide.
- `toLowerCase()` is not full Unicode case folding (`ß` and `ss` stay different). Accepted for
  the MVP languages.
- BR-007 and BR-008 state the stored form and the apostrophe rule (D29); EPIC-02 §13.2 is closed.
- api-patterns §4 drops this convention and gains a short section at the acceptance of the Create
  Project story.
