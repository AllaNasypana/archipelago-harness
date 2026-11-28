---
artifact_type: context
story: US-02-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T17:35:35Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 3c1f6cc695c6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 1e21075cfe8c }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 0d5fa89999ae }
---

# US-02-09-web — Context

## Story in one line

Presentation-only change of the delivered Projects table (US-02-02-web): below 640 px (`sm`) the
Goals column (header and cell) disappears and the count (`0` until EPIC-03, D-02-01 b) becomes a
small muted text line under the Project name, in the table and in its loading skeleton, so the
list fits 360 px; from `sm` up nothing changes. No BFF, query, api or route change.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-013

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-044

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-002

> | PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. Below 640 px the Goals Count has no column of its own: it is shown under the Project name. |

#### PRJ-AC-009

> - **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions. Below 640 px the Goals Count is shown under the Project name instead of in its own column, and the table fits the screen without horizontal scroll down to 360 px (NFR-006).

#### PRJ-AC-012 (deferred to EPIC-03 by D-02-01)

> - **PRJ-AC-012:** Goals Count includes archived Goals.

#### PRJ-AC-015

> - **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/stories/epic-02/decisions.md

#### D-02-01 — Decision

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

### docs/design/README.md

#### Mockups are illustrative

> sample names, numbers, dates, IDs and domains in mockups are illustrative.

#### Foundations — Badges

> The label carries the meaning, never the color alone.

#### Foundations — Messages (Loading)

> a state block (icon, title, text, optional action) replaces the content for Empty, load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### EPIC-02 — List

> - **List.** Columns: Name, Priority, Goals, Actions (PRJ-BR-002). Below `sm` (640 px) the Goals
>   column is hidden and the count is a small muted line under the Name ("3 goals"), so the table
>   fits 360 px (owner, 2026-11-28; no mockup, this correction wins). The Name is the link to
>   Details. Actions are View (always; hidden below `sm`, where the Name link is the way in) and
>   Edit (Active rows only); Archive and Restore stay on Details (UF-04, UF-06). In the All filter
>   an Archived row has the Archived badge. No filter counts, no sort control, no "N projects"
>   footer.

#### EPIC-02 — Goals (D-02-01, option b)

> - **Goals (D-02-01, option b).** The Goals column shows `0` and Details has a Goals section with
>   "No goals yet" until EPIC-03 delivers Goals, the real count (PRJ-BR-012) and Create Goal.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

#### Decision 3 — Playwright

> 3. **Playwright** for a few end-to-end journeys (sign in, add a Contribution, finalize a week).
>    Added by the first story that delivers such a journey, not before.

## Existing code

| What                                                                                                                                                                       | Where                                                                                                                    | Use                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `ProjectTable` (Server Component; Name cell = `Link` + optional Archived badge in a `flex-wrap` span; Goals `td` `numeric` with literal `0`; View `hidden sm:inline-flex`) | `apps/web/src/features/projects/components/project-table.tsx`                                                            | change: Goals `td` hidden below `sm`; count line added in the Name cell, outside the `Link`, after the badge span |
| `ProjectTableFrame` (card + `<table>` + header row), shared by the table and the fallback                                                                                  | `…/components/project-table-frame.tsx`                                                                                   | change once: the Goals `th` hidden below `sm`; each `td` is changed separately in its caller                      |
| `ProjectTableFallback` (`'use client'`, 3 skeleton rows, `aria-busy`, sr-only `common.loading` status)                                                                     | `…/components/project-table-fallback.tsx`; used by `app/[locale]/(protected)/projects/page.tsx` as `<Suspense fallback>` | change: Goals skeleton `td` hidden below `sm` (AC-3); optional count-line skeleton (Q2)                           |
| `ProjectListGate` → `ProjectTable` for every filter (Active / Archived / All)                                                                                              | `…/components/project-list-gate.tsx`                                                                                     | unchanged; all filters reach the one table                                                                        |
| Specs: `project-table.spec.tsx` (headers en/uk in order, Goals `0` per row, `not.toHaveClass('hidden')` precedent), `project-table-fallback.spec.tsx`                      | `…/components/`                                                                                                          | extend; existing header and cell assertions stay valid (headers stay in the DOM)                                  |
| Messages `projects.list.columns.goals` = "Goals" / "Цілі"; no count-line key yet                                                                                           | `apps/web/src/features/i18n/messages/en.json`, `uk.json`                                                                 | add one key in both files (§10); `messages.spec.ts` parity + key list                                             |
| `formatMessage(template, values)` — `{name}` placeholders, `String(value)`, no `Intl`, no plurals                                                                          | `@/features/i18n` (`utils/format-message.ts`)                                                                            | fill `{count}`                                                                                                    |
| `ProjectSummary` = `id, name, description, priority, status` (no Goal count field)                                                                                         | `apps/web/src/lib/api/get-project.ts`                                                                                    | unchanged; the count is the literal `0` (D-02-01)                                                                 |
| Tokens / classes: `text-muted-foreground`, `text-xs`, `.skeleton`, `numeric`, Tailwind `sm:` / `hidden` / `sm:table-cell`                                                  | `apps/web/src/styles/*.css`, Tailwind                                                                                    | reuse; no new style home unless a class set repeats (§9)                                                          |

