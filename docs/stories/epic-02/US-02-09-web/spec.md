---
artifact_type: specification
story: US-02-09-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T17:47:51Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-28T17:42:51Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-28T17:47:19Z, from: SPEC_REVIEW, key: changes_required }
---

# US-02-09-web — Show the Goals count under the name on narrow screens

## Summary

Below 640 px (`sm`) the Projects table drops its Goals column and shows the count as a small muted
`Goals: 0` line under the Project name (and its Archived badge), in the table and in the loading
skeleton, so the list fits 360 px. From `sm` up nothing changes. Presentation only.

## Acceptance criteria

- **AC-1** Given the Projects list below `sm`, when it renders rows, then there is no Goals `th` or
  `td` and each Name cell has a count line after the name/badge line, outside the link, e.g.
  `Goals: 0`. _(PRJ-BR-002, PRJ-AC-009, D-02-01, C1)_
- **AC-2** Given `sm` or wider, then the Goals `th` and `td` (`0`) show as delivered and the count line
  is hidden. _(PRJ-BR-002, PRJ-AC-009)_
- **AC-3** Given 360 px and long names (incl. 100 characters with no spaces), in Active, Archived, All and the loading state, then neither
  page nor table scrolls horizontally; below `sm` each skeleton row has a small bar under the name
  bar and no Goals cell, and no skeleton bar is wider than its cell (skeleton Actions fully visible); from `sm` the skeleton is unchanged; an unbroken name wraps inside the Name
  cell and Actions stay fully visible. _(PRJ-AC-009, NFR-006, C2)_
- **AC-4** Given a screen reader below `sm`, then the count is real text inside the row and the Name
  link's accessible name stays the Project name. _(NFR-005)_
- **AC-5** Given `en` or `uk`, then the line reads `Goals: {count}` / `Цілі: {count}`, from one key via
  `formatMessage`. _(BR-032, FR-044, C1)_

## Out of scope

- Plural formatting (web-patterns §10 undecided) and real Goal counts incl. archived (EPIC-03, PRJ-AC-012, D-02-01).
- BFF, query, api, route change; `ProjectSummary` unchanged (count is literal `0`).
- Row-action breakpoints (View stays hidden below `sm`); empty and error states (PRJ-AC-015, delivered).
- Automated 360 px layout test (no Playwright, ADR-001 Decision 3): manual check instead.
- FR-013 order and filters: untouched. Quotes FR-013, FR-044, PRJ-AC-012/015 are met by the delivered code or deferred as above.

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                 |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | None. `app/[locale]/(protected)/projects/page.tsx` unchanged. `ProjectTable` stays a Server Component (`getMessages`), `ProjectTableFallback` a Client Component (`useI18n`); no new hook or state. No Next.js API used, so no Next doc cited.                                          |
| Components    | Feature `projects`, `components/` only (UI, file roles §8); no new file. See "Changes" below. Reuses `.skeleton`, `text-muted-foreground`, `text-xs`, `formatMessage`; Tailwind v4.3.5 utility `wrap-anywhere` (`overflow-wrap: anywhere`, `tailwindcss/dist/lib.mjs`).                 |
| Form          | None.                                                                                                                                                                                                                                                                                   |
| UI states     | Active / Archived / All: count line under name (and under the Archived badge line in All). Loading: skeleton per Changes. Empty and error: unchanged. Disabled: n/a.                                                                                                                    |
| Design        | No mockup for narrow layout; README → EPIC-02 "List" correction wins. From `sm` follows `01-projects-list.html` as delivered. The README "3 goals" is illustrative; copy is C1. No new token or class.                                                                                  |
| Strings       | New key `projects.list.goalsCount`: en `Goals: {count}`, uk `Цілі: {count}` (in `en.json` and `uk.json`, after `columns`). Add it to the key list in `i18n/utils/messages.spec.ts`.                                                                                                     |
| BFF and data  | None. `{count}` is the literal `0` (D-02-01); the call site is the single place EPIC-03 replaces.                                                                                                                                                                                       |
| Accessibility | Count is text, not color/icon alone (NFR-005); muted color is decoration. Hidden cells use `display: none`, so a screen reader below `sm` hears no empty Goals cell and the line is read once. Link stays Project-name only. Tab path unchanged (no new focusable). 360 px per NFR-006. |

### Changes

| File (`apps/web/src/features/projects/components/`) | Change                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `project-table-frame.tsx`                           | Goals `th`: `hidden sm:table-cell`, width `sm:w-24` (drop the below-`sm` `w-12`).                                                                                                                                                                                                        |
| `project-table.tsx`                                 | Name `Link`: `break-words` → `wrap-anywhere` (see Long names). Goals `td`: add `hidden sm:table-cell`. Name cell: after the flex span (outside `Link`) add a `<p>` with `mt-0.5 text-xs text-muted-foreground sm:hidden` containing `formatMessage(text.list.goalsCount, { count: 0 })`. |
| `project-table-fallback.tsx`                        | `ROW_WIDTHS` → `w-3/4 sm:w-40`, `w-full sm:w-56`, `w-1/2 sm:w-32` (see Skeleton widths). Name `td`: after the name bar add `<span className="skeleton mt-2 h-3 w-16 sm:hidden" />`. Goals `td`: add `hidden sm:table-cell`.                                                              |

