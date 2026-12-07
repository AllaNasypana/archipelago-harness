---
artifact_type: test_report
story: US-03-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T08:49:23Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
---

# US-03-09-web — Tests

## Tests

Paths under `apps/web/src/`. "New" = new file; "changed" = existing spec updated for the copy change and the new read (plan item 11).

| AC | Test file | Test name (group) | Level |
| --- | --- | --- | --- |
| AC-1 | `features/i18n/utils/format-number.spec.ts` (changed) | `formatInteger`: 0, 7, 1234 en/uk grouping | unit |
| AC-1, 3 | `lib/api/count-goals.spec.ts` (new) | token failure; GET path, Bearer, no-store, 5000 ms; items mapped; empty; 401 session codes; 500/403/429/400 → unexpected; 11 bad bodies; non-JSON; fetch rejects; logs nothing | unit |
| AC-1, 3 | `features/projects/utils/require-goal-counts.spec.ts` (new) | Map by `projectId`; empty Map; session redirect propagates; other failure → `null`; one read per render | unit |
| AC-1, 3 | `features/projects/components/project-list-gate.spec.tsx` (changed) | counts read once with locale; Map passed to table in every view; counts `null` with rows → Error; `[]` + counts `null` → Empty (C1); Projects `null` → Error; counts session redirect with `[]` propagates (F1) | component |
| AC-1, 2, 4 | `features/projects/components/project-table.spec.tsx` (changed) | "real Goals counts": cell + line per count, absent → 0, unknown id ignored, archived keeps count, uk forms, 1,234, classes kept; existing line tests now expect "0 goals" / "0 цілей" | component |
| AC-2 | `features/i18n/utils/format-plural.spec.ts` (new) | en and uk vectors 0, 1, 2, 5, 11, 21, 22, 100; missing category → `other`; `{count}` formatted; unknown placeholder kept | unit |
| AC-2 | `features/i18n/utils/messages.spec.ts` (changed) | `isPluralMessage` accept/reject; `merge` keeps `few`/`many`; empty/missing `other` → `en`; empty category keeps `en`; plain strings unchanged; plural is one leaf; uk renders "5 цілей"; exact categories per locale with `{count}`; same plural keys; `goalsCount` removed from the plain-string list | unit |
| AC-4 | `features/i18n/utils/intl-scan.spec.ts`, `lib/auth/server-only.spec.ts` | existing, unchanged; run in the full suite | unit |
| Manual | 320 px and ≥ 640 px, `/en` and `/uk`, Active/Archived/All, seeded Goal | no horizontal scroll (plan, non-blocking, human at acceptance) | manual, `not met` |

Manual steps: seed one Project with Goals, open `/en/projects` and `/uk/projects` in each filter at 320 px and ≥ 640 px; evidence: one screenshot per width.

## Stubs

- `apps/web/src/lib/api/count-goals.ts`: `GoalCount`, `countGoals()` throws `not implemented`.
- `apps/web/src/features/projects/utils/require-goal-counts.ts`: `requireGoalCounts(locale)` throws `not implemented`.
- `apps/web/src/features/i18n/utils/format-plural.ts`: `formatPlural(locale, messages, count)` throws `not implemented`.
- `apps/web/src/features/i18n/types.ts`: `PluralMessage` type added (plan item 1, final).

`formatInteger`, `isPluralMessage` and the `goalCounts` prop are not stubbed: a missing export fails the call.

## Red run

`pnpm exec vitest run src` in `apps/web`: exit 1, 85 failed, 6463 passed, 7 files failed; every failing file is one of the seven below, all other specs stay green.

- `count-goals.spec.ts` (24), `require-goal-counts.spec.ts` (7), `format-plural.spec.ts` (19): `not implemented` from the stubs.
- `format-number.spec.ts` (3): `formatInteger` is not a function.
- `messages.spec.ts` (17): `isPluralMessage` missing; `merge` drops `few`/`many`; `messageKeys` flattens plural; the uk plural message is still a string.
- `project-list-gate.spec.tsx` (5): table props lack `goalCounts`; counts read not called; counts `null` not an Error.
- `project-table.spec.tsx` (10): still renders "Goals: 0" and a fixed `0`, no plural line, ignores the Map.

## Green on entry

None. New tests that pass today are AC-4 guards (existing semantics and classes kept), not new behavior.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/i18n/utils/format-number.spec.ts` | `5065c0d077b58cface6c8366827ba458a345cbf0a938dc63da119eed16e7788d` |
| `apps/web/src/features/i18n/utils/format-plural.spec.ts` | `1855a82d1edf94c4d82c2f3bf3a37ee201876c91a95dba4e1069e19e097d9783` |
| `apps/web/src/features/i18n/utils/messages.spec.ts` | `de79cffd2948618114cae6e57b02c41a4dd0e755da3f0d534ce33055bb12deff` |
| `apps/web/src/features/projects/components/project-list-gate.spec.tsx` | `dd4f03f1c89096d7d3fc3e03d93c71685ce74071de42e0a1e755b3875abaee71` |
| `apps/web/src/features/projects/components/project-table.spec.tsx` | `689c0e8466777efe3f0ba1219720a76fb1e4b70d25da7df5325cd7f9e656773e` |
| `apps/web/src/features/projects/utils/require-goal-counts.spec.ts` | `b908f322c2a02d3fcce87c1f1435f95e44c187eae464daa42026b665fcd46f7a` |
| `apps/web/src/lib/api/count-goals.spec.ts` | `6ab8f82f7959411c1220672836d6c79e201845b52d9a2f3a418631901975ba92` |
