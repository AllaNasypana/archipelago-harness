---
artifact_type: context
story: US-06-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T18:01:40Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 20eb241bf723 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 20eb241bf723 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 5d84d25a944e }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-06-05-web — Context

## Story in one line

The reusable `PlanForm` (feature `focus`, US-06-02-web / US-06-04-web) gains an Expected column:
for the Goals of the draft in their order it reads `GET /focus/expected-attention` (US-06-05-api,
D-06-15) through a new same-origin BFF `GET` and shows each percentage beside the Planned field,
re-reading when the selection or order changes; it never computes it (D-06-07), never writes it
into a field (WF-AC-34), and a failed read leaves the form usable (BR-023 advisory).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Expected Attention

> | Expected Attention | Advisory recommendation computed from priorities (40% Project / 60% Goal), normalized over selected Focus Goals; never auto-fills | Planned Attention | S6 D10, D31 |

#### BR-023

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.
> - **Example:** Goal A (Project P1, Goal P1) → 0.4·3+0.6·3 = 3.0; Goal B (P2, P3) → 0.4·2+0.6·1 = 1.4; Goal C (P3, P2) → 0.4·1+0.6·2 = 1.6; Σ = 6.0 → 50.0 / 23.33 / 26.67 → 50 / 23 / 27.

#### BR-020 (cont., D41)

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

#### FR-031

> - **Acceptance criteria:**
>   - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.
>   - Given a priority changes after confirmation, then recommendations update and saved versions do not.
> - **Related rules:** BR-023 · **Source:** S6 WF-AC-33–35

#### FR-049

> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Decisions 10, 25, 31

> 10. Expected Attention percentages are recommendations only; they never auto-fill the plan.

> 25. Expected Attention recommendations are computed from current Project and Goal priorities; changing priorities does not rewrite saved Planned Attention.

> 31. Normalize Expected Attention recommendations to total 100% **among selected Focus Goals**.

#### §3 Order of Focus Goals, Expected Attention

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

> | Expected Attention | Dynamic recommendation based on priority weighting; not an authoritative plan. |

#### §4.1 reorder

> - The user can change the order of the selected Goals, by dragging and from the keyboard (BRD D41). A carried draft starts in the order of the plan it comes from.

#### §4.5 Expected

> - Compute Expected Attention from current Project/Goal priorities using the approved 40%/60% weighting and normalize across selected Focus Goals to 100%; display recommendations without applying them to input values.

#### WF-01 step 3

> 3. Review Expected recommendations and total allocation.

#### §7 state 02

> | 02 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Create Draft | Eligible Goal selection, integer inputs, recommendations, total, Confirm. |

#### §9 priority changed

> | Priority changed after confirmation | Update recommendation only, never stored plan snapshot. |

#### WF-AC-33, WF-AC-34

> - **WF-AC-33:** Expected Attention uses current Project and Goal Priorities, with 40%/60% weighting, normalized to 100% across selected Focus Goals.
> - **WF-AC-34:** Recommendations never automatically populate Planned Attention.

### docs/stories/epic-06/decisions.md

#### D-06-07

> - **Decision:** Proposed placement. Expected (BR-023) is a business rule, so only the api
>   computes it (root AGENTS.md §3.2; apps/web AGENTS → Web code principles). The web asks the api
>   for the Goals of the current draft in their order whenever the selection or the order changes,
>   and shows the answer; it never computes, rounds or caches its own result. The exact read is
>   settled at the SPECIFICATION of US-06-05-api.

#### D-06-15

> - **Decision:** Expected (BR-023) is read by `GET /focus/expected-attention?goalId=<a>&goalId=<b>…`
>   with 1–5 Goal IDs in the plan's order, answering `200 { items: [{ goalId, expectedAttention }] }`
>   in request order, `Cache-Control: no-store`. It counts every selected Goal of the caller's
>   Workspace whatever its state (Completed, archived, of an archived Project), with its current
>   priorities; the read refuses no Goal for its lifecycle. 0 Goals, more than 5, a repeated Goal
>   (compared lower-cased) or a malformed ID answer `400 validation_failed` with the `fieldErrors`
>   codes of the confirm DTO (D-06-10); an unknown or foreign Goal `404 goal_not_found` /
>   `403 forbidden` (ADR-011). This settles the read D-06-07 left to US-06-05-api.

### docs/stories/epic-01/decisions.md

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-010-session-generation.md

#### Decision — BFF

