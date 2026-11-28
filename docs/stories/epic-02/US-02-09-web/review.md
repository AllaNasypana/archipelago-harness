---
artifact_type: review
story: US-02-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T17:56:29Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/implementation.md, version: 1 }
verdict: PASS
---

# US-02-09-web — Review

## Verdict

PASS. Every check passes, AC-1 to AC-5 are covered by passing component and unit tests, and the diff matches spec v3 and plan v1. Manual check M1 (360 px) is still to be made at HUMAN_ACCEPTANCE.

## Checks

Run from the repo root, base `1e21075`, working tree as left by IMPLEMENTATION.

| Command                                          | Exit | Result                                                                                                                                                                            |
| ------------------------------------------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres and mailpit healthy                                                                                                                                                      |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | client generated (7.10.1)                                                                                                                                                         |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | client generated (7.10.1)                                                                                                                                                         |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                                                                                                      |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 82 test files passed; web 274 test files passed; web lint 0 errors and 2 warnings, both in untouched files (`edit-project.spec.tsx:36`, `priority-field.tsx:37`) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 12 files, 257 tests passed                                                                                                                                                        |

Test file hashes: `project-table-fallback.spec.tsx` and `messages.spec.ts` match `tests.md`. `project-table.spec.tsx` differs. I reverted only the listed repair in a copy: I put back `readonly (typeof projects)[number][]` and removed the `ProjectSummary` type import. The copy hashes to `65aa8105…30aa`, the `tests.md` value. So the repair is type-only and no expectation changed.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                       | Passing                   |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| AC-1 | `project-table.spec.tsx`: count line in every Name cell; line outside the link and after the name row; line after the Archived badge (All); Goals `th`/`td` `hidden`                                                                                                                                                       | yes                       |
| AC-2 | `project-table.spec.tsx`: Goals `th`/`td` `sm:table-cell` with `0`; line `sm:hidden`                                                                                                                                                                                                                                       | yes                       |
| AC-3 | `project-table.spec.tsx`: 100-character unbroken name has `wrap-anywhere`, not `break-words`, and Edit is still rendered. `project-table-fallback.spec.tsx`: `sm:hidden` bar under the name bar; Goals skeleton cell `hidden sm:table-cell`; name bar widths are percentages below `sm` and the delivered widths from `sm` | yes (layout: M1 not made) |
| AC-4 | `project-table.spec.tsx`: link accessible name equals the Project name; the line is a text `<p>` outside the link                                                                                                                                                                                                          | yes                       |
| AC-5 | `project-table.spec.tsx`: en `Goals: 0`, uk `Цілі: 0`; `messages.spec.ts`: key in the list, en/uk parity                                                                                                                                                                                                                   | yes                       |

## Findings

| #   | Severity     | Part        | File:line                                                                             | Finding                                                                                                                                                                                                                                                                                                                          | Fix                                             |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| F1  | non-blocking | Correctness | `tests.md` M1                                                                         | Manual check M1 has no evidence (no browser tool). jsdom cannot see Tailwind breakpoints or check horizontal scroll at 360 px. Class assertions cover AC-1 to AC-3.                                                                                                                                                              | The human makes M1 (For the human).             |
| F2  | non-blocking | Patterns    | `project-table-frame.tsx:24`, `project-table.tsx:48`, `project-table-fallback.tsx:23` | web-patterns §9: the pair `hidden sm:table-cell` appears in three files. I do not count it as a copied class set. The full class lists of the three cells differ, and the pair states the column's breakpoint once per cell in the one table that shares `ProjectTableFrame`, like the existing `hidden sm:inline-flex` on View. | None. Revisit if a second table hides a column. |

Also checked, with no finding:

- `group` on `<tr>`: `PriorityBadge`, `ButtonLink`/`buttonVariants`, `.badge` and `.link` use no `group-*` variant, so row hover restyles only the count line. The only `group-has-*` is `field-focus`, which is not used in this row.
- Hover contrast: the pair `foreground` on `muted` is already asserted at 4.5 in `theme.spec.ts:99`, and `muted-foreground` on `card` at 4.5 in `theme.spec.ts:104`.
- `wrap-anywhere` exists in the installed Tailwind (`tailwindcss/dist/lib.mjs`).
- No Next.js API was added.
- Boundaries and security: presentation only. No BFF call, data access, token, cookie or logging change. The spec imports `ProjectSummary` as a type only, so the `server-only` module is erased at runtime, as `project-table.tsx` already does.
- §8: the components stay UI-only, and no new type or file was added.
- §10: one key in both files with real `uk` text, filled by `formatMessage`, with no plural form.
- Scope: 8 files, all in `apps/web/src/features/{projects/components,i18n}`, and nothing outside the web layer.

## Promote

- **P1** goes in `apps/web/docs/patterns/09-styles.md`, as a bullet after the `.skeleton` sentence (last bullet). EPIC-03's Goals and any other table of user-authored names hit the same 360 px overflow. Text:

  > A user-authored name in an auto-layout table cell uses `wrap-anywhere` (not `break-words`, which leaves the min-content width at the longest word), so an unbroken name wraps instead of widening the table at 360 px (NFR-006). Skeleton bars in a shrinking cell use percentage widths below `sm` (`w-3/4 sm:w-40`). A fixed width sets the column's min-content. (US-02-09-web)

  No index entry: §9 already exists, and its "In one line" summary still holds.

## For the human

**Before accepting.** Make M1 (`tests.md`) and keep a screenshot per case:

1. Create one Project named with 100 characters and no spaces, and one with a long name with spaces. Archive one Project.
2. Set DevTools to 360 px wide. Open `/en/projects` with the Active, then Archived, then All filter. Then throttle the network and reload to see the loading state.
   - The page and the table do not scroll sideways.
   - Edit is fully visible.
   - The unbroken name wraps inside the Name cell.
   - There is no Goals column.
   - `Goals: 0` shows under the name, and under the Archived badge in All.
   - In loading, each skeleton row shows a small second bar, and the Actions bar is fully visible with no card clipping.
3. Repeat step 2 in `/uk/projects`. The line reads `Цілі: 0`.
4. At 1024 px in both locales: the Goals column shows `0`, there is no count line, and the skeleton looks as delivered.

Then:

- **Look at.** `project-table.tsx` lines 31–48: `group` on the row, `wrap-anywhere`, and the `<p>` outside the `Link`. `project-table-fallback.tsx` `ROW_WIDTHS`.
- **Residual risk.** From `sm`, a long unbroken name now wraps instead of overflowing. This is an intended visual change, and names with spaces are unaffected.
- **Follow-up.** EPIC-03 replaces the literal `0` in `project-table.tsx` (`goalsCount` call and Goals `td`) with the real count (PRJ-AC-012). The `Goals: {count}` / `Цілі: {count}` copy is free of plural forms and stays as it is.
