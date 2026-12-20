---
artifact_type: specification
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T21:41:49Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
---

# US-06-26-web — Let the plan form take more than five Goals

## Summary

The plan form (Create, Carry Forward Draft, Edit, onboarding step 3 — one `PlanForm`) takes 1 to 100 Goals instead of 1 to 5, and the BFF Expected Attention route forwards 1 to 100 Goal IDs (BR-019 as changed by D46, D-06-37). The four `en`/`uk` texts that named 1–5 or the limit of 5 take the C1 wording, and no line under the Goal Select names an upper limit (D-06-38). The api side is done (US-06-26-api).

## Acceptance criteria

- **AC-1** Given the plan form with five or more Goals and an eligible Goal not yet in the plan, then the Goal Select and its counter are still shown and another Goal can be added, up to 99 rows. When the 100th Goal is added, the Select gives way to the `form.maxGoals` hint and the focus goes to the new row's Planned field. At 100 rows this hint wins even when no eligible Goal is left. Below 100 rows with no eligible Goal left, the hint is `form.noGoalsLeft` (the wizard: its `noGoalsLeftHint`). Removing a Goal at 100 rows brings the Select back. The form never holds a 101st Goal. _(BR-019, D46; WF-AC-04; EPIC-06 §4.1, §9; README → Plan form; D-06-37, D-06-38; R2, R4)_
- **AC-2** Given a Create draft of six Goals with valid numbers, when I confirm it, then one `POST` carries all six Goals in row order and `onConfirmed` runs. Given an Edit draft changed to six Goals, when I save it, then one `PUT` carries all six with the opened `version` and `onSaved` runs. In both, the Expected Attention read of the six-row selection carries all six IDs in row order, and each row shows its number from that answer. _(FR-028, FR-030, FR-031; WF-AC-04, WF-AC-33; D-06-07)_
- **AC-3** Given `GET /api/focus/expected-attention`, when it gets 1 to 100 `goalId` values, then it forwards them all, in order, to the api once. When it gets 0 or 101, it answers `400 { code: 'validation_failed' }` (no `fieldErrors`) without calling the api. A repeated or malformed ID is still forwarded: the api decides. _(D-06-15 with D46's bound; BR-019; ADR-004; R3)_
- **AC-4** Given the `en` and `uk` messages under `focus.plan`, then no text says "1–5", "of 5" or "at most 5" (`uk`: "1–5", "з 5", "щонайбільше 5"). The four keys hold the C1 texts (Strings): the empty-week text and the no-Goals status say "one or more" goals, the counter states only the number selected, and the hint at the limit names no number. _(BR-019; BR-032; D-06-38; C1, C2)_

## Out of scope

- Wizard files of onboarding step 3: it changes only through `PlanForm` (D-01-09, ONB-05, ONB-AC-15, R7). No wizard test is added.
- A count bound in the BFF plan bodies: `planBodyGoalsSchema` (`features/focus/schemas/confirm-plan-body-schema.ts`) has none, and `savePlanBodySchema` reuses it. The api is authoritative, and a refused `400` stays on the existing `failed` toast path (R5; D-06-10).
- Expected Attention arithmetic, its failure display "—" and its read hook: unchanged (BR-023, D-06-07, R6).
- Unchanged here: Planned field validation, the status order, Total, reorder, leave guard and Enter handling (FR-050, FR-051, NFR-005, README → Forms / Validation). No new control, token or style (NFR-007, §9).
- ADR-020 plurals: the C1 counter "Goals selected: {count}" needs no plural object.
- The real-browser check at 320 px and by keyboard: deferred to US-06-16-ops (NFR-006, R9; Tests).
- The module map `focus` row ("at most 5"): a Promote item at HUMAN_ACCEPTANCE (Open points).

## Design — web

### Route

No new route or page. `app/api/focus/expected-attention/route.ts` (Route Handler `GET`, `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`): its logic is unchanged. Only its doc comment changes, from "1 to 5 Goals" to "1 to 100 Goals". The bound comes from `parseExpectedAttentionQuery` through `@/features/focus/server`.

### Components

| File (under `features/`)                          | Role      | Change                                                                                                                                                                                                                                                |
| ------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `focus/constants.ts`                              | constant  | `MAX_PLAN_GOALS` 5 → 100. Doc: "The most Goals a weekly plan takes in the form: at least 1% each of a total ≤ 100 (BR-019, D46); the api stays authoritative."                                                                                        |
| `focus/hooks/use-plan-form.ts`                    | hook      | No code change. `isAtMax`, the `add` guard and `afterClose` (`rows.length + 1 < MAX_PLAN_GOALS`) read the constant. The 100th add therefore leaves `afterClose` empty, and `pendingFocus` focuses the new field, as the 5th add does today.           |
| `focus/components/plan-form/index.tsx`            | component | No code change. `hint = isAtMax ? text.maxGoals : options.length === 0 ? (noGoalsLeftHint ?? text.noGoalsLeft) : null` gives the AC-1 precedence. The counter stays `formatMessage(text.addGoalHint, { count: formatInteger(locale, rows.length) })`. |
| `focus/components/plan-form/plan-status-line.tsx` | component | No change: `status.noGoals` keeps `{min}` / `{max}` (the percent bounds 1% / 100%).                                                                                                                                                                   |
| `focus/utils/parse-expected-attention-query.ts`   | util      | No code change: it reads the constant. Doc: "The Goal IDs of the query in order, 1 to 100 of them; the api checks their shape (D-06-15)."                                                                                                             |
| `i18n/messages/en.json`, `uk.json`                | messages  | The four keys (Strings).                                                                                                                                                                                                                              |

Shared primitives: no new one (`Select`, `PlanFormHint` as today).

### Form

No new field. The Goal count is not a Zod field: the Select is the only way to add a Goal, and it offers only eligible Goals not in the plan, and none at 100 (R4). Its bounds mirror `weeklyPlanVectors.goals` (`@archipelago/shared/validation-vectors`, US-06-26-api → Shared vectors, ADR-004), count entries only:

| Vector                               | Form (`usePlanForm`)                                      | BFF (`parseExpectedAttentionQuery`)           |
| ------------------------------------ | --------------------------------------------------------- | --------------------------------------------- |
| accept 1, 2, 6, 100 distinct         | every add up to that length is kept                       | forwarded in order                            |
| reject `[]`                          | Confirm blocked (`planAllocationOf` `no_goals`, existing) | `validation_failed`                           |
| reject 101                           | the 101st `add` is ignored, rows stay 100                 | `validation_failed`                           |
| reject the two repeated-Goal entries | not mirrored: the Select cannot offer a Goal twice        | not mirrored: forwarded, the api decides (R3) |

Submit behavior is unchanged: `{ version, goals }` with all rows in row order.

### UI states

| State                            | Shows                                                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 0 rows                           | the empty table is absent; the Select with counter "Goals selected: 0. …"; status `noGoals` (C1)                        |
| 1–99 rows, an eligible Goal left | the Select and counter with the row count; every row with Expected                                                      |
| 1–99 rows, none left             | `noGoalsLeft` / wizard `noGoalsLeftHint` in place of the Select (existing)                                              |
| 100 rows                         | `maxGoals` (C1) in place of the Select, whether or not an eligible Goal is left; focus on the 100th field after its add |
| 100 rows → Remove                | the Select and counter return; focus on the next row's field or on Add a goal (existing `remove`)                       |
| Week Empty state                 | `empty.text` (C1)                                                                                                       |
| Loading, error, saving, conflict | unchanged                                                                                                               |

### Design

- Mockups: `01-plan-draft.html` (Create Draft with several Goals, Allocation 100%, Needs Review, Empty), `ui-17-set-weekly-focus.html` (Default). Copy and the 100-row branch follow `weekly-focus.js` (`rows.length >= 100` → hint, counter "Goals selected: N").
- Correction applied: README → EPIC-06 → Plan form ("At 100 Goals … the Select gives way to a hint"; lines under the Select name no upper limit, D-06-38). It wins over the older "of 5 goals selected" script copy.
- No layout, token or class change. The row stacking below `sm` is unchanged.

### Strings

Changed values only; keys, placeholders and the parity of `en`/`uk` stay (C1):

| Key                              | `en`                                                                                        | `uk`                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `focus.plan.form.addGoalHint`    | Goals selected: {count}. Only active goals of active projects are listed.                   | Обрано цілей: {count}. У списку лише активні цілі активних проєктів.                 |
| `focus.plan.form.maxGoals`       | This plan cannot take more goals. Remove one to add another.                                | До цього плану більше не можна додати цілей. Вилучіть одну, щоб додати іншу.         |
| `focus.plan.form.status.noGoals` | Choose one or more goals and give each a share of your attention, from {min} to {max}.      | Оберіть одну чи кілька цілей і призначте кожній частку уваги від {min} до {max}.     |
| `focus.plan.empty.text`          | Choose one or more goals for this week and decide how much of your attention each one gets. | Оберіть одну чи кілька цілей на цей тиждень і визначте, скільки уваги отримає кожна. |

These four are the only `focus.plan` texts with "1–5", "of 5" / "з 5" or "at most 5" / "щонайбільше 5" today (grep of both message files). `{count}` is filled with `formatInteger` (existing).

### BFF and data

| Call                                                                                                                     | Change                           | Errors                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/focus/expected-attention?goalId=…` → `lib/api/get-expected-attention.ts` → api `GET /focus/expected-attention` | accepts 1–100 `goalId` (was 1–5) | 0 / 101 → BFF `400 validation_failed`, no api call. Api errors are mapped as today (`bffErrorResponse`). The form shows "—" on any failure (D-06-15, §7). |
| `POST` / `PUT /api/focus/plans/[week]`                                                                                   | none: bodies carry any count     | api `400 validation_failed` (0 / 101, unreachable from the form) → existing `failed` toast                                                                |

No session effect; the Expected read stays `no-store` and never ends a session (§7).

### Accessibility

No new control. The Select stays the keyboard path to add Goals 6 to 100. When it is replaced at 100 rows, the focus goes to the new field (AC-1), and Remove returns it as today. The counter and hints are text, not color. The 320 px view of more than five rows in `en`/`uk` and the Select reached by keyboard after the fifth Goal are deferred (Tests).

## Tests

| Case                           | Level            | The test asserts                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1: add up to the bound      | unit (hook)      | `use-plan-form.spec.tsx`: with 101 eligible Goals, `add` keeps each length of `weeklyPlanVectors.goals.accept` (1, 2, 6, 100); `isAtMax` is false at 99 and true at 100; a 101st `add` leaves 100 rows (the reject 101 entry); `remove` at 100 → `isAtMax` false. Replaces "is at the maximum at five rows and adds no sixth".                           |
| AC-1: Select after five, en/uk | component        | `plan-form/index.spec.tsx`, with at least seven eligible Goals: after six are added, the Select is still offered and the counter reads the C1 text with 6, in each locale.                                                                                                                                                                               |
| AC-1: the 100th Goal, en/uk    | component        | an Edit form opened with 99 Goals and two eligible Goals left: choosing one shows `maxGoals` (C1), no combobox, no counter, and the focus on the new field; Remove brings back the Select. Replaces the "at most 5" hint and "Remove at five rows" cases.                                                                                                |
| AC-1: 100 rows with none left  | component        | 100 rows and no eligible Goal left: `maxGoals` is shown, `noGoalsLeft` is not                                                                                                                                                                                                                                                                            |
| AC-1: none left below 100      | component        | existing "replaces Add a goal by the "all goals are in the plan" hint when none is left in %s (AC-2)" stays (`maxGoals` absent, with the C1 text)                                                                                                                                                                                                        |
| AC-2: confirm six              | component        | `plan-form/index.spec.tsx`: six rows with valid numbers → one `POST` body with six goals in row order, `onConfirmed` once; the last Expected read carries the six IDs in row order and each row shows its number from it                                                                                                                                 |
| AC-2: save six                 | component        | Edit mode changed to six rows → one `PUT` with the opened `version` and six goals, `onSaved` once                                                                                                                                                                                                                                                        |
| AC-3: parse                    | unit             | `parse-expected-attention-query.spec.ts`: the count entries of `weeklyPlanVectors.goals` (accept 1, 2, 6, 100 as distinct IDs → `ok` in order; reject `[]` and 101 → `validation_failed`, no `fieldErrors`); the repeated entries are not looped (the existing "keeps a repeated value … the api decides" stays). Replaces "five" / "six goalIds" cases. |
| AC-3: route                    | route handler    | `route.spec.ts`: 100 `goalId` → one NestJS call with the 100 in order; 101 → `400 { code: 'validation_failed' }`, no call, no cookie write. Replaces "forwards five" / "six goalIds"; the 0 cases stay.                                                                                                                                                  |
| AC-4: texts                    | component        | exact C1 `en` and `uk` texts: `addGoalHint`, `maxGoals`, `status.noGoals` (filled 1% / 100%) in `plan-form/index.spec.tsx`; `empty.text` in `weekly-plan-empty.spec.tsx` and `weekly-plan-create.spec.tsx`                                                                                                                                               |
| AC-4: no limit wording         | unit             | every string under `focus.plan` in `en.json` / `uk.json` contains none of "1–5", "of 5", "at most 5", "з 5", "щонайбільше 5"                                                                                                                                                                                                                             |
| AC-1: 320 px and keyboard      | manual, deferred | US-06-16-ops: a plan with more than five Goals at 320 px in `en` and `uk` has no horizontal page scroll; Add a goal is reached and used by keyboard after the fifth Goal. Evidence: screenshots per locale and the keyboard steps.                                                                                                                       |

## Open points

- Existing tests that change (PLANNING lists them): those in `context.md` → Existing code, and two more in `plan-form/index.spec.tsx`:
  - "moves from the last Planned field to an aria-disabled Confirm when no Add a goal is shown (AC-6)" hides the Select with five Goals. That now fails, so its no-Select state must come from the none-left branch (e.g. two eligible Goals, both added). Its expectation stays.
  - "offers Add a goal again after a Remove at five rows (AC-2)" would pass without proving anything. It is replaced by the 100-row Remove case above.
- How the 99- / 100-row fixtures are built (`planVersion` / `planGoal` of `src/test/fixtures/weekly-plan.ts` or the vector keys) is settled at PLANNING (story Notes, R10).
- Promote candidate at HUMAN_ACCEPTANCE: the module map `focus` row says "rows from the shared `Select`, at most 5"; it becomes "at most 100".