> - **BFF:** on `401 session_invalid` the BFF ends its local session (`GET /api/session/clear`,
>   web-patterns §11); NestJS never relies on the BFF to revoke anything.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 — queries

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, numbers

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/design/README.md

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint. Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it below 100%, and Edit Plan as an `outline`
>   button in the heading row; no Expected column.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

## Existing code

| What                                                                                                                                               | Where                                                                                                                                               | Use                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `PlanForm`, `PlanFormRow` (Goal `th scope="row"`, Planned, Remove; no Expected cell yet)                                                           | `features/focus/components/week-tab-gate/plan-form.tsx`, `plan-form-row.tsx`                                                                        | add the Expected column and the below-`sm` line here |
| `usePlanForm` (rows, `add`, `remove`, `change`, confirm)                                                                                           | `features/focus/hooks/use-plan-form.ts`                                                                                                             | `rows` order is the selection order; no reorder yet  |
| `PlanRow` (`goalId`, `name`, `projectName`, raw `plannedAttention`, `refusal`), `PlanFormProps`                                                    | `features/focus/types.ts`                                                                                                                           | Expected must not enter `plannedAttention` (AC-2)    |
| `PlanTable` (confirmed view)                                                                                                                       | `week-tab-gate/plan-table.tsx`                                                                                                                      | unchanged: no Expected column (README)               |
| `QUERY_DEFAULTS` `retry: false`, `refetchOnWindowFocus: false` (D-03-42)                                                                           | `providers/query-provider/index.tsx`                                                                                                                | a failed Expected read is not retried by TanStack    |
| Client read precedent: `contributionDayTotalQueryOptions` + `useQuery`, outcome as a value, failure shows nothing, `redirectIfEnded` `() => false` | `features/contributions/utils/contribution-day-total-query.ts`, `requests/get-contribution-total.ts`, `hooks/use-day-total-warning.ts`              | same shape for the Expected query                    |
| BFF `GET` precedent: no `withSameOrigin`, `Cache-Control: no-store`, `bffErrorResponse`                                                            | `app/api/contributions/total/route.ts` (Route Handler: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`) | new `app/api/focus/expected-attention/route.ts`      |
| `lib/api` adapter precedent (`getLiveAccessToken`, `apiFailure`, `unexpectedFailure`, `Result`, path `satisfies …['url']`)                         | `lib/api/get-contribution-total.ts`, `lib/api/list-eligible-goals.ts`                                                                               | new `lib/api/get-expected-attention.ts`              |
| Generated types `GetExpectedAttentionData` (`query.goalId: string[]`, url `/api/v1/focus/expected-attention`), `ExpectedAttentionResponseDto`      | `packages/api-client`                                                                                                                               | 400/401/403/404 → `ApiError`                         |
| `formatPercent(locale, n)`                                                                                                                         | `features/i18n`                                                                                                                                     | the Expected value (ADR-020)                         |
| Messages `focus.plan.form.*` (en/uk); no `expected` key yet                                                                                        | `features/i18n/messages/en.json`, `uk.json`                                                                                                         | new keys: column, line, hint                         |
| Endpoint, query form (repeated `goalId`, lower-cased), `200`/errors                                                                                | `docs/stories/epic-06/US-06-05-api/spec.md`                                                                                                         | dependency contract; read it whole                   |

No BFF route and no client code reads Expected today.

## Answered by the repository

| #   | Question                                                      | Answer                                                                                                                                                                                                                                                                    | Source                                                                |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| R1  | Does the web compute, round or fall back to its own Expected? | No; it shows the api's integers as they come                                                                                                                                                                                                                              | D-06-07, BR-023, apps/web AGENTS → Web code principles                |
| R2  | What is sent?                                                 | The `goalId`s of the draft rows in row order, repeated `goalId` params; at 0 rows no read                                                                                                                                                                                 | D-06-15, US-06-05-api spec AC-4                                       |
| R3  | Does typing a Planned value re-read?                          | No: only Goal IDs and their order are the input                                                                                                                                                                                                                           | D-06-07, AC-1                                                         |
| R4  | A refused / ineligible row (US-06-04-web) — Expected?         | Yes, counted like any other; the read refuses no Goal for its state                                                                                                                                                                                                       | D-06-15                                                               |
| R5  | Where is Expected shown?                                      | Plan form only, also in onboarding step 3 (the same form); never in the confirmed view                                                                                                                                                                                    | README Plan form, Confirmed view; D-01-09                             |
| R6  | Layout                                                        | A column "Expected" between Goal and Planned, `hidden sm:table-cell`, muted numeric; below `sm` a muted line "Expected: 50%" under the Goal name; one hint line under the status line                                                                                     | README Tables, Mobile; mockup `weekly-focus.js` `planForm`            |
| R7  | Copy (mockup)                                                 | Column `Expected` / `Очікувана`; hint `Expected is a recommendation from the priorities of the goals and their projects. It never changes your numbers.` / `Очікувана увага — це рекомендація за пріоритетами цілей та їхніх проєктів. Вона ніколи не змінює ваші числа.` | README Precedence (mockup decides copy); `weekly-focus.js` l.144, 398 |
| R8  | Retry of a failed read                                        | None (`retry: false`); ADR-016 §6 does not forbid query retries, but the app default is off                                                                                                                                                                               | `QUERY_DEFAULTS`, D-03-42                                             |
| R9  | No "apply" control, nothing copied into a field               | None exists; WF-AC-34                                                                                                                                                                                                                                                     | mockup note `draft`; decision 10                                      |

## Questions for the human

### Q1 [scope, dependencies] — blocking

- **Question:** AC-1 says Expected updates when a Goal is "moved", but the form has no reorder yet:
  US-06-06-web (depends only on US-06-02-web) adds it. Is "moved" in this story the query input
  only — the read keyed on the ordered list of Goal IDs, proven by a hook test with re-ordered
  rows — with the drag and keyboard move left to US-06-06-web?
- **Why it matters:** decides whether this story touches the reorder UI and what AC-1's test is.
- **Recommended:** yes. Key the read on the ordered IDs so any later reorder re-reads with no new
  code; prove it at hook level; US-06-06-web proves it through the UI (WF-AC-33 is also on it).

### Q2 [states, bff] — blocking

- **Question:** D-06-07 says the web "never … caches its own result". A TanStack query keyed by
  the selection would show a cached answer when the user returns to an earlier selection (remove,
  then add back) while it re-reads. Is that allowed?
- **Why it matters:** sets `gcTime`/`staleTime` and what the column shows during a re-read.
- **Recommended:** no cached answer is shown: every change of the selection or order reads anew
  and only the answer for the current IDs is displayed (e.g. `gcTime: 0`, `staleTime: 0`); an
  answer for another selection is never shown, so a priority change elsewhere appears on the next
  change (decision 25).

### Q3 [states, copy] — blocking

- **Question:** AC-3 — when the read fails (network, `5xx`, `403`/`404`, unexpected body), what
  does the Expected cell show, is anything said, and does a `401` end the session?
- **Why it matters:** FR-049 toasts are for failed **actions**; this is a background read.
- **Recommended:** the cell and the below-`sm` line show a muted "—" with an accessible name
  ("Expected: not available"), no toast, no error line; Confirm and Planned are unaffected. A
  `401` does not redirect from this read (`redirectIfEnded` `() => false`, as the day total); the
  next Confirm handles an ended session. No Retry control (the next change re-reads).

### Q4 [states] — non-blocking (settled at SPECIFICATION per story Notes)

- **Question:** what the column shows while the read for the current selection is in flight.
- **Recommended:** the same muted "—" as Q3 (or a skeleton bar), `aria-busy` on the cell; never the
  previous selection's numbers (Q2).

### Q5 [a11y]

- **Question:** is a new Expected value announced to screen readers?
- **Recommended:** no live region: the Total is already the polite live status, and announcing up
  to five numbers on each add or remove is noise. The value is read with its column header
  ("Expected") and, below `sm`, in the row header line.

### Q6 [copy]

- **Question:** below `sm`, "Expected: 50%" sits in the row header `th`. Should the hint line
  ("Expected is a recommendation…") show with any row, as the mockup draws, or only when Expected
  has values?
- **Recommended:** with any row, as drawn; strings `focus.plan.form.expected`,
  `expectedLine` ("Expected: {percent}"), `expectedHint` in `en` and `uk` (R7).

## Needs an ADR

None.

## Drift

None. The mockup draws Expected for every row at once; that matches BR-023 (normalized over the
selected Goals).

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states `draft` (02 Create Draft:
  the Expected column, note on recalculation), `max` (02 Five goals), `full` (03 Allocation 100%),
  `field-error` (an invalid row still shows Expected). The markup is in `weekly-focus.js` →
  `planForm` (column header l.378, below-`sm` line l.302, hint line l.398).
- `docs/design/mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html` — `full`: one Goal,
  Expected 100% (onboarding reuse, D-01-09).
- `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` — read view: no Expected
  column (keep).
