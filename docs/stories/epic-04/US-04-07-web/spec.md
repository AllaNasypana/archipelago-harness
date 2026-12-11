---
artifact_type: specification
story: US-04-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T17:56:40Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-07-web — Edit a Contribution from the list

## Summary

Each Contributions List row that can still change gets an Edit icon action. It opens the
Contribution form in a dialog, prefilled from the row, with the Goal as fixed text. Save Changes
sends `date`, `durationMinutes`, `note` and the row's `version` through a new BFF
`PATCH /api/contributions/[id]` to `PATCH /api/v1/contributions/:id` (US-04-07-api). On success
the dialog closes and the list and total re-read, with no notification. A refused date shows
under Date; any other failure is the D-04-27 banner. Risk stays `normal`: no new session, cookie
or authorization path, and the handler follows the Edit Goal precedent.

## Acceptance criteria

- **AC-1** Given a list row with `weekFinalized`, `goal.archived` and `project.archived` all
  `false`, then its actions cell has one Edit `<button type="button">` named
  `contributions.edit.action` ("Edit: {duration}, {date}, {goal}"). A Completed Goal's row has
  one too. A row with any of the three flags set has none. When the api's today is unreadable, no
  row has Edit, as `ContributionAddAction` hides Add. _(CON-AC-18, CON-AC-26, BR-014 D24, BR-009,
  BR-011, D-04-16, design README → Tables, R2, R3)_
- **AC-2** Given Edit is activated, then the form dialog opens titled `contributions.edit.title`
  with the focus on the Date field. The Goal is text (Goal name, Project name) with the hint
  `contributions.edit.goalHint` and no Goal control. The fields hold the stored values:
  - Date = stored date;
  - Hours = whole hours, Minutes = the remainder as two digits (150 → "2"/"30", 120 → "2"/"00",
    5 → "0"/"05");
  - Note = stored note, `null` → empty.

  The Date picker's `today` and `max` are the api's today, with no `min`. The dialog shows no
  day-total warning and makes no day-total read. _(CON-AC-23, CON-AC-24, FR-024, epic §2, §6,
  D-04-05, D-04-13, D-04-16, D-04-21, BR-013, D-04-14, ADR-014 Web, design README → Dates,
  R4–R7, R10)_

- **AC-3** Given valid values and Save Changes, then the BFF receives exactly
  `{ date, durationMinutes, note, version }`: `version` is the row's, a blank `note` is `null`,
  and there is no `goalId` or `requestId`. On `200` the dialog closes and `['contributions']` is
  invalidated, so the rows, total, day-total and latest reads re-read. No toast or saved-status
  line appears. While the save runs, Save Changes is `isLoading` and Cancel, close, Esc and an
  outside click do nothing. _(CON-AC-25, FR-049, CF-04, ADR-019, R9)_
- **AC-4** Given a refused date, then the existing text shows under Date:
  - `week_finalized` → `errors.week_finalized`, for the source or the target week (C1);
  - `goal_not_active_on_date` → `errors.goal_not_active_on_date`;
  - `date_in_future` → `errors.date_in_future`.

  Date takes the focus, the values are kept and there is no banner. Given `stale_write`,
  `contribution_not_found`, `goal_archived`, `project_archived`, `forbidden`, a `5xx`, an unknown
  code, a timeout or a network error, then `Banner tone="destructive"`
  `contributions.form.saveFailed` shows above the actions. The values are kept, the focus goes to
  Save Changes and nothing is retried. Every failure invalidates `['contributions']`, and the next
  Save sends the same `version` (A1). An api `400` on Duration or Note shows under that field, as
  in Add. _(CON-AC-20, CON-AC-32, BR-015, epic §3, §4, D-04-20, D-04-23, D-04-27, D-04-30,
  ADR-008, ADR-012 Web, ADR-016 §6, C1–C3, R12–R14)_

- **AC-5** Given a BFF `401` `session_invalid` / `session_expired` / `session_missing`, then
  `useSessionEndedRedirect` takes over, as in Add. _(pattern 07, R15)_
- **AC-6** Given values that differ from the opening ones (raw text), then Esc, an outside click,
  the close control or leaving the page asks Unsaved Changes (`unsavedChanges.dialogDescription`).
  Cancel and unchanged values close with no question. Enter moves to the next field, and
  Ctrl/Cmd+Enter submits. On close the focus returns to the row's Edit action, or to the page
  title when that action is gone (the row left the range or became read-only). _(FR-050 D35,
  FR-051, NFR-005, C5)_
