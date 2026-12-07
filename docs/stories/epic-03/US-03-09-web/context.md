---
artifact_type: context
story: US-03-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-04T08:39:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: e33fd3c4c75d }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 692015888890 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-03-09-web — Context

## Story in one line

The Projects List gate also reads `GET /api/v1/goals/counts` (US-03-09-api) on the server and
replaces the placeholder `0` of D-02-01 with each Project's real Goals count, archived Goals
included, in every filter; below `sm` the muted line under the Name becomes the product's first
ADR-020 plural message ("3 goals" / "5 цілей"), which brings `formatPlural` and plural-aware
message parity into `features/i18n`; a failed count read shows the list's Error state.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-013 — List and filter Projects

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005 — Accessibility (tables)

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-002

> | PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. Below 640 px the Goals Count has no column of its own: it is shown under the Project name. |

#### PRJ-BR-012

> | PRJ-BR-012 | Goals Count includes every associated Goal, including archived Goals. |

#### PRJ-AC-009

> - **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions. Below 640 px the Goals Count is shown under the Project name instead of in its own column, and the table fits the screen without horizontal scroll down to 320 px (NFR-006).

#### PRJ-AC-012

> - **PRJ-AC-012:** Goals Count includes archived Goals.

#### PRJ-AC-015

> - **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.

#### §7 Cross-epic contract with EPIC-03

> - Details and Goals Count include archived Goals, preserving their individual statuses.

#### §8 Edge case

> | Archived Project has archived Goals | Goals Count includes them |

### docs/stories/epic-02/decisions.md

#### D-02-01 — Decision

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

### docs/epics/EPIC-03_Goals_Management.md

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/stories/epic-03/decisions.md

#### D-03-04 — Where the Projects pages read their Goals

> - **Decision:** `goals` depends on `projects`, never the reverse (module map), so the Projects
>   pages get their Goal data from the `goals` module: the Projects List shows a per-Project count
>   from a `goals` read (US-03-09-api), Project Details lists the Project's Goals through the Goals
>   list read with that Project and every archive view (US-03-04-api). The web composes both on the
>   server (ADR-019 gate); the `projects` endpoints stay as they are. Endpoint and read-model shape
>   are settled at the stories' SPECIFICATION.

#### D-03-31 — The `formatPlural` signature

> - **Decision:** The plural formatter of ADR-020 is `formatPlural(locale, messages, count)`, locale
>   first like the other `features/i18n` formatters (`formatCalendarDate(locale, iso)`,
>   `formatPercent(locale, value)`). ADR-020 marks the signature as a detail, so the ADR is not
>   changed; every later count message calls it this way.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — Locale tags

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.

#### Decision — Named styles

> A story that needs a new style
> adds it there with its `en` and `uk` expectation in the spec. _(detail)_

#### Decision — Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag.

#### Decision — Plurals

> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(messages, count, locale)` picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_

#### Decision — Existing strings stay

> - **Existing strings stay.** Texts that avoid a plural on purpose ("Goals: {count}", "{seconds}
>   с") are not rewritten by this ADR; a story changes one only when its copy changes.

#### Decision — Server and client

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function.

#### Consequences — patterns and ICU data

> - AGENTS.md §5 and `10-localization.md` drop "not decided yet" and point here once this ADR is
>   `Accepted`; the story that first implements it adds the rule to web-patterns §10.

> - The expectations depend on the ICU data of the pinned Node version (`.nvmrc`). A Node upgrade
>   that changes a formatted string fails the spec and is reviewed there, not found in production.

### docs/adr/ADR-019-list-reads.md

#### Decision — Server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists).

#### Decision — One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what is tested

> - pure functions and Zod schemas (valid and invalid cases, boundaries);

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/design/README.md

#### EPIC-03 — Projects (D-02-01)

> - **Projects (D-02-01).** The Projects List shows the real Goals count, archived Goals included;
>   below `sm` the line under the Name is a plural message ("1 goal", "3 goals"; "1 ціль", "3
>   цілі", "5 цілей") instead of "Goals: {count}".

#### EPIC-03 — formatting styles

> Dates, percentages and plural forms follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): `en-US` "Nov 23, 2026", `uk-UA` "23 лист. 2026 р.".

#### EPIC-02 — List

> - **List.** Columns: Name, Priority, Goals, Actions (PRJ-BR-002). Below `sm` (640 px) the Goals
>   column is hidden and the count is a small muted line under the Name, so the table fits 320 px
>   (owner, 2026-11-28; drawn in mockup 01).

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Messages (state blocks)

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

## Existing code

| What                                                                                                                                                                                                                                                              | Where                                                                                                          | Use                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Generated types `CountGoalsData` (`url: '/api/v1/goals/counts'`, no query), `GoalCountsResponseDto { items }`, `ProjectGoalCountResponseDto { projectId, goalCount }`, `CountGoalsErrors` (`401` only)                                                            | `packages/api-client/src/generated/types.gen.ts` (written by 441aca8)                                          | type-only import in the new adapter; no regeneration (R2)                               |
| Dependency contract: `GET /api/v1/goals/counts`, one item per Project with ≥1 Goal, `goalCount ≥ 1`, ordered by `projectId`; absent Project = 0; `401 session_invalid` / `session_expired` only                                                                   | `docs/stories/epic-03/US-03-09-api/spec.md` → Design — api                                                     | the web joins by `projectId`, `0` fallback                                              |
| `listProjects(status)`: `getLiveAccessToken`, `fetch` with `Bearer`, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `apiFailure` with expected `[401,'session_invalid']`, `[401,'session_expired']`, shape check → `unexpectedFailure`, never throws | `apps/web/src/lib/api/list-projects.ts`                                                                        | model for a new `lib/api` count adapter (no cursor loop: no envelope)                   |
| `requireProjects(locale, status)`: React `cache` over the read, `redirectIfSessionEnded` on `session_*`, `null` on failure                                                                                                                                        | `features/projects/utils/require-projects.ts`                                                                  | twin for the count read in the same feature                                             |
| `ProjectListGate`: parses `status`, `null` → `ProjectListError`, `[]` → `ProjectListEmpty`, else `ProjectTable`                                                                                                                                                   | `features/projects/components/project-list-gate.tsx` (+ `.spec.tsx` mocks `requireProjects`)                   | where the two reads are joined (D-03-04, ADR-019)                                       |
| `ProjectListCreateAction` also calls `requireProjects` (cached)                                                                                                                                                                                                   | `features/projects/components/project-list-create-action.tsx`                                                  | needs no counts; unchanged                                                              |
| `ProjectTable` (Server Component): mobile line `<p className="data-table-meta sm:hidden">{formatMessage(text.list.goalsCount, { count: 0 })}</p>`; column `<td className="numeric hidden … sm:table-cell …">0</td>`                                               | `features/projects/components/project-table.tsx`                                                               | the two places the count is drawn; keep classes, order and `th scope="row"`             |
| `ProjectTableFrame`: `aria-labelledby={PAGE_TITLE_ID}`, `th scope="col"`, Goals column `hidden sm:table-cell`                                                                                                                                                     | `features/projects/components/project-table-frame.tsx`                                                         | unchanged (AC-4)                                                                        |
| `ProjectListError` (`StateBlock`, Try again via `useRetryLoad` → re-render, re-reads both)                                                                                                                                                                        | `features/projects/components/project-list-error.tsx`                                                          | reused for AC-3                                                                         |
| `formatCalendarDate(locale, iso)`, `formatPercent(locale, value)`, `LOCALE_TAGS`                                                                                                                                                                                  | `features/i18n/utils/format-date.ts`, `format-number.ts`, `constants.ts`; exported by `features/i18n/index.ts` | siblings of `formatPlural` and of an integer style; specs compare normalized whitespace |
| `intl-scan.spec.ts` forbids `Intl.PluralRules` / `NumberFormat` outside `features/i18n`                                                                                                                                                                           | `features/i18n/utils/intl-scan.spec.ts`                                                                        | `formatPlural` must live in `features/i18n`                                             |
| **Must change:** `merge` in `resolveMessages` walks only `en` keys, so `uk` `few` / `many` would be dropped at runtime ("5 цілей" never renders)                                                                                                                  | `features/i18n/utils/messages.ts`                                                                              | plural objects need their own merge rule                                                |
| **Must change:** `messages.spec.ts` "en and uk have the same keys" (strict flattened parity) fails by design once a plural exists; ADR-020 asks for per-locale category parity                                                                                    | `features/i18n/utils/messages.spec.ts`                                                                         | replace the strict check for plural objects only                                        |
| **Must change:** `messages.spec.ts` lists `projects.list.goalsCount` among "real, non-empty text" string keys                                                                                                                                                     | same file                                                                                                      | it becomes a plural object                                                              |
| **Must change:** `Messages = typeof en` types `goalsCount` as `{ one, other }`; `uk` is `DeepPartial<Messages>`                                                                                                                                                   | `features/i18n/types.ts`                                                                                       | `formatPlural` must accept the `uk` category set                                        |
| Current copy `"goalsCount": "Goals: {count}"` / `"Цілі: {count}"`; parity list in `messages.spec.ts`                                                                                                                                                              | `features/i18n/messages/en.json`, `uk.json` (line 269)                                                         | replaced by the plural object (copy change, ADR-020 "Existing strings stay")            |
| `project-table.spec.tsx` asserts `'Goals: 0'` / `'Цілі: 0'`                                                                                                                                                                                                       | `features/projects/components/project-table.spec.tsx`                                                          | updated for the copy change, not to hide a defect                                       |

## Answered by the repository

| #   | Question                                                   | Answer                                                                                                                                                                                                                                       | Source                                                                                                                    |
| --- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| R1  | Which Goals count, in which filter?                        | Every Goal of the Project, archived included; the count is shown in Active, Archived and All; an archived Project keeps its count                                                                                                            | FR-013, PRJ-BR-012, PRJ-AC-012, EPIC-02 §7, §8; mockup 17 "All" note                                                      |
| R2  | Regenerate the api client?                                 | No: 441aca8 already committed the generated types; the web layer writes only `apps/web/**`                                                                                                                                                   | `git log -- packages/api-client/src/generated`; stage write paths                                                         |
| R3  | Where is the join?                                         | On the server, in the Projects List gate, through `lib/api`; no BFF route, no TanStack Query; `projects` endpoints unchanged                                                                                                                 | D-03-04, ADR-019 Server gate, One list one place                                                                          |
| R4  | Project missing from the counts?                           | Count `0`; a `projectId` in the counts but not in the Projects of the filter is ignored                                                                                                                                                      | US-03-09-api spec AC-2, Out of scope                                                                                      |
| R5  | Counts read answers `session_invalid` / `session_expired`? | `redirectIfSessionEnded(locale, code)`, as `requireProjects`                                                                                                                                                                                 | pattern 06, pattern 07                                                                                                    |
| R6  | Counts read fails otherwise (timeout, 5xx, bad body)?      | The list's Error state block with Try again, not `0` and not a partial table                                                                                                                                                                 | story AC-3, PRJ-AC-015, README Foundations → Messages                                                                     |
| R7  | Plural copy                                                | `en` `{ one: "{count} goal", other: "{count} goals" }`; `uk` `{ one: "{count} ціль", few: "{count} цілі", many: "{count} цілей", other: "{count} цілі" }` under the usual key `projects.list.goalsCount`; `0` → "0 goals" / "0 цілей" (CLDR) | README EPIC-03 Projects; mockup `epic-03-goals/goals.js` `GOALS_COUNT` (the only source of `uk` `other`); ADR-020 Plurals |
| R8  | The desktop column number                                  | An integer goes through `Intl.NumberFormat` with the locale tag, so an integer style is added to `features/i18n` with its `en` / `uk` spec; `formatPlural` fills `{count}` with the same formatted number                                    | ADR-020 Numbers, Plurals, Named styles                                                                                    |
| R9  | Where is the count formatted?                              | In the Server Component `ProjectTable`, where it is rendered                                                                                                                                                                                 | ADR-020 Server and client                                                                                                 |
| R10 | Promote at acceptance                                      | `10-localization.md` still says "no plurals; `uk` texts avoid plural forms"; this first plural adds `formatPlural`, the plural message shape and the category parity rule there                                                              | ADR-020 Consequences; pattern 10                                                                                          |
| R11 | Order, filters, semantics, 320 px                          | Unchanged: same `ProjectTableFrame`, row header, `hidden sm:table-cell`, `data-table-meta sm:hidden`; filters and order come from `listProjects`                                                                                             | AC-4, PRJ-AC-009, README Foundations → Tables, Mobile                                                                     |
| R12 | Reads in parallel?                                         | Two independent server reads; issuing both before awaiting is allowed (no ordering rule); the spec chooses                                                                                                                                   | pattern 06 (gate inside `<Suspense>`)                                                                                     |
| R13 | Tests                                                      | Pure functions (`formatPlural`, integer style, join, merge, parity) with fixed `en`/`uk` vectors incl. 0, 1, 2, 5, 11, 21, 22; adapter spec with mocked `fetch`; gate spec (Error on count failure); table spec by role                      | ADR-001 Decision 2, pattern 12                                                                                            |

## Questions for the human

### Q1 [states] — non-blocking

- **Question:** The Projects read succeeds with no Projects (Empty state) but the counts read
  fails. Empty state, or Error state?
- **Why it matters:** AC-3 says "rather than wrong counts"; with no rows there is no count to be
  wrong. It decides whether the gate awaits the counts before branching on `[]`, and one gate
  test.
- **Recommended:** Empty state — with no rows nothing would be wrong; the Error state is for a list
  that would show counts. (Alternative: Error whenever any read fails, simpler rule.)

### Q2 [terminology] — non-blocking

- **Question:** ADR-020 writes `formatPlural(messages, count, locale)` (marked _(detail)_); the
  delivered siblings are `formatCalendarDate(locale, iso)` and `formatPercent(locale, value)`.
  Keep the ADR's argument order, or align with the siblings as `formatPlural(locale, messages,
count)`?
- **Why it matters:** the first plural sets the signature every later count message (EPIC-04…08)
  copies, and the pattern 10 Promote records it.
- **Recommended:** align with the siblings (`locale` first): one calling convention in
  `features/i18n`; the ADR marks the signature as a vetoable detail, so no ADR change.

## Needs an ADR

None.

## Drift

- Story AC-3 cites EPIC-02 PRJ-AC-009 for the Error state; the server-error state is PRJ-AC-015
  (quoted above). PRJ-AC-009 binds AC-2 and AC-4 (mobile line, 320 px). No rule conflicts.
- US-03-09-api spec → Wiring says "the web client is regenerated by US-03-09-web"; the generated
  types are already committed (R2), so nothing is regenerated here.

## Mockups (web)

| File                                                         | States                          | Shows                                                                                         |
| ------------------------------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------- |
| `docs/design/mockups/epic-03-goals/17-projects-list.html`    | Active, All                     | real count in the column; plural line below `sm`; archived Project keeps its count            |
| `docs/design/mockups/epic-03-goals/goals.js`                 | —                               | `GOALS_COUNT` copy (`en` one/other, `uk` one/few/many/other) and the reference `formatPlural` |
| `docs/design/mockups/epic-02-projects/01-projects-list.html` | Archived, Empty, Loading, Error | the built states AC-3 and AC-4 keep                                                           |
