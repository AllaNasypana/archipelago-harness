---
artifact_type: clarification
story: US-00-15-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-30T12:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
---

# US-00-15-web — Clarification

## Questions

### Q1 [design] — How is the table named? (blocking)

- **Status:** answered
- **Question:** README → Tables allows a visually hidden `caption` or `aria-labelledby` the page
  title. Which one does the Projects table use?
- **Why it matters:** A caption needs new `en`/`uk` keys and an `sr-only` element; `aria-labelledby`
  points the frame at `PROJECT_TITLE_ID` and adds no strings. The Goals table (US-03-04-web)
  follows the same choice; on Project Details a table may need its section title instead.
- **Recommended:** `aria-labelledby="project-title"`; promote as "label the table by the heading
  of the page or section that shows it".
- **Answer:** "aria-labelledby (Recommended)"
- **Decision:** The table is named with `aria-labelledby="project-title"` (`PROJECT_TITLE_ID`); no caption, no new strings. Epic-wide → D-03-08.

### Q2 [a11y] — What counts as an "inert" page?

- **Status:** answered
- **Question:** Radix sets `aria-hidden` outside the dialog, traps and loops the focus and blocks
  pointer events, but sets no HTML `inert`. Is that enough for "the page behind is inert"?
- **Why it matters:** Yes → tests only. No → `ConfirmDialog` sets `inert` on the app root,
  changing every dialog.
- **Recommended:** Accept the Radix behaviour and test it.
- **Answer:** "Radix is enough (Recommended)"
- **Decision:** No `inert` attribute; tests assert outside content `aria-hidden`, Tab/Shift+Tab stay inside and wrap, outside controls cannot be focused. Epic-wide → D-03-08.

### Q3 [states] — The loading table

- **Status:** answered
- **Question:** Does the loading fallback table get the same name, and row headers?
- **Why it matters:** The fallback shares the frame; its skeleton cells name no item.
- **Recommended:** Same name through the shared frame; skeleton cells stay `td`.
- **Answer:** "Same name, td cells (Recommended)"
- **Decision:** The loading fallback gets the same name through `ProjectTableFrame`; skeleton cells stay `td`.

### Q4 [a11y] — Dialog action order below `sm`

- **Status:** answered
- **Question:** `ConfirmDialog` stacks actions `flex-col-reverse` below `sm` (as the mockup draws),
  so on a phone Cancel is drawn under the confirm action but comes first in Tab order. Keep as
  drawn, or align with forms (Cancel above)?
- **Why it matters:** Aligning changes `ConfirmDialog`, every confirmation, the Goal dialogs and
  the shared mockup.
- **Recommended:** Keep as drawn in this story; alignment would be a separate change with the
  mockup updated first.
- **Answer:** "Keep as drawn (Recommended)"
- **Decision:** `ConfirmDialog` action order is unchanged; alignment with forms is out of scope.

## Decisions

- D-03-08 (Q1, Q2): tables are named by `aria-labelledby` the page/section heading; Radix modal
  behaviour counts as an inert page — recorded in the epic's decisions.md.
- C1 (Q3): the loading table shares the name through the frame; skeleton cells stay `td`.
- C2 (Q4): `ConfirmDialog` action order stays as drawn.

## Assumptions

- None.

## Out of scope

- Changing the `ConfirmDialog` action order below `sm` (Q4).
- An HTML `inert` attribute on the app root (Q2).
- The Goals table, the Goal dialogs, the browser pass (US-00-18-ops), the 320 px pass
  (US-00-16-web), dialog forms (R8), Playwright (R5).

## Needs an ADR

- None.

## Spec checklist

- `ProjectTableFrame`: `aria-labelledby={PROJECT_TITLE_ID}`; `thead` `th scope="col"` kept.
- `ProjectTable`: name cell becomes `th scope="row"` with left alignment and normal weight
  preserved; Goals `td` keeps `hidden sm:table-cell`; no `display` override on table elements.
- `ProjectTableFallback`: named via the frame; skeleton cells stay `td`.
- Table specs: accessible name "Projects"/"Проєкти", `columnheader`s, `rowheader` = Project name,
  updated cell indexes; Tab order name → View → Edit; no row click / arrow-key handlers.
- Dialog specs (Archive, Unsaved Changes): Tab and Shift+Tab wrap inside the dialog; outside
  content `aria-hidden`; an outside control cannot receive focus. Existing AC-3–AC-5 tests (R1–R3)
  are referenced, not duplicated.
- Code change in a dialog only if a new test fails.
- Promotion text for `09a-interactive-elements.md` (table naming + dialog-focus test rule).

## Story changes

- AC-1 changed to: Given the Projects List (and its loading state), then the table is named by
  `aria-labelledby` the page title ("Projects" / "Проєкти"), has column headers, and the
  Project's name cell is the row header; the table elements keep their table display at every
  width, including the narrow layout where the Goals value is a muted line under the name.
  _(NFR-005 D39; D-03-08; design README → Foundations "Tables")_
- AC-3 and AC-5: "the page behind it cannot be reached" / "the page inert" means content outside
  the dialog is `aria-hidden`, Tab and Shift+Tab wrap inside it, and no outside control can take
  the focus (D-03-08).
- The line "Strings: `en` + `uk` for the table name if a caption is used." is replaced by
  "Strings: none (the table reuses the page heading)."
