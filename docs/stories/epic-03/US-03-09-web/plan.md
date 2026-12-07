---
artifact_type: implementation_plan
story: US-03-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T09:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
---

# US-03-09-web — Plan

## Approach

The Projects List gate stays one async Server Component (ADR-019, D-03-04). A new `server-only`
`lib/api/count-goals.ts`, modelled on `list-projects.ts` without the cursor loop, reads
`GET /api/v1/goals/counts`; a `requireGoalCounts` twin of `requireProjects` turns it into a
`Map` or `null`/redirect. The gate reads both in `Promise.all`, branches (Projects `null` → Error,
`[]` → Empty, counts `null` → Error) and passes the Map to `ProjectTable`, which draws the number
with a new `formatInteger` and the mobile line with a new `formatPlural` (D-03-31). `messages.ts`
gets one rule for plural objects so `uk` `few`/`many` survive. No BFF route, no client code, no
new dependency, no Next.js convention.

## Changes

Order: types → utils → i18n → lib/api → messages → components.

| #   | File (create / modify)                                          | What and why                                                                                                                                                                                                                                                                                                                | AC       |
| --- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | `apps/web/src/features/i18n/types.ts` (modify)                  | `export type PluralMessage = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>`. `Messages` stays `typeof en`.                                                                                                                                                                                              | AC-2     |
| 2   | `features/i18n/utils/format-number.ts` (modify)                 | `formatInteger(locale: Locale, value: number): string` = `Intl.NumberFormat(LOCALE_TAGS[locale])` (ADR-020 Numbers, Named styles).                                                                                                                                                                                         | AC-1     |
| 3   | `features/i18n/utils/format-plural.ts` (create)                 | `formatPlural(locale: Locale, messages: PluralMessage, count: number): string`: category from `new Intl.PluralRules(LOCALE_TAGS[locale]).select(count)`; text of that category else `other`; `{count}` filled by `formatMessage` with `formatInteger(locale, count)`.                                                       | AC-2     |
| 4   | `features/i18n/utils/messages.ts` (modify)                      | Add exported `isPluralMessage(value: unknown): value is PluralMessage` (object, string `other`, every key in `zero,one,two,few,many,other`). `merge`: for a plural base, result = base categories overridden by the override's non-empty string categories; override without a non-empty `other` (or not an object) → the whole base object. `messageKeys` treats a plural object as one leaf (path of the key), so the strict key parity stays for every other key. Strings and other trees unchanged. | AC-2     |
| 5   | `features/i18n/index.ts` (modify)                               | Export `formatPlural`, `formatInteger`, type `PluralMessage`.                                                                                                                                                                                                                                                              | AC-1, 2  |
| 6   | `features/i18n/messages/en.json`, `uk.json` (modify)            | `projects.list.goalsCount` → plural object, texts in spec → Strings. No other key.                                                                                                                                                                                                                                         | AC-2     |
| 7   | `apps/web/src/lib/api/count-goals.ts` (create)                  | `import 'server-only'`; `export type GoalCount = { projectId: string; goalCount: number }`; `countGoals(): Promise<Result<GoalCount[]>>` per spec → Components → lib/api. Path `satisfies CountGoalsData['url']` (type-only import from `@archipelago/api-client`). Body guard: `items` array of `{ projectId: string, goalCount: Number.isInteger ≥ 0 }`. | AC-1, 3  |
| 8   | `features/projects/utils/require-goal-counts.ts` (create)        | `import 'server-only'`; `requireGoalCounts(locale: Locale): Promise<ReadonlyMap<string, number> \| null>`; module-level `cache(countGoals)`; failure → `await redirectIfSessionEnded(locale, code)` then `null`.                                                                                                            | AC-1, 3  |
| 9   | `features/projects/components/project-list-gate.tsx` (modify)  | `Promise.all([requireProjects(locale, status), requireGoalCounts(locale)])`; branch order: `projects === null` → `ProjectListError`; `[]` → `ProjectListEmpty`; `goalCounts === null` → `ProjectListError`; else `ProjectTable` with `goalCounts`. A session redirect from either read throws first, so it wins over Empty (spec-review F1). | AC-1, 3  |
| 10  | `features/projects/components/project-table.tsx` (modify)       | Prop `goalCounts: ReadonlyMap<string, number>`; per row `count = goalCounts.get(id) ?? 0`; mobile `<p>` → `formatPlural(locale, text.list.goalsCount, count)`; column cell → `formatInteger(locale, count)`. Classes, DOM order, `th scope="row"`, `formatMessage` for view/edit unchanged (AC-4; F2: no `numeric` added to the line). | AC-1, 2, 4 |
| 11  | Existing specs (modify): `messages.spec.ts`, `project-table.spec.tsx`, `project-list-gate.spec.tsx`; new specs per matrix | Updated for the copy change and the new read, not to hide a defect (AGENTS.md §6).                                                                                                                                                                                                                                         | all      |

`packages/api-client` is not regenerated (R2). `ProjectListCreateAction`, `ProjectTableFrame`,
`ProjectListError`, `ProjectListEmpty`, `page.tsx` are untouched. File roles (pattern 08): 3, 2, 4
are utils; 7 is a `lib/api` adapter; 8 a feature util; 9, 10 components; no style is reused or new.

## Impact

