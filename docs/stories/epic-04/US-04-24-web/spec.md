---
artifact_type: specification
story: US-04-24-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T15:55:46Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-11T15:55:17Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-04-24-web — Show the Project read-only in Edit and in Add from Goal Details

## Summary

Edit Contribution and Add Contribution opened from Goal Details show the Goal's Project as its
own read-only field, labelled "Project" / "Проєкт", directly above the fixed Goal — where Add from
the Contributions List has its Project select (D-04-32 items 4–5). The fixed Goal box then shows
the Goal name only (C1). View-only change in `features/contributions`: the Project is already in
state, never sent and never editable (epic §2).

## Acceptance criteria

- **AC-1** Given Edit Contribution, then a read-only group named "Project" shows the
  Contribution's Project name ("Health Plan") directly above the Goal group, has no combobox,
  textbox or button inside and is no Tab stop; the Goal group shows the Goal name ("Run 5k") and
  not the Project name; Save sends exactly the keys `date`, `durationMinutes`, `note`, `version`
  — no Project key or name. _(D-04-32 item 4, CON-AC-23, CON-AC-24, FR-024, epic §2, C1, R2)_
- **AC-2** Given Add Contribution opened from Goal Details, then a read-only group named "Project"
  shows that Goal's Project name directly above the Goal group, with no combobox inside; the Goal
  group shows the Goal name ("Run") and not the Project name; Save sends exactly the keys
  `goalId`, `date`, `durationMinutes`, `note`, `requestId` — no Project key or name.
  _(D-04-32 item 5, CF-02, FR-022, epic §6 from Goal Details, C1, R2)_
- **AC-3** Given either dialog in `en` and in `uk`, then the Project field has the visible label
  "Project" / "Проєкт" that names its `role="group"` box, as the Goal label names the Goal box;
  the box holds a decorative `Layers` icon (`aria-hidden`) and no hint. _(BR-032, NFR-005, C2,
  C3, R4)_
- **AC-4** Given either dialog, then the first focus (Edit: Date; Goal Details: Hours), the Tab
  order (Goal Details: Close, Date, Hours, …; Edit: Shift+Tab from Date reaches Close) and Enter
  behaviour are as delivered — the Project box takes no focus; closing by Esc with no edit asks
  no Unsaved Changes question. _(D-04-05, NFR-005 Forms, FR-051, FR-050, R5, R6)_
- **AC-5** Given a 320 px viewport, then both dialogs show the Project field without horizontal
  page scroll, a long Project name wrapping inside the box. _(NFR-006, epic mobile gate, R8)_
  Proven by `wrap-anywhere` in markup and the manual check (Tests).

## Out of scope

- The Project select of Add from the Contributions List and its rules (US-04-23-web; D-04-32
  items 1–3; D-04-41, whose "a chosen Project alone is a changed value" applies to that select
  only, R6).
- Moving a Contribution to another Goal or Project (epic §1, CON-AC-24).
- Any api, BFF route, OpenAPI, save body, Zod schema or ADR-004 vector change (R2).
- Edit's locked, blocked, stale and Completed states, and which Goals offer Add on Goal Details:
  as delivered; the Project field shows the name only, no badge (R7).
- Redrawing mockups 07 and 10 and the design README for the Project field (backlog → Open
  questions; stories never write `docs/design/`).
- The real-browser keyboard re-run of both dialogs: US-04-26-ops (D-04-36 item 3).
- FR-049 / success path, day-total warning, cross-week line: unchanged.

## Design — web

### Route

None. No `app/` file, route handler, Next.js API, file convention or config flag is added or
changed, so no Next.js doc is cited.

### Components

Feature `features/contributions` (pattern 08).

- `components/contribution-form-view/index.tsx` (UI, the only code file that changes): when
  `fixedGoal` is set, before the fixed-Goal block, render the read-only Project inline:
  - wrapper `div.flex.flex-col.gap-2` (as the Goal block);
  - `<p id={projectLabelId} className="text-sm font-medium">{texts.project}</p>` (`useId`);
  - `div role="group" aria-labelledby={projectLabelId}` with
    `readonly-field min-h-10 items-start`; no `tabIndex`, no ref, no `focus-ring`, no
    `aria-describedby` (it never carries a hint or an error, C3, R5);
  - inside: `Layers` (`lucide-react`) `aria-hidden="true"` with the `Target` icon's classes
    `mt-0.5 size-4 shrink-0`, then `<span className="wrap-anywhere">{fixedGoal.projectName}</span>`.
