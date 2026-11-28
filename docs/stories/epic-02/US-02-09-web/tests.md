---
artifact_type: test_report
story: US-02-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T18:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-09-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-09-web/plan.md, version: 1 }
---

# US-02-09-web — Tests

## Tests

All under `apps/web/src/features/`. Breakpoints asserted by class (jsdom has no Tailwind).

| AC         | Test file                                           | Test name                                                                            | Level     |
| ---------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ | --------- |
| AC-1, AC-5 | projects/components/project-table.spec.tsx          | shows the %s count line in every Name cell (en, uk)                                  | component |
| AC-1, AC-4 | project-table.spec.tsx                              | puts the line outside the link, after the name row, and keeps the link name          | component |
| AC-1       | project-table.spec.tsx                              | puts the line after the Archived badge in the All list                               | component |
| AC-1, AC-2 | project-table.spec.tsx                              | hides the Goals header and cells below sm and shows them from sm                     | component |
| AC-1, AC-2 | project-table.spec.tsx                              | hides the count line from sm up, muted, darkening on row hover                       | component |
| AC-3       | project-table.spec.tsx                              | wraps a 100-character unbroken name inside the Name cell                             | component |
| AC-3       | projects/components/project-table-fallback.spec.tsx | draws a small bar under each name bar, hidden from sm                                | component |
| AC-3       | project-table-fallback.spec.tsx                     | hides the Goals skeleton cell below sm                                               | component |
| AC-3       | project-table-fallback.spec.tsx                     | sizes name bars by percentage below sm and keeps the delivered widths from sm        | component |
| AC-5       | i18n/utils/messages.spec.ts                         | projects.list.goalsCount is real, non-empty text in en and in uk (key added to list) | unit      |
| AC-3 (M1)  | manual, HUMAN_ACCEPTANCE                            | 360 px and 1024 px, en/uk, Active/Archived/All/loading, 100-char unspaced name       | manual    |

M1 steps: open the Projects list at 360 px and 1024 px, in `en` and `uk`, in Active, Archived, All and loading (throttle), with a 100-character name without spaces and a long name with spaces. Expect no horizontal scroll of page or table; Edit/Actions fully visible; below 640 px the count line under name and badge and no Goals column; from 640 px the Goals column and no line; skeleton Actions bar visible. Evidence: a screenshot per case. Status: `not met` (no hash).

## Stubs

None. The tests compile against existing components; the new key is read at runtime.

## Red run

`pnpm exec vitest run` on the three files in `apps/web`: exit 1, 11 failed (all new), existing tests pass.

- messages.spec `projects.list.goalsCount`: key missing (undefined).
- fallback: small bar under name missing (1 skeleton in Name cell); Goals skeleton cell lacks `hidden sm:table-cell`; name bars still fixed `w-40`/`w-56`/`w-32`.
- table (en, uk): no `Goals: 0` / `Цілі: 0` text; same reason for the link/badge/hover/muted cases (line absent).
- table Goals `th`/`td`: no `hidden sm:table-cell`.
- table long name: link lacks `wrap-anywhere` (still `break-words`).

## Green on entry

None.

## Test file hashes

| Test file                                                                 | SHA-256                                                          |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| apps/web/src/features/projects/components/project-table.spec.tsx          | 65aa81055063cbd5ee7cddc4ab8d45e6cd5fd622d88d39a31a744d36ee3530aa |
| apps/web/src/features/projects/components/project-table-fallback.spec.tsx | b06eeb0ce6820c3ff1f41c8f681ae72aa8abf6d145ddfb996e9ccfcaa57c3756 |
| apps/web/src/features/i18n/utils/messages.spec.ts                         | 38a51517230a9204a83ee7831036e708f4dc94b57120b96a828e5758db8772bf |
