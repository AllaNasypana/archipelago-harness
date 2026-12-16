---
artifact_type: specification
story: US-06-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T17:10:06Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
---

# US-06-04-web — Check Planned Attention before Confirm

## Summary

The reusable `PlanForm` (feature `focus`, US-06-02-web) gains its client checks. Each Planned field
is checked against BR-019 while the user types. A live Total and one status line say what blocks
or qualifies the plan, and Confirm is `aria-disabled` while the plan is blocked. The lifecycle
refusals of US-06-04-api (D-06-14) are shown without losing the draft. The api stays
authoritative; the web mirrors the rule for feedback only (AGENTS.md §5, epic §8, §4.1).

## Acceptance criteria

Story AC-4 is split: AC-4 (Goals) and AC-5 (weeks). Story AC-5 is AC-6.

- **AC-1** Given a Planned field whose trimmed text is not empty and is not a whole number from 1
  to 100, then while typing one message, `errors.planned_attention_range`, shows under the Goal's
  name, and the field is `aria-invalid` and described by it. An empty (or blank) field shows no
  message and is not `aria-invalid`. A valid value removes the message at once. The rule accepts
  `String(v)` of every `weeklyPlanVectors.plannedAttention.accept` value and rejects every
  `reject` value. _(WF-AC-06; BR-019; epic §2.1 6–7, §4.1, §9; ADR-004; C1; R3, R6)_
- **AC-2** Given at least one row, then `Total: {percent}` is a `role="status"` that sums only
  the valid values (C6) through `formatPercent`. One status line under the table names the first
  state that applies, in this order: no row → total over 100 → Goals the api refused (count) →
  a missing or invalid value → total under 100 (Needs Review with `100 − total` unallocated) →
  exactly 100. The sums of `weeklyPlanVectors.total` accept give no over-100 line; those of
  `reject` give it. Of `weeklyPlanVectors.goals`, `[]` gives `no_goals`; repeated and six-Goal
  lists cannot be built (the Select, US-06-02-web). _(WF-AC-07, 09, 10; BR-019; FR-028; WF-06, WF-07; epic §2.2 28, §7 states
  03–05, §2.1 8–9; README → EPIC-06 → Validation; ADR-020; C1, C6; R1, R2, R4, R5)_
- **AC-3** Given a blocking state (no row, total over 100, a refused Goal, a missing or invalid
  value), then Confirm is `aria-disabled="true"` (focusable, not `disabled`, no `aria-busy`).
  Pressing it by click, Enter or Space, or Ctrl/Cmd+Enter in a field, sends no request, moves
  no focus, and leaves the shown toast alone. Once the state clears, Confirm is enabled and posts
  the integers. _(WF-AC-08; FR-028; epic §9; C2)_
- **AC-4** Given the api answers `409 project_archived` / `goal_archived` / `goal_completed`
  with `fieldErrors` `goals.<i>.goalId`, then each refused Goal's row, found by index `i` in
  the body that was sent, shows its state badge and the line `form.refusedGoal`. The status line
  counts them. Focus moves to the Planned field of the first refused row in row order. The form
  keeps every row and value, shows no toast, and calls `onGoalsRefused` once, so the page re-reads
  the eligible Goals with the draft kept. Confirm stays blocked until every refused row is
  removed. _(WF-AC-05; BR-022; FR-049; epic §9 "API validation/server error"; D-06-14; C3)_
- **AC-5** Given the api answers `422 week_in_past`, `422 week_beyond_planning_range` or
  `409 week_finalized`, then one destructive error toast shows (title `form.saveFailed`, its own
  description per code, C7). The form keeps every row and value, nothing is refreshed, and
  Confirm and Cancel are usable again. _(WF-AC-27, 28; BR-020, BR-029; FR-049; ADR-014; D-06-14;
  C4, C7)_
- **AC-6** Given Enter in a Planned field, then nothing is submitted and the focus moves to the
  next Planned field. From the last one it moves to the Add a goal Select when that is shown,
  otherwise to Confirm (even an `aria-disabled` one). Ctrl/Cmd+Enter in a field submits a plan
  that is not blocked. _(FR-051, D37; README → Foundations → Forms; NFR-005 Forms; C5)_

## Out of scope

- Expected column (US-06-05-web), reorder handle (US-06-06-web), Edit and Save (US-06-07-web),
  Unsaved Changes, FR-050, D35 (US-06-08-web), and carried ineligible rows and their line
  (US-06-09-web). That story reuses the refused-row parts of this one (R10).