- **AC-7** At 320 px the list with its Edit actions and the open dialog have no horizontal page
  scroll. This is a manual check (ADR-021 is Proposed). _(NFR-006, R16)_

## Out of scope

- Cross-week status line (epic §6, design README → Edit, CON-AC-19): US-04-13-web.
- Reloading after `stale_write` and the "changed somewhere else" banner (epic §11, D-04-03, the
  ADR-012 Web reload): US-04-13-web; the banner covers it until then (C2, A1).
- "No longer editable", and a deleted entry closing with a toast (design README → Edit):
  US-04-13-web.
- Day-total warning in Edit (CON-AC-09): US-04-18-web (D-04-13).
- Delete action: US-04-08-web.
- Archived badges and Restore buttons (design README → Restricted rows): US-04-14-web.
- `project.id` on the row (clarification checklist): not added, because no AC here uses it
  (AGENTS.md §5).
- Idempotent repeat (ADR-016 §1): the api answers a repeat with `stale_write`, shown as the
  banner.
- Cross-browser keyboard pass: the epic's keyboard-pass story (pattern 12).
- AC → test matrix (checklist): `plan.md`.

## Design — web

### Route

- No page and no URL change: local dialog state on `/[locale]/contributions` (epic §5, pattern
  03, R1).
- New BFF handler `app/api/contributions/[id]/route.ts` `PATCH`
  (`01-app/03-api-reference/03-file-conventions/route.md` → Parameters, `RouteContext`;
  `dynamic-routes.md`). The static siblings `latest/` and `total/` keep their routes.

### Components (`features/contributions/`, pattern 08)

`(list)/layout.tsx`, composition only:

```text
AddContribution                      (Add's FormDialog owner, unchanged)
├── PageHeader, children, ContributionSavedRegion, RangeTotalGate
└── Suspense (ContributionTableFallback)
    └── ContributionEditGate         (new, server: requireToday)
        └── EditContribution today   (new, client owner of Edit)
            ├── ContributionList     (its empty-block Add still reaches Add)
            └── FormDialog (Edit's state) → EditContributionDialog
```

- `components/contribution-edit-gate.tsx`, async: `requireToday(locale)` (`@/features/goals`,
  cached per request) → `<EditContribution today>`.
- `components/edit-contribution.tsx` plus its state hook: the owner of the dialog state
  (`useFormDialogState`) and the chosen-row snapshot (C4). It provides `EditContributionContext`
  around `children` and renders its own `FormDialog` as a sibling after them, never around them.
  That way the `FormDialogTrigger`s in the list (the empty-block Add) keep Add's context.
- `EditContributionContext` + `useEditContribution()` (throws without the Provider): a
  feature-local Context holding only the user's own action, no server data (pattern 05).
  `open(row, event)` stores the snapshot, calls `rememberOpener(event)` and opens. It is `null`
  when `today` is `null` (AC-1).
- `components/contribution-edit-action.tsx` (client):
  - `Button variant="ghost" size="icon"` with `text-muted-foreground`;
  - `Pencil` `aria-hidden`, `aria-haspopup="dialog"`, `aria-label` from
    `contributions.edit.action`;
  - renders nothing when the row is not editable or `open` is `null`.
- `contribution-table.tsx` (changed): the actions cell holds `.data-table-actions` with the Edit
  action.
- `components/edit-contribution-dialog.tsx`: the form only while open with a row.
- `contribution-form.tsx` (changed): Edit mode has its title, its submit label, the fixed Goal box
  plus the hint, and no `DayTotalWarning`. Add's markup is unchanged; there is one field markup.
- Form hook: either an Edit mode of `useContributionForm` or a sibling sharing its helpers (the
  plan picks). Its baseline is the prefill; it has no `requestId`, no day-total query, no
  `onSaved`, no `router.refresh()`, and a PATCH mutation.
- `utils/to-edit-values.ts`: row → `ContributionFormInput` (AC-2), pure.
- `requests/patch-update-contribution.ts`: one `fetch` to `/api/contributions/<encoded id>`,
  returning `UpdateContributionOutcome`; it never rejects.