- Same file, fixed-Goal box: the muted `fixedGoal.projectName` span is removed; the box keeps the
  `Target` icon and `<span className="wrap-anywhere">{fixedGoal.name}</span>` (the inner
  `flex-col` wrapper may go with it). Ref, `tabIndex={-1}`, `focus-ring`, hint and error unchanged.
- Not extracted (checklist R9): the markup is one label and one box; pattern 9 → `.readonly-field`
  has each caller add its own `min-h-10`, alignment and focus classes, so inline follows the
  pattern and needs no new file. No `components/ui` primitive; `GoalProjectText` of
  `features/goals` is a visual precedent only (not exported).

No change to `types.ts` (`FixedGoal.projectName` stays, now read by the Project box), to
`hooks/use-contribution-form.ts` (l. 196 already withholds `projects` with `fixedGoal`),
`hooks/use-edit-contribution-form.ts`, `utils/to-goal-contribution-form.ts` or
`goal-contribution-dialog.tsx`: both dialogs already pass `fixedGoal` with `projectName` (R1).

### Form

The Project is not a form value: `ContributionFormInput`, `contributionFormSchema`, the Edit
schema, `FIELD_FOCUS_TARGET`, `hasChanges` and both save bodies are unchanged (R2, R6). No Zod
rule, no shared vectors.

### UI states

| State                           | Project field                                    |
| ------------------------------- | ------------------------------------------------ |
| Edit default / filled           | Contribution's Project name; Goal box name only  |
| Edit locked / stale / Completed | Same box, unchanged; outside the locked fieldset |
| Edit after a stale reload       | Project name of the reloaded row                 |
| Goal Details Add (any state)    | The Goal's Project name; Goal box name only      |
| Goal error (Goal Details)       | Unchanged; error stays under Goal, focus to Goal |
| Saving                          | Unchanged (static text)                          |
| Add from the list               | Not rendered (the select of US-04-23-web)        |

### Design

- Mockups `10-edit-contribution.html` state Default (also Completed goal, No longer editable,
  Changed elsewhere) and `07-goal-details.html` state Add Contribution (goal preselected); `06`
  Default for the place above Goal.
- Override (D-04-32, C1): mockups 07 and 10 draw the muted Project line inside the Goal box and
  no Project field; the Project moves to its own field and the Goal box shows the name only.
  README → EPIC-04 → From Goal Details / Edit ("the Goal is text that cannot be changed") still
  hold for the Goal.
- Form dialog (D-04-05, README → Form dialog / Dialogs / Mobile): `max-w-lg`, one column, 16 px
  padding below 360 px — unchanged. Light theme, `bg-muted` surface (NFR-007); no new token or
  class (pattern 9 → `.readonly-field`).

### Strings

No new key. Reused: `contributions.form.project` "Project" / "Проєкт" (US-04-23-web; already in
`EXPECTED` of `features/i18n/messages/contribution-form-strings.spec.ts`). The Project name is
user-authored and never translated (BR-032, epic localization gate).

### BFF and data

No BFF call, read or route change. Data: Edit `row.project.name`, Goal Details
`goal.project.name`, both via `FixedGoal.projectName` (R1). Api errors and session ending: as
delivered.

### Accessibility

- Name: the visible label names the group through `aria-labelledby` (WCAG 1.3.1/4.1.2, NFR-005).
- Keyboard: not focusable, so no Tab stop, no Enter stop (`nextFormField` skips non-fields,
  pattern 10a), not the first focus (D-04-05); focus trap and return unchanged (README Dialogs).
- Not colour alone: the field is identified by its label text, the icon is decorative.
- 320 px: `wrap-anywhere` on the name, box full width of the column (NFR-006, pattern 9).

### Tests (for PLANNING / TEST_FIRST)