- `400 validation_failed`, `403`, `404`, `5xx`, network: unchanged, generic toast with the draft
  kept and no retry (R8; ADR-016 §6; D-06-10). The adapter does not map the api's
  `goals.<i>.plannedAttention` codes to `planned_attention_range` (pattern 10a "client-only
  codes"): the client now blocks every such value before sending, and R8 keeps `400` as it is.
- `409 stale_write` (R9), success re-read and focus (D-06-25), and the `version: 0` body
  (D-06-09): unchanged.
- 6+ Goals and duplicates (epic §9): already prevented by the Select (US-06-02-web).
- NFR-006 and the 320 px gate: no new wide element. The Total row wraps under Add a goal below
  `sm`. Verified in the epic keyboard and mobile pass (pattern 12).

## Design — web

### Route

No route change. `/[locale]/weekly-focus` → `WeekTabGate` → `WeeklyPlanCreate` → `PlanForm`
(Client). The Goal-refusal re-read is `router.refresh()` in the parent through
`useRefreshTransition` (pattern 13). A refresh merges the RSC payload "without losing unaffected
client-side React (e.g. `useState`)" (`01-app/03-api-reference/04-functions/use-router.md`), so
the draft in `usePlanForm` survives. The gate still renders `WeeklyPlanCreate` because the week
is unchanged, and it hands down the re-read `eligibleGoals`.

### Components (`features/focus/`, pattern 08)

- `schemas/planned-attention-schema.ts` (new): `plannedAttentionSchema` = `z.string().trim()`
  → `.refine(/^\d+$/ and 1 ≤ n ≤ 100, 'planned_attention_range')` → `.transform(Number)`; the
  one home of the rule. JS `\d` is ASCII only, so `٣` and `１２` are rejected; trimmed as today
  (`' 7 '` → 7, `'050'` → 50).
- `utils/plan-allocation.ts` (new): `fieldStateOf(text): 'empty' | 'invalid' | 'valid'` (blank
  is empty); `planAllocationOf(rows: PlanRow[]): { total: number; status: PlanStatus;
isBlocked: boolean }`, the AC-2 order, `total` of valid values only.
- `utils/goal-refusals-of.ts` (new): `goalRefusalsOf(json: unknown, sent: ConfirmPlanBody):
GoalRefusal[] | null` reads `fieldErrors` `goals.<i>.goalId: [code]` into
  `{ goalId: sent.goals[i].goalId, state }` (codes → `project-archived` / `archived` /
  `completed`, as `planGoalState`); `null` when an index has no sent Goal, a code is unknown, or
  there is no entry.
- `types.ts`: `PlanRow` + `refusal: PlanGoalState | null`; `PlanStatus` = `no_goals` | `over`
  (`total`) | `refused` (`count`) | `missing` | `needs_review` (`unallocated`) | `full`, as a
  `kind` union; `GoalRefusal = { goalId; state: PlanGoalState }`; `WeekRefusal =
'week_in_past' | 'week_beyond_planning_range' | 'week_finalized'`; `ConfirmPlanOutcome` +
  `{ kind: 'goals_refused'; goals: GoalRefusal[] }` and `{ kind: 'week_refused'; reason:
WeekRefusal }`; `PlanFormProps` + `onGoalsRefused: () => void`.
- `requests/post-confirm-plan.ts`: new kinds mapped by `code` alone (pattern 07): a Goal code
  with `goalRefusalsOf(...) !== null` → `goals_refused`; a week code → `week_refused`; the rest
  unchanged.
- `hooks/use-plan-form.ts`: derives `planAllocationOf(rows)`; `add` sets `refusal: null`;
  `onSubmit` calls `preventDefault`, then returns when `isLocked` or `isBlocked` (C2); goals built
  with `plannedAttentionSchema.parse`. `goals_refused`: mark the rows whose `goalId` is in the
  outcome, unlock, focus the first refused row's field once drawn (the existing `pendingFocus`
  effect), call `onGoalsRefused()`, no toast. `week_refused`: `errorToast.show` (destructive,
  `saveFailed`, reason text), unlock. Returns `allocation` too.
