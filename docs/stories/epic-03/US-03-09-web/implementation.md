---
artifact_type: implementation_report
story: US-03-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T10:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
---

# US-03-09-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `features/i18n/types.ts` | `PluralMessage` (already stubbed, kept) | AC-2 |
| `features/i18n/utils/format-number.ts` | `formatInteger` | AC-1 |
| `features/i18n/utils/format-plural.ts` | stub replaced: `Intl.PluralRules` category, `other` fallback, `{count}` via `formatInteger` | AC-2 |
| `features/i18n/utils/messages.ts` | `isPluralMessage`; `merge` keeps the override's non-empty categories (no non-empty `other` → base); `messageKeys` treats a plural as one leaf | AC-2 |
| `features/i18n/index.ts` | exports `formatPlural`, `formatInteger`, `PluralMessage` | AC-1, 2 |
| `features/i18n/messages/en.json`, `uk.json` | `projects.list.goalsCount` → plural object | AC-2 |
| `lib/api/count-goals.ts` | stub replaced: `GET /api/v1/goals/counts`, session codes expected, body guard, never throws | AC-1, 3 |
| `features/projects/utils/require-goal-counts.ts` | stub replaced: cached read → `Map`, redirect on session end, else `null` | AC-1, 3 |
| `features/projects/components/project-list-gate.tsx` | `Promise.all` of both reads; Projects `null` → Error, `[]` → Empty, counts `null` → Error | AC-1, 3 |
| `features/projects/components/project-table.tsx` | `goalCounts` prop; cell `formatInteger`, mobile line `formatPlural`; classes and DOM unchanged | AC-1, 2, 4 |

All stubs of `tests.md` are removed. No Next.js API or convention used, so no Next.js doc is cited.

## Deviations from the plan

None.

## Green run

Repository root, `apps/web`:

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0, 382 files, 6552 passed, 0 failed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 3 warnings (pre-existing unused `_goal`/`_project` in other specs) |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `prettier --check` on changed files | clean |

Red run was 85 failing; all now pass, including `intl-scan` and `server-only` specs.

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `features/projects/components/project-list-gate.spec.tsx` | line 72: `element?.props.goalCounts` → `(element?.props as { goalCounts: unknown }).goalCounts` | `tsc` TS18046 (`props` is `unknown`); expectation (the same Map is passed) is unchanged. The file hash in `tests.md` therefore differs for this file only. |

## Notes for review

- Manual check (320 px and ≥ 640 px, `/en` and `/uk`, three filters) not performed: no browser; stays `not met` for the human at acceptance. Automated tests cover the same ACs.
- Spec Open points carried to acceptance: promote the plural rule into `10-localization.md`.
- `uk` category missing at format time falls back to `other`; the parity spec guards shipped messages.