- `projects.list.goalsCount` changes from a string to an object: grep shows `project-table.tsx` as the only reader; `formatMessage` must not be given the object. `messages.spec.ts` drops the key from its plain-string list (item 11).
- `messageKeys` change affects only keys that are plural objects (just this one today); its existing specs stay green.
- Every Projects List render now makes a second server read (not cached across renders); Try again repeats both. `requireProjects` and `ProjectListCreateAction` unchanged.
- `intl-scan.spec.ts` stays green: `Intl.PluralRules` and `NumberFormat` only in `features/i18n`.
- `server-only.spec.ts` covers the new `lib/api` file (first line `import 'server-only';`).
- Behaviour that must not change: order, filters, table semantics, 320 px layout, redirects on `session_*`.
- Carried to HUMAN_ACCEPTANCE: promote the plural rule into `10-localization.md` (spec Open points; R10).

## Migration

None (no Prisma, no `bff` schema change, no generated-client change).

## Decisions

- **Plural detection in `merge`/`messageKeys`**: key-set check against the CLDR categories plus a string `other` (spec Open points). Chosen over per-key lists because the parity test stays free of key lists and a later plural needs no edit.
- **One `merge` rule** (spec-review F4): the override's non-empty categories over `en`'s; no non-empty `other` → whole `en` object. A `uk` category missing at format time falls back to `other` (`formatPlural`). The parity test stops a partial `uk` object from shipping.
- **Parallel reads** with `Promise.all` (R12); the redirect throw of either read propagates.
- **`formatPlural(locale, messages, count)`** per D-03-31 (ADR-020 unchanged). `formatInteger` is a named style (ADR-020 Named styles).
- No library, ADR or Next.js API is introduced (`cache` from `react` is already used in `require-projects.ts`), so no Next.js doc is cited.

## AC → test matrix

Paths under `apps/web/src/`. `en`/`uk` plural vectors: 0, 1, 2, 5, 11, 21, 22, 100.

| AC       | Test level    | Test file                                                    | Cases                                                                                                                                                                                                                                  |
| -------- | ------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1     | unit          | `features/i18n/utils/format-number.spec.ts`                  | `formatInteger` 0, 7, 1234 with locale separator (`en` "1,234", `uk` grouping, whitespace normalized)                                                                                                                                  |
| AC-1, 3  | unit          | `lib/api/count-goals.spec.ts`                                | 200 items → `GoalCount[]`; empty `items`; Bearer header, `cache: 'no-store'`, path; 401 `session_invalid`/`session_expired` pass through; 500, bad shape (non-integer, negative, missing `projectId`, `items` not array), `fetch` throws, token not ok → failure, never throws |
| AC-1, 3  | unit          | `features/projects/utils/require-goal-counts.spec.ts`        | success → Map by `projectId`; empty → empty Map; session code → `redirectIfSessionEnded` called (throws); other failure → `null`; read memoized per render                                                                             |
| AC-1, 3  | component     | `features/projects/components/project-list-gate.spec.tsx`    | both reads called once with `(locale, status)` / `(locale)`; table gets `goalCounts` Map + existing props; counts `null` with rows → `ProjectListError`; `[]` with counts `null` → Empty (C1); Projects `null` → Error; session redirect from counts read with `[]` Projects propagates (F1); existing status cases pass |
| AC-1, 2, 4 | component   | `features/projects/components/project-table.spec.tsx`        | column cell and mobile line per count: `en` 0, 1, 3 ("0 goals", "1 goal", "3 goals"); `uk` 1, 3, 5 ("1 ціль", "3 цілі", "5 цілей"); absent id → 0; unknown id ignored; archived row keeps its count in All; thousands formatted; rows found by role, `th scope="row"` and Goals column header/`hidden sm:table-cell` unchanged; replaces `'Goals: 0'`/`'Цілі: 0'` |
| AC-2     | unit          | `features/i18n/utils/format-plural.spec.ts`                  | `en` one only for 1; `uk` 0 many, 1 one, 2 few, 5 many, 11 many, 21 one, 22 few, 100 many; missing category → `other`; `{count}` formatted (1234); unknown placeholder untouched                                                       |
| AC-2     | unit          | `features/i18n/utils/messages.spec.ts`                       | `isPluralMessage` accepts/rejects (string, tree without `other`, extra non-CLDR key); `merge` keeps `uk` `few`/`many`; empty/missing `other` → `en` object; empty `few` keeps `en` text; `getMessages('uk')` renders "5 цілей" via `formatPlural`; `messageKeys` treats plural as leaf; strict parity for non-plural keys; plural objects have exactly `one`,`other` (`en`) and `one`,`few`,`many`,`other` (`uk`), each non-empty with `{count}`; `goalsCount` leaves the plain-string list |
| AC-4     | unit          | `features/i18n/utils/intl-scan.spec.ts` (existing, unchanged) | `Intl.*` stays inside `features/i18n`                                                                                                                                                                                                  |
| AC-4     | unit          | `lib/auth/server-only.spec.ts` (existing, unchanged)   | new `lib/api` file is `server-only`                                                                                                                                                                                                    |

Manual (non-blocking, human at acceptance): open `/en/projects` and `/uk/projects` in Active,
Archived, All at 320 px and ≥ 640 px with a seeded Goal; no horizontal scroll; no evidence beyond
the screenshot. Automated tests cover the same ACs.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint`, `typecheck`, `test`
- `pnpm exec prettier --check` on changed files; `pnpm --filter @archipelago/web build`
- `pnpm --filter @archipelago/web test -- intl-scan messages format-plural`
