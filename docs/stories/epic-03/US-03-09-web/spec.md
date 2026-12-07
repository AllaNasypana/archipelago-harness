---
artifact_type: specification
story: US-03-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T08:43:42Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
risk: normal
---

# US-03-09-web — Show the real Goals count in the Projects List

## Summary

The Projects List gate also reads `GET /api/v1/goals/counts` on the server and shows each
Project's real Goals count (archived Goals included, every filter) in place of the placeholder
`0`. Below `sm` the line under the Name becomes the first ADR-020 plural message, which adds
`formatPlural`, an integer style and plural-aware message merge and parity to `features/i18n`.

## Acceptance criteria

- **AC-1** Given Projects with Goals, when the list renders in Active, Archived or All, then each
  row's Goals cell shows that Project's `goalCount` (all Goals, archived included, an archived
  Project keeps its count); a Project absent from the counts shows `0`; a `projectId` in the
  counts but not in the list is ignored. The number is formatted by the integer style.
  _(FR-013, PRJ-BR-012, PRJ-AC-012, EPIC-02 §7 and §8, D-02-01, D-03-04, R1, R4)_
- **AC-2** Given a viewport below `sm`, when a row renders, then the muted line under the Name is
  the plural message `projects.list.goalsCount` for that count: `en` "0 goals", "1 goal",
  "3 goals"; `uk` "0 цілей", "1 ціль", "3 цілі", "5 цілей", "11 цілей", "21 ціль", "22 цілі".
  `formatPlural(locale, messages, count)` (D-03-31) picks the CLDR category with
  `Intl.PluralRules` and the locale tag; `uk` `few`/`many` survive `resolveMessages`; the parity
  test requires exactly `one`+`other` in `en` and `one`,`few`,`many`,`other` in `uk`.
  _(BR-032, ADR-020 Plurals and Numbers, PRJ-AC-009, D-03-31, R7, R8)_
- **AC-3** Given the Projects read succeeds with Projects and the counts read fails (timeout,
  non-200, bad body), when the list renders, then it shows its Error state with Try again, not
  `0` and not a partial table; given the Projects read succeeds with no Projects, then it shows
  its Empty state whatever the counts read returned; a failed Projects read stays the Error state;
  `session_invalid` / `session_expired` on either read redirects as today. _(PRJ-AC-015, C1, R5, R6)_
- **AC-4** Given the table, then its order, filters, semantics (`th scope="row"`, named table, Goals
  column `hidden sm:table-cell`) and 320 px layout are unchanged; only the two count texts differ.
  _(NFR-005, NFR-006, PRJ-AC-009, R11)_

## Out of scope

- Regenerating `packages/api-client` (R2) and any `projects` or `goals` endpoint change (R3).
- `ProjectListCreateAction`, `ProjectTableFrame`, `ProjectListError`, `ProjectListEmpty`: unchanged.
- Other count texts that avoid a plural on purpose (ADR-020 "Existing strings stay").
- The Goals section of Project Details (US-03-04-web); counts elsewhere.
- Promoting the plural convention: at `HUMAN_ACCEPTANCE` into `10-localization.md` (R10; see Open points).
- Every Sources quote of `context.md` is met by AC-1 to AC-4 or named here (BR-032 → AC-2; NFR-005/006
  → AC-4; ADR-019 → Route; ADR-020 One place → Components; ADR-001 → tests in the plan).

## Design — web

### Route

No new route. The existing `app/[locale]/projects/page.tsx` renders `ProjectListGate` inside
`<Suspense>` (pattern 06); the gate stays an async Server Component reading through `lib/api`
(ADR-019 Server gate, One list one place). No BFF route handler, no TanStack Query, no new Next.js
file convention, so no Next.js doc is cited. Counts are not a client concern: the browser gets
rendered HTML only (AGENTS.md §3.3, §3.5).

### Components