- `components/week-tab-gate/plan-form.tsx`: Confirm `Button type="submit" keepFocus
isLoading={isSaving} disabled={allocation.isBlocked}`; a row `flex flex-col gap-4
sm:flex-row sm:items-start sm:justify-between` holds Add a goal / hint and `PlanTotal` (rows
  exist); `PlanStatusLine` above `.form-actions`.
- `components/week-tab-gate/plan-total.tsx` (new, flat: one importer): `<p role="status"
className="text-sm whitespace-nowrap sm:pt-7 sm:text-right">` `form.totalLabel` and a
  `numeric text-base font-semibold` value, `text-destructive` when over 100.
- `components/week-tab-gate/plan-status-line.tsx` (new, flat): one always-mounted
  `<div role="status">` (pattern 09 `.notice-line`), the line of the current `PlanStatus`
  swapped inside it with no role of its own (UI states).
- `components/week-tab-gate/plan-form-row.tsx`: name and `GoalStateBadge` in `.data-table-tags`;
  under the Project the warning `p.hint-line mt-1` (`TriangleAlert text-warning`,
  `form.refusedGoal`) when refused and the message `p.mt-1 text-sm text-destructive` when invalid,
  each with a `useId` id; the `Input` gets `aria-invalid` when invalid and `aria-describedby` =
  the ids present.
- `hooks/use-weekly-plan-create.ts`, `weekly-plan-create.tsx`: `refreshGoals = () =>
startRefresh(() => router.refresh())` passed as `onGoalsRefused`; it does not set `isStored`,
  so the title is not focused. `PlanForm` stays free of navigation (D-01-09).
- `utils/to-planned-attention.ts`: unused once the body uses the schema; deleted with its spec,
  whose cases (`''`, `'   '`, `' 7 '`, `'050'`, `'0'`, `'100'`, `'0.5'`, `'5%'`, `'abc'`, `'-3'`,
  `'+3'`, `'1e2'`, `'٣'`, `'5 5'`, `'１２'`) move to the schema and `fieldStateOf` specs.
- `lib/api/confirm-weekly-plan.ts`: see BFF.

The field is not composed with `Field`: its name is an `aria-label` in a table cell, and R3 places
the message under the Goal's name (`th`), so `aria-invalid` / `aria-describedby` are set by the row
(as `plan-form-row.tsx` already sets `aria-label`).

### Form

- Raw text state (US-06-02-web), not React Hook Form. The Zod schema mirrors the api's
  `plannedAttention` rule (US-06-02-api `weeklyPlanVectors.plannedAttention`, DTO `min` / `max` /
  `is_int`). The message is one client code, `planned_attention_range`, because the README
  allows one text for every reject reason (the precedent is `progress_range`, pattern 10a).
- While typing: the README (EPIC-06 → Validation) overrides pattern 10a's "re-validate on
  submit". The message follows the text on each change.
- Submit: blocked → nothing (AC-3). Otherwise it locks, clears the toast and posts
  `{ version: 0, goals: [{ goalId, plannedAttention: integer }] }` in row order.

### UI states

Every line sits inside the always-mounted polite `role="status"` wrapper (pattern 09); the
mockup's per-line `role="alert"` (R2) is overridden by it.

| State             | Shows                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No row            | no table, no Total; `hint-line`, `Info`, `status.noGoals`; Confirm `aria-disabled`                                                                     |
| Over 100          | Total value `text-destructive`; `notice-line border-destructive bg-card text-destructive`, `CircleAlert`, `status.over`; no field marked (R4); blocked |
| Refused           | badge + warning on each refused row; `notice-line border-warning bg-warning-soft`, `TriangleAlert text-warning`, `status.refused`; blocked             |
| Missing / invalid | `hint-line`, `Info`, `status.missing`; invalid fields carry the message; blocked                                                                       |
| Under 100         | `notice-line border-warning bg-warning-soft`, `TriangleAlert text-warning`, `status.needsReview`; enabled                                              |
| 100               | `notice-line border-success bg-success-soft`, `CircleCheck text-success`, `status.full`; enabled                                                       |
| Saving            | unchanged (`isLoading`, Cancel `aria-disabled`)                                                                                                        |
| Week refused      | destructive toast; values kept; enabled again                                                                                                          |

### Design

- Mockup `01-plan-draft.html` states `draft-empty`, `full` (03), `under` (04), `over` (05),
  `field-error`, `ineligible` (07, the row warning and badge), `save-error`; markup and copy from
  `weekly-focus.js` → `planForm`.
