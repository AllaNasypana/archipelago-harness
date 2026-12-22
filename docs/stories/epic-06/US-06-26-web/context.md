---
artifact_type: context
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T21:34:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/web/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/web/docs/web-patterns.md, commit: 103ee8ea68fd }
  - { path: docs/architecture/module-map.md, commit: e0fa2661c228 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a86ea4797ac7 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
---

# US-06-26-web — Context

## Story in one line

BR-019 as changed by D46 (D-06-37): the plan form (Create, Carry Forward, Edit, onboarding step 3)
takes 1 to 100 Goals instead of 1 to 5, the BFF Expected Attention query forwards 1 to 100 Goal
IDs, and the `en`/`uk` texts drop "1–5" and the limit of 5; the lines under the Goal Select name
no upper limit at all (D-06-38). The api side (US-06-26-api) is done at the base commit.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Focus Goal

> | Focus Goal | Goal included in a confirmed plan version (at least 1 per version; at most 100, BR-019) | Goal in general | S6 |

#### BR-019

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### D46

> - **Decision:** D46 — A weekly plan contains at least 1 unique Focus Goal. The limit of 5 is removed; the upper limit follows from the total ≤100 with at least 1 per Goal: at most 100 Goals. The server keeps checking it. Supersedes A5 (C8). Affects SC-1, BR-019, FR-007, FR-028, EPIC-06.

#### FR-007 — Weekly Focus step

> - Weekly Focus step follows EPIC-06 (at least 1 Goal, BR-019); no "up to 3" limit.

#### FR-028

> - **Acceptance criteria:** Given at least 1 eligible Goal with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.

#### FR-031

> - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.

#### BR-023

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-04

> - **WF-AC-04:** A confirmed plan must contain at least 1 unique Focus Goal; the total ≤100% allows at most 100, and there is no other limit on their number.

#### WF-AC-33

> - **WF-AC-33:** Expected Attention uses current Project and Goal Priorities, with 40%/60% weighting, normalized to 100% across selected Focus Goals.

#### §3 Focus Goal

> | Focus Goal | A Goal in a confirmed plan; minimum one, and at most 100, which follows from the total ≤100% (BRD BR-019, D46). |

#### §4.1 selection

> - Allow selection of at least 1 unique Goal (at most 100: each takes at least 1% of a total ≤100%), each Active in an Active Project when newly selected.

#### §9 Goal count rows

> | 0 selected Goals | Cannot confirm; require at least 1. |
> | More than 100 selected Goals | Cannot be reached with valid values: each Goal takes at least 1% of a total ≤100%; the server refuses such a plan. |
> | Duplicate Goal selection | Prevent duplicates. |

#### Carried over from EPIC-01 — the form

> - the Weekly Focus form of this epic is built reusable for that step; the "up to 3" limit of the onboarding mockup is not a rule (EPIC-01 ONB-05) — the rule of §4.1 applies (at least 1 Goal);

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-05

> **ONB-05.** Weekly Focus follows EPIC-06 rules. The illustrated **“up to 3”** limit is **not approved** and must not be implemented based on the mockup.

#### ONB-AC-15

> - **ONB-AC-15:** Weekly Focus follows EPIC-06 business rules, without an invented item limit.

### docs/stories/epic-01/decisions.md

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

### docs/stories/epic-06/decisions.md

#### D-06-37

> - **Decision:** BR-019 as changed by BRD D46 (v1.11, Q47): a weekly plan has at least 1 distinct
>   Focus Goal; the limit of 5 is removed and the upper limit follows from the total ≤ 100 with at
>   least 1 per Goal: at most 100. The server keeps checking it; the shared vectors have a sharp
>   bound (100 accepted, 101 refused). Delivered by US-06-26-api (domain constant, the plan-write
>   and Expected Attention DTOs, OpenAPI, vectors) and US-06-26-web (plan form limit and hint, BFF
>   Expected Attention query, `en`/`uk` texts); no `DONE` story is reopened, US-06-16-ops verifies
>   the rule in real browsers. D46 replaces the "1–5" of D-06-34; its one-function rule stands.

#### D-06-38

> - **Decision:** The information lines under the Select that adds a Goal to the plan form do not
>   state the upper limit of Goals: no "of 5", "of 100" or "at most 100". This covers the counter
>   line (`form.addGoalHint`) and the hint that replaces the Select when no further Goal can be
>   added (`form.maxGoals`). The server limit of D-06-37 is unchanged. It replaces "the hint shown
>   at the limit names 100" of US-06-26-web AC-4 and the limit texts of the mockup script; the exact
>   `en`/`uk` wording is settled at the CLARIFICATION of US-06-26-web.

#### D-06-15

> - **Decision:** Expected (BR-023) is read by `GET /focus/expected-attention?goalId=<a>&goalId=<b>…`
>   with 1–5 Goal IDs in the plan's order, answering `200 { items: [{ goalId, expectedAttention }] }`
>   in request order, `Cache-Control: no-store`. It counts every selected Goal of the caller's
>   Workspace whatever its state (Completed, archived, of an archived Project), with its current
>   priorities; the read refuses no Goal for its lifecycle. 0 Goals, more than 5, a repeated Goal
>   (compared lower-cased) or a malformed ID answer `400 validation_failed` with the `fieldErrors`
>   codes of the confirm DTO (D-06-10); an unknown or foreign Goal `404 goal_not_found` /
>   `403 forbidden` (ADR-011). This settles the read D-06-07 left to US-06-05-api.

#### D-06-07

> - **Decision:** Proposed placement. Expected (BR-023) is a business rule, so only the api
>   computes it (root AGENTS.md §3.2; apps/web AGENTS → Web code principles). The web asks the api
>   for the Goals of the current draft in their order whenever the selection or the order changes,
>   and shows the answer; it never computes, rounds or caches its own result. The exact read is
>   settled at the SPECIFICATION of US-06-05-api.

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — location

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — numbers, plurals

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.
> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(messages, count, locale)` picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button and a
>   link, and while an input method is composing text; Enter on a closed select opens its list and
>   does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
>   Enter as submit. A choice from a list is the shared `Select`, a listbox on
>   `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At 100 Goals (BR-019, D46), or when no eligible Goal is left,
>   the Select gives way to a hint. The lines under the Select — the counter of selected Goals and
>   that hint — do not name the upper limit (D-06-38). Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Validation

> - **Validation.** One field message, "Enter a whole number from 1 to 100.", while typing; the
>   Total is a live status; one line under the table says what blocks or qualifies the plan
>   (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
>   are `aria-disabled` when blocked.

## Existing code

| What                                                                                                                                                                                                                     | Where                                                                                                                                                             | Use                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `MAX_PLAN_GOALS = 5` (doc: "The most Goals a weekly plan takes in the form (BR-019, WF-AC-04)")                                                                                                                          | `features/focus/constants.ts`                                                                                                                                     | the one constant to change; `MIN_PLANNED_ATTENTION` / `MAX_PLANNED_ATTENTION` beside it stay |
| `usePlanForm`: reads the constant three times — `isAtMax`, the `add` guard, `afterClose` (`rows.length + 1 < MAX_PLAN_GOALS`: after adding the last allowed Goal the focus goes to the new field, the Select being gone) | `features/focus/hooks/use-plan-form.ts`                                                                                                                           | follows the constant; no new branch                                                          |
| `PlanForm`: `hint = isAtMax ? text.maxGoals : options.length === 0 ? (noGoalsLeftHint ?? text.noGoalsLeft) : null`; the counter is `formatMessage(text.addGoalHint, { count: formatInteger(locale, rows.length) })`      | `features/focus/components/plan-form/index.tsx`                                                                                                                   | the texts change; a plural counter would need `formatPlural` (ADR-020)                       |
| `PlanStatusLine` fills `status.noGoals` with `{min}` / `{max}` = the **percent** bounds 1% / 100%, not a Goal count                                                                                                      | `features/focus/components/plan-form/plan-status-line.tsx`                                                                                                        | the new text keeps both placeholders, or the component changes                               |
| `planAllocationOf`: `no_goals` at 0 rows; 101 rows cannot be valid (total > 100 → `over`)                                                                                                                                | `features/focus/utils/plan-allocation.ts` (spec runs `weeklyPlanVectors.goals.reject` of length 0)                                                                | unchanged                                                                                    |
| `parseExpectedAttentionQuery`: `1 ≤ goalIds.length ≤ MAX_PLAN_GOALS` else `validation_failed`, no field errors; forwards repeats and any shape (doc comment "1 to 5")                                                    | `features/focus/utils/parse-expected-attention-query.ts`                                                                                                          | follows the constant; doc comment changes                                                    |
| BFF `GET /api/focus/expected-attention` (doc comment "1 to 5 Goals")                                                                                                                                                     | `app/api/focus/expected-attention/route.ts`                                                                                                                       | logic unchanged; doc comment changes                                                         |
| `useExpectedAttention` → `requests/get-expected-attention.ts` → `lib/api/get-expected-attention.ts`                                                                                                                      | `features/focus/hooks`, `requests`, `src/lib/api`                                                                                                                 | no count check; unchanged                                                                    |
| `weeklyPlanVectors.goals`: accept 1, 2, 6, 100 distinct; reject 0, repeats, 101 (US-06-26-api, ADR-004)                                                                                                                  | `packages/shared/src/validation-vectors/weekly-plan.ts`                                                                                                           | import only                                                                                  |
| BFF plan bodies (`confirmPlanBodySchema`, `savePlanBodySchema`): no count bound                                                                                                                                          | `features/focus/schemas/`                                                                                                                                         | unchanged; the api checks the count                                                          |
| Onboarding step 3 passes `noGoalsLeftHint` only                                                                                                                                                                          | `features/onboarding/components/weekly-focus-step-gate/weekly-focus-step.tsx`                                                                                     | no change (story Notes)                                                                      |
| Messages                                                                                                                                                                                                                 | `features/i18n/messages/en.json`, `uk.json`: `focus.plan.empty.text`, `focus.plan.form.addGoalHint`, `focus.plan.form.maxGoals`, `focus.plan.form.status.noGoals` | the four keys that say 1–5 / "of 5" / "at most 5" (the story's short names are these paths)  |
| Mockup copy after D-06-38                                                                                                                                                                                                | `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` lines 327–339, 503–504                                                                                 | the recommended wording (Q1)                                                                 |
| Dependency: confirm `POST` / save `PUT /focus/plans/{week}` and `GET /focus/expected-attention` take 1–100 Goals; 0 / 101 → `400 validation_failed` (`array_min_size` / `array_max_size`); error codes unchanged         | `docs/stories/epic-06/US-06-26-api/spec.md`                                                                                                                       | consumed as is                                                                               |

Tests of `DONE` stories that encode the limit of 5 and change with this story (the last two are not in story Notes): `weekly-plan-empty.spec.tsx`, `weekly-plan-create.spec.tsx`,
`plan-form/index.spec.tsx` (texts; "at most 5" hint at five rows; Add again after a Remove at five),
`parse-expected-attention-query.spec.ts` (five accepted, six refused), `hooks/use-plan-form.spec.tsx`
(l. 139 "adds no sixth"), `app/api/focus/expected-attention/route.spec.ts` (l. 89–99: five
forwarded, six refused).

## Answered by the repository

| #   | Question                                                    | Answer                                                                                                                                                                                                       | Source                                               |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| R1  | Does the counter line keep a maximum ("of N")?              | No: neither the counter nor the limit hint names an upper limit                                                                                                                                              | D-06-38; README → Plan form                          |
| R2  | When does the Select give way to the hint?                  | At 100 Goals, or when no eligible Goal is left; no error for one Goal too many                                                                                                                               | README → Plan form; EPIC-06 §9; D-06-37              |
| R3  | What may the BFF mirror of `weeklyPlanVectors.goals` check? | Only the count entries (accept 1, 6, 100; reject 0, 101): the BFF forwards a repeated or malformed ID and the api decides (D-06-15; existing test "keeps a repeated value … the api decides")                | D-06-15; ADR-004                                     |
| R4  | Can the form send a repeated Goal or 101 Goals?             | No: the Select offers only Goals not yet in the plan, and the Select is gone at 100                                                                                                                          | README → Plan form; `use-plan-form.ts`               |
| R5  | Does the BFF plan-body schema check the count?              | No, and it need not: the api is authoritative (`400 validation_failed`)                                                                                                                                      | `confirm-plan-body-schema.ts`; D-06-10; AGENTS.md §5 |
| R6  | Does Expected stay a server read?                           | Yes; the web never computes it; failure shows "—"                                                                                                                                                            | D-06-07; module map `focus`                          |
| R7  | Does onboarding step 3 change?                              | Only through `PlanForm`; no wizard file changes                                                                                                                                                              | D-01-09; story Notes                                 |
| R8  | Is a 100-ID query too long?                                 | No body or query-string limit is configured; the defaults hold (proven by US-06-26-api AC-4)                                                                                                                 | dependency spec → Out of scope                       |
| R9  | Manual check                                                | Deferred to US-06-16-ops: more than five Goals at 320 px in `en` and `uk` (no horizontal page scroll), the Select still offered by keyboard after the fifth Goal (a `tests.md` → Deferred manual checks row) | story Notes; NFR-006; D-06-37                        |
| R10 | How many rows a component test fills                        | Settled at PLANNING                                                                                                                                                                                          | story Notes                                          |
| R11 | AC-4 "the hint shown at the limit names 100"?               | Replaced: the spec restates AC-4 so that no line under the Select names an upper limit                                                                                                                       | D-06-38                                              |

## Questions for the human

### Q1 [copy] — blocking

- **Question:** The `en`/`uk` wording of the four keys (D-06-38 leaves it to this CLARIFICATION).
- **Why it matters:** AC-4 and the text expectations of the tests.
- **Recommended:** the mockup copy (README → Precedence: the mockup decides copy where the documents are silent):
  - `form.addGoalHint`: "Goals selected: {count}. Only active goals of active projects are listed." / "Обрано цілей: {count}. У списку лише активні цілі активних проєктів." — no plural object needed; "{count} goals selected" would become an ADR-020 plural (`uk` one/few/many/other).
  - `form.maxGoals`: "This plan cannot take more goals. Remove one to add another." / "До цього плану більше не можна додати цілей. Вилучіть одну, щоб додати іншу."
  - `form.status.noGoals`: "Choose one or more goals and give each a share of your attention, from {min} to {max}." / "Оберіть одну чи кілька цілей і призначте кожній частку уваги від {min} до {max}."
  - `empty.text`: "Choose one or more goals for this week and decide how much of your attention each one gets." / "Оберіть одну чи кілька цілей на цей тиждень і визначте, скільки уваги отримає кожна."

## Needs an ADR

None.

## Drift

- `story.md` AC-4 ("the hint shown at the limit names 100") vs D-06-38 — D-06-38 wins: neither the counter nor the limit hint names an upper limit (R11).
- D-06-15 ("1–5 Goal IDs", "more than 5") and D-06-10 ("1–5 Goals") vs BR-019 D46 / D-06-37 — the BRD wins: 1–100; their other terms stand.
- Story Notes name the keys `focus.empty.text`, `form.*`; the paths are under `focus.plan` (Existing code).
- Module map `focus` row still says "at most 5" for `PlanForm`; updated at HUMAN_ACCEPTANCE.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states "02 Several goals" (`max`), Create Draft, Allocation 100%, Needs Review, Empty (the empty text).
- `docs/design/mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html` — Default (one row, Select replaced by the onboarding hint).
- Copy and the 100-Goal branch: `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` lines 322–339.