### Long names (AC-3)

| Item            | Fact                                                                                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Problem         | `break-words` = `overflow-wrap: break-word`; its break points do not lower min-content width, so in the auto-layout table an unbroken 100-unit name (`create-project-schema.ts` max) widens the Name column and clips Actions. |
| Rule            | The Name `Link` uses `wrap-anywhere` (`overflow-wrap: anywhere`), whose break points count toward min-content: the Name column shrinks to the width left by Priority and Actions and the name breaks between any characters.   |
| Table layout    | Stays `auto` (no `table-fixed`): column widths `w-20` / `w-14` / `sm:w-24` keep working as delivered; Name column takes the width Goals gave up.                                                                               |
| Count line      | About 8 characters with a space, so its min-content is one short word (`Goals:` / `Цілі:`); it needs no wrap class.                                                                                                            |
| Not `break-all` | `break-all` (used for e-mail in `account-email.tsx`) splits spaced names mid-word even when they fit; `wrap-anywhere` breaks a word only when it cannot fit.                                                                   |
| Badge           | Archived badge stays on its own flex line (`flex-wrap`) when the name fills the row.                                                                                                                                           |
| From `sm`       | Same class; a long unbroken name wraps instead of overflowing (no visual change for names with spaces).                                                                                                                        |

### Skeleton widths (AC-3)

| Item       | Fact                                                                                                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Problem    | `.skeleton` is `display: block`; fixed name bars `w-40` / `w-56` (160 / 224 px) exceed the ~126 px Name content box at 360 px (326 px table − Priority 80 − skeleton Actions ~88 (`px-4` + `w-14` bar) − `px-4`), so the table grows and the card clips Actions. |
| Rule       | Below `sm` name bars use percentage widths (`w-3/4`, `w-full`, `w-1/2`): a percentage width resolves against the cell and adds no min-content, so the Name column takes only the width left. Not `max-w-full` alone (fixed width would still set min-content).   |
| From `sm`  | `sm:w-40` / `sm:w-56` / `sm:w-32`: delivered widths unchanged (C2).                                                                                                                                                                                              |
| Other bars | Count bar `w-16` (64 px), Priority `w-9`, Goals `w-4`, Actions `w-14` fit: min-content total ~264 px < 326 px; unchanged.                                                                                                                                        |

### Tests (for planning)

Per web-patterns §12 / ADR-001: roles and names, plus class assertions for the breakpoint (jsdom has no Tailwind).

- `project-table.spec.tsx`: the Name link has `wrap-anywhere`; en and uk count line text per row, found by text within the Name cell (its `textContent` now includes the line; the order test's `stringContaining` and the `0`-cell test stay valid); line is not inside the link and the link name is the Project name; line has `sm:hidden`; Goals `td` has `hidden` and `sm:table-cell`; Archived-badge row has the line after the badge; existing header/cell assertions stay valid.
- `project-table-fallback.spec.tsx`: below-`sm` bar present with `sm:hidden`; Goals skeleton cell has `hidden sm:table-cell`; each name bar has a percentage width class (`w-3/4` / `w-full` / `w-1/2`) and its `sm:w-*` delivered width, and no unprefixed fixed `w-40` / `w-56` / `w-32`; existing assertions stay valid (`ROW_WIDTHS` entries stay unique row keys).
- `messages.spec.ts`: key present and en/uk parity.

### Manual check (not met until made at HUMAN_ACCEPTANCE)

M1 (AC-3, AC-1, AC-2): at 360 px and at 1024 px, `en` and `uk`, Active / Archived / All and loading (throttle), with a 100-character name with no spaces and a long name with spaces: no horizontal scroll of page or table, Edit/Actions fully visible and the unbroken name wrapped inside the Name cell, in loading the skeleton Actions bar fully visible and no card clipping, count line visible under name and badge below `sm`, Goals column visible from `sm`. Evidence: screenshots per case.

## Open points

- Count line as `<p>` inside the `td` (not inside the flex span) so it stacks below the badge line; plan may adjust markup if the span must wrap it, keeping it outside the `Link`.
- Contrast on row hover (review F2): the count line is `muted-foreground` on `muted` (~4.4:1) while hovered, the pair the header row already uses. Plan states the pair and either accepts it with a reason or keeps the line at 4.5:1 on hover; a relied-on pair is added to `styles/theme.spec.ts`.

## Feedback addressed

| Finding       | Change                                                                                                                                                                                                                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F5 (blocking) | New "Skeleton widths" table: below `sm` name bars use percentage widths, from `sm` the delivered fixed widths (C2); Changes row for `project-table-fallback.tsx` updated; AC-3 states no bar is wider than its cell; Tests add the class assertion; M1 loading case checks the skeleton Actions bar is visible. |
| F2            | Still an Open point for the plan (hover contrast pair).                                                                                                                                                                                                                                                         |