- `utils/to-update-contribution-outcome.ts`: maps by `code` (see BFF and data).
- `schemas/contribution-form-schema.ts` (changed): `updateContributionRequestSchema`.
  `utils/parse-update-contribution-body.ts` is exported from `server.ts`.
- `types.ts`: `EditableContribution`, `UpdateContributionBody`, `UpdateContributionOutcome`.
- `components/ui/form-dialog.tsx` (changed): `FormDialog` takes an optional external state from
  `useFormDialogState`; without it, nothing changes.

The snapshot is fixed while the dialog is open. A list re-read or Load More never swaps or
unmounts the form (pattern 03).

### Form

| Field    | Rule (Add's, `contributionFormSchema`)                                                      |
| -------- | ------------------------------------------------------------------------------------------- |
| Goal     | fixed text, never sent (CON-AC-24); the schema's `goalId` is the row's Goal id              |
| Date     | `DatePicker`, `today` = `max` = api today, no `min`; `calendar_date`                        |
| Duration | Hours 0–24 + Minutes 0–59 → 1–1440; `duration_range` / `minutes_range` (BR-012)             |
| Note     | `boundedTextField(500)`: trim, blank → `null`, `max_length`, `control_characters` (D-04-22) |

- Vectors: none new (the api spec adds no set). The existing `contributionVectors.durationMinutes`
  / `.note` specs stay the proof (R13, ADR-004).
- `updateContributionRequestSchema` (BFF body):
  - `date` as in Create;
  - `durationMinutes` an integer 1–1440 (`duration_range`);
  - `note` with `null` or absent → `''`, then the field rule;
  - `version` an integer 1–2147483647;
  - unknown keys stripped.

  A bad `version` is a `400 validation_failed` without `fieldErrors`.

- Submit follows pattern 10a: a synchronous `useRef` lock, `isLoading` and
  `handleFormEnterKeyDown`. An error clears when its field is edited, and fields are checked
  again only on submit. A client-invalid submit sends nothing and focuses the first failing field.
- Initial focus: Date (R6). `focusFirstField` skips the `DatePicker` trigger, which has no
  `role="combobox"`, so Edit focuses Date explicitly; the plan names how. Add (and its fixed-Goal mode) keeps its
  Hours focus.

### UI states

| State          | Shows                                                                 |
| -------------- | --------------------------------------------------------------------- |
| Default        | prefilled, focus on Date (mockup 10 Default)                          |
| Completed goal | as Default, no Goal status                                            |
| Refused date   | text under Date, `aria-invalid`, values kept                          |
| Saving         | Save Changes `isLoading`, every close blocked (`isBusy`)              |
| Server error   | `saveFailed` banner above `.form-actions`, cleared at the next submit |
| Unsaved        | `UnsavedChangesDialog`; Stay returns the focus to the form            |
| Read-only row  | no Edit action                                                        |

### Design

- Mockups:
  - `10-edit-contribution.html`: Default, Completed goal, Finalized target week, Goal not active,
    Saving, Server error, Unsaved changes;
  - `01-contributions-list.html`: row actions;
  - `contributions.js`: `form({ mode: 'edit' })`.
- Corrections (design README):
  - EPIC-04 → Form dialog: `max-w-lg`, close in the title row, Cancel left of the primary button,
    16 px margin at 320 px;
  - EPIC-04 → Edit (Goal as text) and Refused dates;
  - Foundations → Actions, Dialogs, Forms.
- The spec departs from the mockup twice. The row action is a `<button>`, not
  `<a role="button">` (pattern 9a). The banner text is `saveFailed`, not "Couldn't save the
  changes" (D-04-27, C3).
- Reused: `.readonly-field`, `.data-table-actions`, `.form-actions`, `.field-group`, `Banner`,
  `Button`, `DatePicker`, `DescriptionField`. No new token or class. Errors use `destructive`,
  never orange (NFR-007).

### Strings (new; `en` / `uk`)

| Key                           | en                                      | uk                                     |
| ----------------------------- | --------------------------------------- | -------------------------------------- |
| `contributions.edit.title`    | Edit Contribution                       | Редагувати внесок                      |
| `contributions.edit.submit`   | Save Changes                            | Зберегти зміни                         |
| `contributions.edit.goalHint` | A contribution's goal can't be changed. | Ціль внеску змінити не можна.          |
| `contributions.edit.action`   | Edit: {duration}, {date}, {goal}        | Редагувати: {duration}, {date}, {goal} |

- Placeholders: `{duration}` from `formatDuration`, `{date}` from `formatCalendarDate` (ADR-020).
  `{goal}` is user content and is never translated (BR-032).
- Reused keys: `contributions.form.*`, `errors.week_finalized`, `errors.goal_not_active_on_date`,
  `errors.date_in_future`, `errors.duration_range`, `errors.minutes_range`, `unsavedChanges.*`.

### BFF and data

- `lib/api/list-contributions.ts`: `ContributionRow` gains `version` (number), and
  `goal.archived` and `project.archived` (boolean). All three are shape-checked against
  `ContributionListItemDto`, and the BFF `GET` JSON grows by them.
- `lib/api/update-contribution.ts` (server-only, new):
  - signature: `updateContribution(id, { date, durationMinutes, note, version }):
Promise<Result<{ id: string }>>`;
  - one `PATCH` to `UpdateContributionData['url']`, with the id encoded, `getLiveAccessToken`,
    `cache: 'no-store'` and `AbortSignal.timeout(API_TIMEOUT_MS)`;
  - the body is rebuilt `satisfies UpdateContributionRequestDto`, and the `200` body is
    shape-checked;
  - it never throws, retries or logs.
- Route `PATCH`: `withSameOrigin`, then `parseUpdateContributionBody` (`400` on failure).
  - Success: `200 { id }`.
  - Failure: `sessionFailureResponse(result)`.
  - Thrown error: `bffErrorResponse(unexpectedFailure)`.

  This follows `app/api/goals/[id]/route.ts`.

- Mapping of the api's answers:
  - `date_in_future`, `week_finalized`, `goal_not_active_on_date` → `fieldErrors: { date: [code] }`
    → under Date.
  - `400 validation_failed` on `durationMinutes` / `note` / `date` → under the field
    (`durationMinutes` → `duration_range`). Any other `400` → banner.
  - `stale_write`, `contribution_not_found`, `goal_archived`, `project_archived`, `forbidden` →
    `{ code }` with no fields → banner (C2).
  - `401` `session_invalid` / `session_expired`, or no session → `sessionFailureResponse` →
    session-ended redirect.
  - `5xx`, an unreadable `200`, a timeout or a network error → `500 unexpected` → banner.
- Create's `withRefusedField` is not reused as written, because it moves Goal codes into
  `goalId`. Only its date branch and `withFormCodes` apply; the plan decides how to share them.
- `toUpdateContributionOutcome` gives `field_errors` only for `validation_failed` and the three
  date codes, when they carry `date` / `durationMinutes` / `note` errors. Everything else is
  `unexpected`.
- The mutation's `onSettled` invalidates `CONTRIBUTIONS_QUERY_KEY` unless the session ended. There
  is no `router.refresh()`, no toast and no retry (ADR-016 §6).
- No new cookie or session state; only `sessionFailureResponse` ends a session (pattern 11).

### Accessibility

- Row action:
  - a 36 px `ghost` `icon` button (target ≥ 24 px) with `focus-ring`;
  - reached with Tab in row order;
  - icon `aria-hidden`, a unique name per row (NFR-005 Tables, pattern 9a).
- Dialog:
  - a Radix modal: focus trapped, page `aria-hidden`;
  - focus starts on Date and on close returns to the opener, else to `main h1`
    (`restoreFocus`);
  - the fixed Goal box is labelled "Goal" and is not a Tab stop.
- Errors are text under the fields with `aria-invalid`. The banner is `role="alert"`. Nothing is
  shown by colour alone.
- At 320 px the dialog fills the width minus 16 px and scrolls inside. The actions cell keeps
  `px-2` (NFR-006; manual check, AC-7).

## Open points

- Widening `ContributionRow` and adding the Edit Provider change the setup of these existing
  specs: `list-contributions`, `app/api/contributions/route`, `contribution-table` and
  `contribution-list`. TEST_FIRST updates their fixtures without changing what they assert.
- AC-1 tests also cover the owner wiring: with the Edit owner mounted, the header Add and the
  empty-block Add open Add, and a row's Edit opens Edit (C4).
- At acceptance, the module map's web `contributions` row gets "Edit delivered".
- A second `FormDialog` owner on the page follows C4. Rendering it beside its children, not
  around them, is promoted to pattern 03 at acceptance.
- The 320 px rule (design README → Mobile) is checked by hand (AC-7).
