---
artifact_type: review
story: US-03-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T08:53:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-09-web — Review

## Verdict

PASS — every check is green, every AC has a passing test, the diff follows the spec and plan, and nothing blocks. The manual 320 px check is left for the human.

## Checks

Repository root, base `441aca8`.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | "All matched files use Prettier code style!" |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 98 files / 1986 tests; web 382 files / 6552 tests; web lint 0 errors, 3 warnings, all in files this story does not touch (`edit-goal.spec.tsx`, `edit-project.spec.tsx`, a radio `aria-invalid`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 13 files / 275 tests |

The plan's Checks (web lint, typecheck, test, build, prettier, the `intl-scan`/`messages`/`format-plural` specs) are all covered by the runs above.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `project-table.spec.tsx` "real Goals counts" (cell 3/1/0, absent → 0, unknown id ignored, archived row keeps its count, 1,234); `project-list-gate.spec.tsx` (counts read once with the locale, Map passed to the table in all three views); `count-goals.spec.ts`; `require-goal-counts.spec.ts`; `format-number.spec.ts` `formatInteger` | yes |
| AC-2 | `format-plural.spec.ts` (`en`/`uk` 0, 1, 2, 5, 11, 21, 22, 100; `other` fallback; formatted `{count}`); `messages.spec.ts` "plural messages" (merge keeps `few`/`many`, per-locale categories, `getMessages('uk')` gives "5 цілей"); `project-table.spec.tsx` `uk` lines and "0 goals"/"0 цілей" | yes |
| AC-3 | `project-list-gate.spec.tsx`: counts `null` with rows → Error; `[]` + counts `null` → Empty in each view (C1); Projects `null` → Error; a counts redirect propagates with `[]` (F1). `count-goals.spec.ts`: 5xx/4xx, 11 bad bodies, non-JSON, `fetch` rejects → failure; session codes pass through | yes |
| AC-4 | `project-table.spec.tsx` (classes `hidden sm:table-cell`, `data-table-meta sm:hidden`, row header, existing US-02-09 semantics specs); `intl-scan.spec.ts`, `server-only.spec.ts` (existing). The 320 px layout is checked manually, not made yet (see For the human) | yes (automated) |

## Findings

Test repairs: 6 of the 7 test files match their `tests.md` SHA-256. `project-list-gate.spec.tsx` differs only by the cast in `(element?.props as { goalCounts: unknown }).goalCounts`. That change is listed in `implementation.md` → Test repairs, is type-only (TS18046), and the `toBe(goalCounts)` expectation is unchanged. Accepted.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Correctness | `tests.md` → Manual | The 320 px / ≥ 640 px manual check (`/en`, `/uk`, three filters) has no evidence (`not met`). Automated tests cover AC-1, AC-2 and AC-4 | The human makes it before accepting (For the human) |
| N2 | non-blocking | Readability | `apps/web/src/features/i18n/utils/messages.spec.ts` (`CATEGORIES`) | The parity test hard-codes `en` one/other and `uk` one/few/many/other. ADR-020 Plurals asks for "the categories its rules produce". The two agree today. Reading `new Intl.PluralRules(LOCALE_TAGS[locale]).resolvedOptions().pluralCategories` would track a future locale by itself | Optional; can wait for the next plural story |
| N3 | non-blocking | Patterns §8 | `apps/web/src/features/i18n/utils/messages.ts:11` | `PLURAL_CATEGORIES` is a module-private constant in a util. §8 gives the feature's constants the `constants.ts` home, but it is not exported and has one reader | Optional: move it to `features/i18n/constants.ts` |

Boundaries and security: both reads stay server-side in the gate (ADR-019, D-03-04). `count-goals.ts` starts with `import 'server-only'`, imports `CountGoalsData` type-only, sends Bearer with `no-store` and a timeout, maps errors through `apiFailure`/`unexpectedFailure` (§7), never throws and never logs. No token, count payload or new client code reaches the browser. There is no BFF route, no cookie and no `bff` schema change. The api client was not regenerated (R2). `Intl.*` is used only in `features/i18n` (ADR-020 One place). No raw colours, no new classes. The `en` and `uk` keys were changed together. No Next.js API or convention was added, so no Next.js doc needs checking.

## Promote

- **P1** — `apps/web/docs/patterns/10-localization.md`, **Messages**. Replace the `formatMessage` bullet's tail "(`String(value)`, no `Intl`, no plurals); `uk` texts avoid plural forms (e.g. "{seconds} с"). (US-01-01-web)" with:
  > (`String(value)`, no `Intl`). A text that depends on a count is a plural object under its usual key, with the CLDR categories as keys (`en` `one`/`other`; `uk` `one`/`few`/`many`/`other`), rendered with `formatPlural(locale, message, count)` (D-03-31; `{count}` via `formatInteger`). `getMessages` keeps `uk`'s extra categories. `messages.spec.ts` treats a plural object as one key and checks that each locale has exactly its categories, each with `{count}`. An older text that avoids a plural ("{seconds} с") changes only when its copy changes. (US-01-01-web, US-03-09-web)

  In the ADR-020 bullet, change "formatted with `formatCalendarDate(…)` and `formatPercent(locale, 0-100)`" to "formatted with `formatCalendarDate(…)`, `formatPercent(locale, 0-100)` and `formatInteger(locale, value)`". No new index row: §10's one-liner still fits.
- Module map: no change. The web `projects` and `i18n` rows already cover this. The api `goals` counts read was recorded by US-03-09-api.

## For the human

**Before accepting** (N1): seed a Project with Goals, including one archived Goal and an archived Project. Then open `/en/projects` and `/uk/projects`:

- in Active, Archived and All;
- at 320 px: no horizontal scroll, and the line under the Name reads e.g. "3 goals" / "5 цілей";
- at ≥ 640 px: the Goals column shows the number and the line is hidden.

Take one screenshot per width.

What to look at:

- The `merge` rule for plural objects (`messages.ts` `mergePlural`). A `uk` object without a non-empty `other` falls back to the whole `en` object. A missing category falls back to `other` when formatted. The parity test stops either from shipping.
- Gate branch order (`project-list-gate.tsx`): `[]` Projects shows the Empty state even when the counts read failed (C1). A session redirect from either read still wins, because it throws inside `Promise.all`.

Residual risks:

- Every Projects List render now makes a second NestJS read. Try again repeats both.
- The plural strings depend on the ICU data of the pinned Node (ADR-020 Consequences).

Follow-up: N2 and N3 are optional and can go into the next story that adds a plural.