- **lib/api** — `src/lib/api/count-goals.ts` (+ spec) — new, `server-only`: `countGoals(): Promise<Result<GoalCount[]>>`; `type GoalCount = { projectId: string; goalCount: number }`; model `list-projects.ts`: `getLiveAccessToken`, `GET /api/v1/goals/counts` (`satisfies CountGoalsData['url']`), `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, non-200 → `apiFailure` with expected `[401,'session_invalid']`, `[401,'session_expired']`; body shape check (`items` array of `{ projectId: string, goalCount: integer ≥ 0 }`) else `unexpectedFailure`; `catch` → `unexpectedFailure`; no cursor loop; never throws, retries or logs
- **utils** — `features/projects/utils/require-goal-counts.ts` (+ spec) — new, `server-only`: `requireGoalCounts(locale): Promise<ReadonlyMap<string, number> \| null>`; React `cache` over `countGoals`; `redirectIfSessionEnded(locale, code)` on failure then `null` (twin of `requireProjects`); success → `Map` of `projectId` → `goalCount`
- **component** — `features/projects/components/project-list-gate.tsx` — reads both with `Promise.all([requireProjects(locale, status), requireGoalCounts(locale)])` (parallel, no unhandled rejection when a redirect throws); then `projects === null` → `ProjectListError`; `[]` → `ProjectListEmpty` (C1); `goalCounts === null` → `ProjectListError`; else `ProjectTable` with `goalCounts`
- **component** — `features/projects/components/project-table.tsx` — new prop `goalCounts: ReadonlyMap<string, number>`; per row `const count = goalCounts.get(id) ?? 0`; mobile line `<p className="data-table-meta sm:hidden">{formatPlural(locale, text.list.goalsCount, count)}</p>`; cell `{formatInteger(locale, count)}` in the unchanged `<td className="numeric hidden … sm:table-cell …">`; `formatMessage` import stays for view/edit labels
- **i18n util** — `features/i18n/utils/format-plural.ts` (+ spec) — new: `formatPlural(locale: Locale, messages: PluralMessage, count: number): string`; `new Intl.PluralRules(LOCALE_TAGS[locale]).select(count)`; category text, else `other`; fills `{count}` with `formatInteger(locale, count)`
- **i18n util** — `features/i18n/utils/format-number.ts` (+ spec) — add `formatInteger(locale, value)`: `Intl.NumberFormat(LOCALE_TAGS[locale]).format(value)` (named style, ADR-020 Numbers)
- **i18n util** — `features/i18n/utils/messages.ts` (+ spec) — `merge`: a plural object (an object with a string `other` whose keys are all CLDR categories) takes the override's non-empty categories over the base's, so `uk` `few`/`many` are kept; categories missing in the override fall back to `other` at format time, an override without a non-empty `other` keeps `en`; strings and other trees behave as before
- **i18n type** — `features/i18n/types.ts` — `export type PluralMessage = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>`; `Messages` stays `typeof en` (`goalsCount` is `{ one, other }` structurally assignable to `PluralMessage`); `DeepPartial` accepts the `uk` extra categories (JSON import, no literal check)
- **i18n index** — `features/i18n/index.ts` — export `formatPlural`, `formatInteger`, type `PluralMessage`
- **messages** — `messages/en.json`, `messages/uk.json` — `projects.list.goalsCount` becomes an object (see Strings)
- **specs** — `messages.spec.ts`, `project-table.spec.tsx`, `project-list-gate.spec.tsx` — updated below (Tests)

`ProjectTable` stays a Server Component and formats where it renders (ADR-020 Server and client, R9);
no component calls `Intl.*` (ADR-020 One place; `intl-scan.spec.ts` stays green).

### Form

None.

### UI states

- **Loading** — unchanged: `ProjectTableFallback` inside `<Suspense>` until both reads finish
- **Empty** — unchanged `ProjectListEmpty`; `[]` Projects wins over a failed counts read (C1)
- **Error** — unchanged `ProjectListError` (Try again via `useRetryLoad`, re-renders and re-reads both) for a failed Projects or counts read
- **Success** — table: column number and the mobile plural line from the same `count`

Count `0` is shown as "0" / "0 goals" / "0 цілей"; no hidden or dash state.

### Design

- Mockup `epic-03-goals/17-projects-list.html` (states Active, All) and `goals.js` `GOALS_COUNT` for
  the copy; built states of `epic-02-projects/01-projects-list.html` stay (AC-4).
- README → EPIC-03 "Projects (D-02-01)" and EPIC-02 "List" apply; the table follows Foundations → Tables
  (`hidden sm:table-cell`, `th scope="row"`). No new token or class; classes, order and DOM of the
  row are unchanged.

### Strings

- **`projects.list.goalsCount`** (replaces "Goals: {count}" / "Цілі: {count}")
  - en: `{ "one": "{count} goal", "other": "{count} goals" }`
  - uk: `{ "one": "{count} ціль", "few": "{count} цілі", "many": "{count} цілей", "other": "{count} цілі" }`

No other new key: the Error state, Empty state and column header strings are reused.

### BFF and data

- Server-only read of `GET /api/v1/goals/counts` (US-03-09-api spec: one item per Project with at
  least one Goal, `goalCount ≥ 1`, ordered by `projectId`; absent = 0; `401` only). Types are
  imported type-only from `@archipelago/api-client` (`CountGoalsData`); the client is not regenerated.
- Errors: `401 session_invalid|session_expired` → `redirectIfSessionEnded`; any other failure → the
  list's Error state. No token or counts reach the client; nothing is logged (AGENTS.md §7).
- `projects` endpoints and `requireProjects` unchanged; `ProjectListCreateAction` still uses
  the cached `requireProjects`.

### Accessibility

Unchanged table semantics (named table, `th scope="col"`/`scope="row"`, Tab-only actions). The count
is text in the row header cell below `sm` and a plain cell from `sm`, never colour alone; no new
interactive element. 320 px: the Goals column stays hidden below `sm`; the plural line is short
and wraps inside the existing cell.

### Tests

Vectors in both locales for `formatPlural`: 0, 1, 2, 5, 11, 21, 22, 100 (`en`: one only for 1;
`uk`: 1 one, 2 few, 5 many, 11 many, 21 one, 22 few, 0 many) and `formatInteger` (1 234 with the
locale separator, whitespace normalized). Other specs:

- **`count-goals.spec.ts`** — 200 with items → `GoalCount[]`; empty `items`; `401` session codes pass through; other status, bad shape (non-integer or negative count, missing `projectId`), `fetch` throws → `unexpectedFailure`; Bearer header, `no-store`
- **`require-goal-counts.spec.ts`** — success → Map; session code → `redirectIfSessionEnded` called; other failure → `null`
- **`project-list-gate.spec.tsx`** — counts join passed to `ProjectTable`; counts `null` with rows → Error; `[]` with counts `null` → Empty (C1); Projects `null` → Error; existing status cases keep passing
- **`project-table.spec.tsx`** — cell and mobile line per count (0, 1, 3 in `en`; 1, 3, 5 in `uk`); absent id → 0; unknown id ignored; replaces `'Goals: 0'` / `'Цілі: 0'`; rows by role
- **`messages.spec.ts`** — `merge` keeps `uk` `few`/`many`, falls back to `en` when `other` is empty or missing; strict key parity for non-plural keys; plural objects checked for exactly their locale's categories, each non-empty with `{count}`; `goalsCount` leaves the plain-string list

## Open points

- Promote at acceptance (R10): `10-localization.md` replaces "no plurals; `uk` texts avoid plural
  forms" with the plural message shape, `formatPlural(locale, messages, count)`, `formatInteger` and
  the category parity rule.
- The plan decides the exact plural-object detection in `merge` (a key set check against the CLDR
  categories) and keeps the parity test free of per-key lists.
- `ProjectListError` Try again re-renders the page, so both reads repeat; `cache` dedupes within one
  render only.