## Answered by the repository

| #   | Question                                            | Answer                                                                                                                                                                                                                    | Source                                             |
| --- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| R1  | What value does the count line show?                | Always `0` in EPIC-02; no data source, no BFF/api change; EPIC-03 supplies the real count incl. archived Goals                                                                                                            | D-02-01, PRJ-AC-012, story Notes                   |
| R2  | Breakpoint                                          | `sm` = 640 px: below it no Goals `th`/`td` and the line shows; from `sm` the column shows and the line does not                                                                                                           | PRJ-BR-002, PRJ-AC-009, README List                |
| R3  | Is there a mockup for the narrow layout?            | No; the README correction wins; wide layout = mockup 01 as delivered                                                                                                                                                      | README List, mobile gate                           |
| R4  | Row actions below `sm`                              | Unchanged: View hidden, Edit on Active rows; Name link is the way in                                                                                                                                                      | README List, story Notes                           |
| R5  | Line placement with the Archived badge (All filter) | Under the name / badge line, inside the Name cell, outside the `Link`, so the link's accessible name stays the Project name                                                                                               | story AC-1, AC-4                                   |
| R6  | Meaning by text, not color                          | The line is text; muted color is decoration only                                                                                                                                                                          | NFR-005, Foundations Badges                        |
| R7  | How the breakpoint is tested                        | jsdom applies no Tailwind, so `toBeVisible` cannot see `sm:`; components are queried by role and name, and the responsive part is a class assertion (precedent: `not.toHaveClass('hidden')` in `project-table.spec.tsx`)  | ADR-001 Decision 2, `project-table.spec.tsx`       |
| R8  | How "no horizontal scroll at 360 px" is checked     | Manual check (no Playwright yet; no journey of this story adds it): 360 px, Active / Archived / All / Loading, long names, `en` + `uk`, screenshots; `not met` until made at HUMAN_ACCEPTANCE (precedent US-02-02-web M2) | ADR-001 Decision 3, stage contract "Manual checks" |
| R9  | Copy rules                                          | One new key in `en.json` and `uk.json` with real `uk` text; `{count}` via `formatMessage`; `uk` texts avoid plural forms                                                                                                  | web-patterns §10, BR-032                           |
| R10 | Server vs client                                    | `ProjectTable` stays a Server Component (`getMessages`), the fallback a Client Component (`useI18n`); no new hook or state                                                                                                | web-patterns §8, current files                     |

## Questions for the human

### Q1 [copy] — blocking

- **Question:** Text of the count line in `en` and `uk`. The count is `0` throughout EPIC-02;
  the i18n layer has no plurals (web-patterns §10), and `uk` needs one/few/many forms ("1 ціль",
  "2 цілі", "5 цілей").
  - (a) `{count} goals` / `{count} цілей` — the README shape ("3 goals"); correct for `0` (and
    `uk` 5–20), wrong for `en` 1 and `uk` 1–4, so EPIC-03 must replace it with plural forms.
  - (b) Plural-free label form `Goals: {count}` / `Цілі: {count}` — correct for every count,
    matches the column header, no ADR, survives EPIC-03 unchanged; differs from the README's
    illustrative "3 goals" shape.
  - (c) Real plural forms now — needs a plural-formatting ADR first (web-patterns §10 "Not
    decided yet"), which blocks this story.
- **Why it matters:** the message key and its shape, the en/uk test vectors, and whether EPIC-03
  must revisit the string; (c) stops the story until an ADR is accepted.
- **Recommended:** (b). It reads with its Project for a screen reader (AC-4) as a labelled value,
  stays short in `uk` (FR-044, no clipping at 360 px), and needs neither an ADR nor a later rewrite.

### Q2 [states] — non-blocking

- **Question:** Below `sm`, does each skeleton row also get a short second bar under the name bar
  (mirroring the count line), or only lose its Goals cell?
- **Why it matters:** AC-3 requires the skeleton to follow the table's columns; a second bar also
  keeps the row height of the loaded table, so the swap from skeleton to rows does not jump.
- **Recommended:** yes — one small `.skeleton` bar under the name bar, shown only below `sm`;
  the Goals skeleton cell hidden below `sm` like the table's.

## Needs an ADR

None — unless Q1 picks (c): locale-aware plural formatting is undecided (web-patterns §10) and
would block the story until an ADR is accepted.

## Drift

- README EPIC-02 List example "3 goals" vs D-02-01 `0`: not a conflict — mockup and README sample
  numbers are illustrative; the value is `0` (D-02-01).
- Root `AGENTS.md` §5 says no project-wide convention is open, while web-patterns §10 lists plural
  formatting as "Not decided yet"; it matters only for Q1 (c).

## Mockups (web)

- `docs/design/mockups/epic-02-projects/01-projects-list.html` — states Active, Archived, All,
  Loading: the wide (`sm`+) table this story must keep as delivered (column widths, Goals `0`,
  skeleton rows). It draws no narrow layout; below `sm` follow the README EPIC-02 List correction.
  Resize to 360 px to compare.