- Corrections: README → EPIC-06 → Validation (one field message, live Total, one line,
  `aria-disabled`); Foundations → Forms (Enter); Messages (toast for a failed action only);
  Actions (Confirm stays the one `default`); Tables (unchanged); EPIC-06 → Plan form (text field
  with "%", numeric keyboard; drag handle and Expected out of scope).
- Mockup deviations: the row warning is `hint-line` with a `text-warning` icon, as US-06-03-web's
  `inactiveHint`, not `text-warning-text` (badge text only, pattern 09); the refused row has no
  `bg-warning-soft` tint (its muted and destructive text pairs on it are not asserted in
  `theme.spec.ts`; badge and text carry the state); the line roles (UI states); percents in copy
  are placeholders filled by `formatPercent` (ADR-020).
- Tokens and classes are reused (`notice-line`, `hint-line`, `bg-warning-soft`,
  `bg-success-soft`, `text-destructive`, `numeric`). Orange is not an error (NFR-007): over 100
  uses `destructive`. There are no new tokens or classes.

### Strings (`en` / `uk`)

Each line: key — `en` / `uk`.

- `errors.planned_attention_range` — Enter a whole number from 1 to 100. / Введіть ціле число від 1 до 100.
- `focus.plan.form.totalLabel` — Total: / Усього:
- `focus.plan.form.refusedGoal` — No longer active. Remove it or replace it to confirm the plan. / Більше не активна. Вилучіть або замініть її, щоб підтвердити план.
- `focus.plan.form.status.noGoals` — Choose 1–5 goals and give each a share of your attention, from {min} to {max}. / Оберіть 1–5 цілей і призначте кожній частку уваги від {min} до {max}.
- `focus.plan.form.status.over` — The total is {percent}. Reduce it to {max} or less to confirm the plan. / Разом {percent}. Зменште до {max} або менше, щоб підтвердити план.
- `focus.plan.form.status.refused.one` — {count} goal can no longer be planned. Remove or replace it to confirm the plan. / {count} ціль більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.
- `….refused.other` — {count} goals can no longer be planned. Remove or replace them to confirm the plan. / {count} цілі більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.
- `….refused.few` (uk) — uk: {count} цілі більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.
- `….refused.many` (uk) — uk: {count} цілей більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.
- `focus.plan.form.status.missing` — Enter the planned attention of every goal. / Введіть заплановану увагу для кожної цілі.
- `focus.plan.form.status.needsReview` — {percent} of your attention is not allocated. You can confirm the plan; it will be marked Needs Review. / {percent} уваги не розподілено. План можна підтвердити; він матиме позначку «Потребує перегляду».
- `focus.plan.form.status.full` — Your attention is fully allocated. / Увагу розподілено повністю.
- `focus.plan.form.weekRefused.weekInPast` — This week is in the past and can no longer be planned. / Цей тиждень уже минув, і його більше не можна планувати.
- `focus.plan.form.weekRefused.weekBeyondPlanningRange` — This week cannot be planned yet. You can plan up to 4 weeks ahead. / Цей тиждень ще не можна планувати. Планувати можна щонайбільше на 4 тижні вперед.
- `focus.plan.form.weekRefused.weekFinalized` — This week is finalized. Its plan cannot be changed. / Цей тиждень фіналізовано. Його план не можна змінити.

`{min}` = `formatPercent(locale, 1)`, `{max}` = `formatPercent(locale, 100)`, `{percent}` =
`formatPercent`, and `{count}` comes through `formatPlural` (pattern 10). Every key in both files
with real `uk` text (BR-032). Badges reuse `GoalStateBadge` texts; the toast title reuses
`form.saveFailed`.

### BFF and data

- `POST /api/focus/plans/[week]`: no change (`sessionFailureResponse` → `bffErrorResponse` passes
  `error.fieldErrors`).
- `lib/api/confirm-weekly-plan.ts` (the one mapping place, pattern 07). `expected` gains
  `[422, 'week_in_past']`, `[422, 'week_beyond_planning_range']`, `[409, 'week_finalized']`,
  `[409, 'project_archived']`, `[409, 'goal_archived']` and `[409, 'goal_completed']`. Before
  `apiFailure` it keeps `response.clone()`. For a Goal code it rebuilds `fieldErrors` from the
  clone's body. Every key must match `goals.<i>.goalId` with `i` < the sent goal count (≤
  `MAX_PLAN_GOALS`), each value must be one Goal code, and there must be at least one entry.
  Otherwise the result is `unexpected`. Week codes carry no `fieldErrors`. It answers with the
  status and `{ code, fieldErrors? }` only (ADR-008), with no NestJS text (US-06-04-api →
  Errors).