Levels per ADR-001: the dialogs by role and accessible name through the existing harnesses.

Changed expectations (moved, not loosened, C1) — each keeps its Goal-name assertion, adds
`not.toHaveTextContent('Health Plan')` on the Goal box, and asserts "Health Plan" in the group
named "Project" / "Проєкт":

- `components/contribution-form/contribution-form-fixed.spec.tsx` l. 52–66, "shows the Goal and
  its Project as %s text…" → renamed for the two fields (`en` and `uk`).
- `components/contribution-edit-gate/edit-contribution-dialog.spec.tsx` l. 66–77, "shows the Goal
  and its Project as text…" → renamed likewise.
- `hooks/use-contribution-form-fixed.spec.tsx` l. 93–104, "keeps the opening Goal and today when a
  re-read gives no form data": the Project group keeps "Health Plan" after `reread(null)`.

Fixture changes: `src/test/goal-contribution-harness.tsx` and `src/test/edit-contribution-harness.tsx`
gain a `fixedProject` / `projectBox` helper (`getByRole('group', { name: 'Project' | 'Проєкт' })`);
the doc comments of `fixedGoalBox` and `fixedGoal` drop "and its Project". The existing helpers
query the Goal group by name, so the new group does not disturb them.

New cases (both dialogs unless named): Project group present with its name, before the Goal group
in document order (AC-1, AC-2); `en` and `uk` label (AC-3); `Layers` `svg` `aria-hidden`, no
`tabindex`, no combobox/textbox/button inside, no hint text (AC-1, AC-3). Sent body, as
US-04-23-web `contribution-form/index.spec.tsx` l. 787 does it — the sorted key set `toEqual` the
list and `JSON.stringify(body)` does `not.toContain('Health Plan')`:

- Goal Details, in `contribution-form-fixed.spec.tsx`: keys `date`, `durationMinutes`, `goalId`,
  `note`, `requestId` (AC-2; the l. 131 case uses `toMatchObject` and proves no absence).
- Edit, in `edit-contribution-dialog.spec.tsx` (`patchBody` of the Edit harness): keys `date`,
  `durationMinutes`, `note`, `version` (AC-1).

Stay green unchanged, the evidence for AC-4 and R5/R6 (the Project box sits between Close and
Date in DOM order in both dialogs):

- Goal Details, `contribution-form-fixed.spec.tsx`: l. 75 "puts the initial focus on Hours…",
  l. 82 "tabs Close, Date, Hours, Minutes, Note, Cancel, Add Contribution…", l. 101 Tab wrap,
  l. 112 modal.
- Edit, `edit-contribution-dialog.spec.tsx`: l. 79 "starts the focus on the Date field"; l. 320
  "wraps Tab and Shift+Tab inside the dialog" — Shift+Tab from Date lands on Close, so neither
  the Project nor the Goal box is a Tab stop.
- Esc with no edit asks nothing: `hooks/use-edit-contribution-form.spec.tsx` l. 530 (Edit),
  `hooks/use-contribution-form-fixed.spec.tsx` l. 44 (Goal Details).

Manual checks (R10; ADR-021 is Proposed): at 320 px, open Edit and Add from Goal Details with a
long unbroken Project name — no horizontal page scroll, the name wraps in the box (AC-5); Tab
through both dialogs in a real browser — the Project box is skipped (AC-4). Evidence: viewport
width, dialog, observation.

## Open points

- Mockups 07 and 10 and README → EPIC-04 → Form dialog / From Goal Details / Edit lack the
  Project field: already in backlog → Open questions (D-04-32).
- Promote nothing: a feature detail of the Contribution dialogs (module map row).

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | AC-1 and AC-2 state the exact key sets; Tests → New cases add an exact-key and no-"Health Plan" body check for Goal Details and for Edit, modelled on US-04-23-web `index.spec.tsx` l. 787. |
| F2 | AC-4 gives each dialog its own first focus and Tab evidence; Stay green names the real cases per file (Edit l. 79 and the l. 320 wrap; "tabs Close, Date, Hours…" for Goal Details only). |
| F3 | Line range corrected to l. 52–66 (the `it.each` starts at l. 52 in the file). |