- Client mapping: see `post-confirm-plan.ts` and `use-plan-form.ts` above. A `409` Goal code
  without usable `fieldErrors` → `failed` (generic toast).
- No session effects. No retry (ADR-016 §6).

### Accessibility

- Keyboard: AC-6 through the existing `handleFormEnterKeyDown` / `nextFormField`. The
  `aria-disabled` Confirm is focusable (`:disabled` is false), and Enter or Space on it does
  nothing (AC-3).
- The invalid field has `aria-invalid` and `aria-describedby` → message. A refused field is
  described by its warning, so the focus after a refusal reads the reason.
- Not colour alone: the over state has the line's text and the refused state has a badge plus
  text (WCAG 1.4.1, NFR-005). The Total and the line wrapper are polite `role="status"`
  regions, mounted before their text changes.
- The table stays semantic (`th scope="row"`, `aria-labelledby`; NFR-005 Tables). 320 px: see
  Out of scope.

## Tests the plan must reverse or adjust

Planning changes, not technical repairs (context → Existing tests). New tests follow ADR-001 (by
role and name).

- `lib/api/confirm-weekly-plan.spec.ts` "returns unexpected for an api %s (fields: [], AC-4)":
  the row `409 week_finalized` leaves the table (now returned as is); `409 goal_archived` (no
  `fieldErrors`) and `422` (`unprocessable`) stay.
- `requests/post-confirm-plan.spec.ts` "maps %s to failed (AC-4)": the row "a 409 with another
  code" (`week_finalized`) → `week_refused`.
- `app/api/focus/plans/[week]/route.spec.ts` "answers 500 unexpected for %s, with no NestJS text
  and the session kept" and `route.int-spec.ts` "answers 500 unexpected for a NestJS %s and keeps
  the session (AC-4)": the `409 week_finalized` row → `409 { code }`; `goal_archived` without
  `fieldErrors` stays.
- `week-tab-gate/plan-form.spec.tsx`:
  - "shows no row, Add a goal with its placeholder and hint, Cancel and an enabled Confirm in %s
    (AC-1)": Confirm is `aria-disabled`.
  - "posts version 0 and the goals in row order, a whole-number text as an integer (AC-3)"
    (`'0.5'`), "sends the typed text %j as %j (AC-3)" (`'5%'`, `'abc'`), "sends a plan with no
    row as no goals, Confirm being enabled (AC-3, C2)", "sends an untouched field as an empty
    string (AC-3, C2)": no request is sent.
  - "shows one destructive toast for %s and keeps every Goal and value (AC-4)": the row "a 409
    with another code" becomes the AC-5 toast.
  - These press Confirm with an empty field and type a valid value in their setup: "sends one
    request for a double press (AC-3)", "shows the %s toast text, and Confirm and Cancel are
    usable again (AC-4)", "resends nothing by itself and never refreshes (AC-4)", "shows the %s
    warning toast and then hands over with onPlanExists on a 409 stale_write (AC-5)", "keeps
    Saving after a 409 stale_write until the form is replaced (AC-5)", "takes the session-ended
    redirect for %s with no toast and no callback (AC-5)".
  - `renderForm` passes `onGoalsRefused`.
- `week-tab-gate/weekly-plan-create.spec.tsx`, setup types a value: "moves the focus to the page
  title once the confirmed view replaces the form (AC-3)", "shows the warning toast, then
  refreshes, then focuses the title on a 409 stale_write (AC-5)", "refreshes nothing and shows no
  toast on a session end, and redirects (AC-5)", "keeps the form and refreshes nothing on a
  failed save (AC-4)".
- `hooks/use-plan-form.spec.tsx`: expected rows gain `refusal: null`; props gain `onGoalsRefused`.
- `utils/to-planned-attention.spec.ts`: deleted with the util (cases moved, Components).

## Open points

- `GoalRefusal` / `WeekRefusal` are web types named after the api codes; US-06-07-web can reuse
  `goalRefusalsOf` for Save.
- `toBeEnabled()` stays true for an `aria-disabled` Confirm; new tests assert `aria-disabled`.
