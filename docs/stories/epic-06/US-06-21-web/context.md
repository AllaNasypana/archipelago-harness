---
artifact_type: context
story: US-06-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T12:05:42Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 5d671e277f00 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5d671e277f00 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9a4b4026d0a }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
---

# US-06-21-web — Context

## Story in one line

The existing Archive Goal and Mark as Completed confirmations on Goal Details (feature `goals`)
read, on every opening, which current or future weeks' plans will need a review after the action
(US-06-21-api) and name them as date ranges; Mark as Completed adds a separate, non-warning line when
the Goal stays in this week's plan; the confirm is `aria-disabled` until the read succeeds, a failed
read shows an error with Try again, and the action itself runs as delivered (BRD D45).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010 (cont., D45)

> - **Rule (cont., D45):** The confirmations of Mark as Completed and of Archive name the weeks whose plans will need a review because of the action (BR-019). Mark as Completed also says, without a warning, when the Goal stays in the plan of the current week as completed. Nothing changes before the user confirms.

#### BR-019 (cont., D44)

> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.

#### FR-019 (D45 criteria)

>   - Given the Goal is in a plan that will need a review after the completion, then the confirmation names those weeks; given it is in the plan of the current week, then the confirmation says that it stays there as completed (D45).
>   - Given the affected plans cannot be read, then the completion cannot be confirmed and the user can try again.

#### FR-020 (D45 criteria)

>   - Given the Goal is in plans that will need a review after the archiving, then the confirmation names those weeks (D45).
>   - Given the affected plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### FR-049 failure

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 success

>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005 Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 Dialogs

>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D45

> - **Decision:** D45 — The existing confirmations of Archive Project, Archive Goal and Mark as Completed show the consequences that apply: the number of Goals archived with the Project and the weeks whose plans will need a review. A consequence that does not apply is not shown. When these data cannot be read, the action cannot be confirmed. The list is information: a plan changed elsewhere while the dialog is open does not block the action. Affects BR-009, BR-010, FR-015, FR-019, FR-020, EPIC-02, EPIC-03.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-23

> - **GOAL-AC-23:** Mark as Completed is available only to an eligible Active Goal at 100% and requires confirmation, which names the weeks whose plans will need a review (BRD BR-019, D45).

#### GOAL-AC-24

> - **GOAL-AC-24:** Canceling completion leaves the Goal Active at 100%.

#### GOAL-AC-28

> - **GOAL-AC-28:** Archive requires confirmation with explicit Contributions/Progress/Weekly Focus consequences, naming the weeks whose plans will need a review (BRD BR-019, D45).

#### GF-05 step 3

> 3. Show confirmation with the affected weeks (§2.4); Cancel leaves status Active at 100%. If the affected weeks cannot be read, Confirm is not available and the user can try again.

#### GF-07 step 2

> 2. Show confirmation detailing read-only behavior, blocked Contributions/progress, retained Weekly Focus entries with the weeks whose plans will need a review, and preserved history. If these weeks cannot be read, Confirm is not available and the user can try again.

#### §2.4 Weekly Focus bullets

> - The confirmation of Mark as Completed names the weeks whose plans will need a review, and says when the Goal stays in the plan of the current week as completed (BRD D45).
> - A Completed Goal already in the current Weekly Focus stays there until the user manually saves a changed plan in Weekly Focus; completion does not automatically remove it. Weekly Reflection never changes plans (C13).
> - An archived Goal already in Weekly Focus stays there with an Archived warning.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Decision 34

> 34. Before a Project or a Goal is archived, or a Goal is completed, the confirmation names the weeks whose plans will need a review (BRD D45).

#### WF-AC-42

> - **WF-AC-42:** A Goal completed during the plan's own week, in the timezone of that week, does not mark the plan of that week, even if it is archived afterwards; a Goal completed before the week began does.

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — named styles

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

#### Decision — plurals

> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(messages, count, locale)` picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number.

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;

#### Foundations — Actions, one primary

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Actions, Archive

> Archive is not such an action and keeps the primary button.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog.

#### EPIC-02 — Archive dialog

> - **Archive dialog** (BRD D43, D45; owner, 2026-12-17): one dialog. Its list says how many Goals are
>   archived with the Project and restored with it, and names the weeks whose plans will need a
>   review; a line that does not apply is absent. The button opens the dialog at once; while the
>   data load, Archive Project is `aria-disabled`; when they cannot be read, the dialog shows an
>   error with Try again and the button stays `aria-disabled`.

#### EPIC-03 — Dialogs

> - **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a
>   list; a failure is shown inside the dialog. The list names the weeks whose plans will need a
>   review; Mark as Completed says separately, without a warning, that the Goal stays in this week's
>   plan as completed. A line that does not apply is absent; loading and a failed read are those of
>   the Archive Project dialog (EPIC-02; BRD D44, D45). Archive never looks like Delete (§6.1 correction
>   7).

### docs/stories/epic-06/decisions.md

#### D-06-29

> - **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
>   Project archives its Goals that are not archived yet and Restore Project brings back exactly
>   those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
>   Review, except a Goal completed during that week; the existing confirmations of Archive Project,
>   Archive Goal and Mark as Completed name the Goals and the weeks.

#### D-06-30

> - **Decision:** The exception of BR-019 (D44) for a Goal completed during the plan's own week holds
>   only while that completion stands. A Goal completed in the week, then reopened and afterwards
>   archived (itself or with its Project), is an archived Goal and marks the plan Needs Review. A Goal
>   archived without being reopened keeps the exception.

#### D-06-31

> - **Decision:** The confirmations of Archive Project, Archive Goal and Mark as Completed name every
>   current or future week whose Current Plan has an affected Goal as a cause of Needs Review after the
>   action, also when the Goal already was a cause before it (a Goal completed before the week, then
>   archived). The words "because of the action" (BR-010 cont., D45) do not narrow the list to the
>   newly marked weeks.

#### D-06-26

> - **Decision:** A mutation started while the browser has no connection is not paused: it fails at
>   once like a network error, the form or dialog shows its own failure toast or message, keeps the
>   entered values (the draft stays), and nothing is sent when the connection returns; the user
>   repeats it (NFR-003 cont., ADR-016 §6).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Dependency contract (read whole by later stages) | `docs/stories/epic-06/US-06-21-api/spec.md` | `GET /api/v1/focus/impact/goal-archive/{goalId}` (`getGoalArchiveImpact` → `{ weeks }`) and `/goal-completion/{goalId}` (`getGoalCompletionImpact` → `{ weeks, staysInCurrentWeek }`); `weeks`: `{ weekStart, weekEnd }` `YYYY-MM-DD`, ascending, ≤ 5, never null; `no-store`; errors `400 validation_failed`, `401 session_expired`/`session_invalid`, `403 forbidden`, `404 goal_not_found`; no 409/422. Project route is US-06-22-web's |
| Generated types | `packages/api-client` `types.gen.ts`: `GetGoalArchiveImpactData`, `GetGoalCompletionImpactData`, `AffectedWeekResponseDto`, `GoalCompletionImpactResponseDto` | path via `satisfies …['url']`; never edited |
| The two dialogs | `features/goals/components/goal-details-gate/archive-goal-dialog.tsx`, `complete-goal-dialog.tsx` (+ specs) | `ConfirmDialog` with a `consequence-list` `ul`, `hasError` `Banner` for a failed action; the `weeklyFocus` bullet is today unconditional (see Q2) |
| Owner of dialogs and calls | `goal-state-actions.tsx`, `hooks/use-goal-state.ts` (+ specs) | opens/closes dialogs, focus return, the archive/complete mutation and re-read; AC-4 keeps this path |
| Confirm dialog primitive | `components/ui/confirm-dialog` | focus on Cancel (`focusFirstControl`), no close while `isBusy` |
| `Button keepFocus` | `components/ui/button` | `disabled`/`isLoading` → `aria-disabled`, but `onClick` still fires: the handler must ignore it (pattern 9a) |
| GET read precedent | `app/api/focus/expected-attention/route.ts`, `lib/api/get-expected-attention.ts`, `features/focus/hooks/use-expected-attention.ts` | GET handler without `withSameOrigin`, `no-store`, `bffErrorResponse`; server-only adapter with `apiFailure` expected codes; TanStack `useQuery` hook |
| Query defaults | `providers/query-provider/index.tsx` | queries `retry: false`, no refetch on focus (D-03-42): a failed read shows its error at once |
| Session end on 401 | `hooks/use-session-ended-redirect`, used by `requests/post-goal-transition.ts` | same handling for the read |
| Week range format | `features/i18n` `formatCalendarRange(locale, from, to)` ("Nov 23 – 29, 2026" / "23–29 лист. 2026 р.") | already used for weeks in `focus` (`weekly-plan-create.tsx`), `contributions`, `date-picker` |
| Plural | `features/i18n` `formatPlural` | "plan" / "plans" by week count |
| Messages | `features/i18n/messages/en.json`, `uk.json` → `goals.details.archiveDialog`, `completeDialog` | new keys there, `en` + `uk` |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the web decide which weeks are named? | No: it renders `weeks` and `staysInCurrentWeek` as returned; no week arithmetic | story Notes, ADR-014 web, ADR-020, D-06-31 |
| R2 | When is the read made? | On every opening of the dialog, nothing cached between openings (`staleTime`/`gcTime` 0, as `useExpectedAttention`); the dialog opens at once | D45 (information), README EPIC-02 Archive dialog |
| R3 | What counts as "cannot be read"? | Any non-2xx or network error, also `403`/`404`; a session 401 redirects as the transitions do | dependency spec → Out of scope; `post-goal-transition.ts` |
| R4 | Is the action re-checked against the weeks at confirm? | No: confirm runs the delivered `useGoalState` call; a failure stays in the dialog, no success toast | D45, FR-049, AC-4 |
| R5 | Can `staysInCurrentWeek` be true with the current week also in `weeks`? | Not from this UI: Mark as Completed is offered only to an Active Goal at 100%, so the api exempts the current week | GOAL-AC-23, dep spec AC-3 / Open points |
| R6 | Where does the read code live? | `goals` (requests, hook, dialog parts); BFF route under `app/api`, adapter in `lib/api`; nothing moved to `components/ui` until US-06-22-web needs it | apps/web AGENTS → Feature-based architecture |
| R7 | Is the dialog URL-addressable? | No, local state | pattern 03 |
| R8 | Cancel during loading or error? | Closes with no call; the Goal stays as it was | GOAL-AC-24, GF-05 step 3 |
| R9 | Confirm button style? | Stays primary (Archive is not destructive) | README Foundations → Actions |

## Questions for the human

### Q1 [copy, design] — blocking

- **Question:** Wording of the weeks lines. Mockup `09-goal-details.html` draws Archive: "It is in your plans for Nov 23 – 29 and Nov 30 – Dec 6. It stays there, marked Archived, and these plans will need a review."; Mark as Completed: one bullet "It stays in the plan of this week as completed. It is also in your plan for Nov 30 – Dec 6, which will need a review." README EPIC-03 Dialogs and AC-2 want the stays-line **separate**.
- **Why it matters:** fixes the `en`/`uk` keys, the `li` count and the tests' texts.
- **Recommended:** Archive — one `li` with the mockup sentence (plural forms by week count). Complete — two `li`s: "It stays in the plan of this week as completed." (only when `staysInCurrentWeek`) and "It is in your plan for {weeks}, which will need a review." / "…plans for {weeks}, which will need a review." (only when `weeks` is not empty). README wins over the mockup (Precedence).

### Q2 [acceptance, copy] — blocking

- **Question:** The current unconditional bullets "If it is in your current Weekly Focus, it stays there, marked Archived." / "…stays there until you change the plan in Weekly Focus." — removed, kept, or kept only when no week line shows? GF-07 and GOAL-AC-28 ask for the retained Weekly Focus entries; D45 and README say a line that does not apply is absent; the mockup drops them.
- **Why it matters:** decides whether a Goal in no plan (and an archive of a Goal completed this week, `weeks: []`) gets any Weekly Focus line.
- **Recommended:** Drop them; the data-driven lines replace them (mockup, D45). An archive with `weeks: []` then has no Weekly Focus line.

### Q3 [copy] — blocking

- **Question:** Week format and joining. Mockup shows ranges without the year ("Nov 23 – 29"); the delivered style is `formatCalendarRange` with the year ("Nov 23 – 29, 2026"). 2–5 ranges need joining ("A, B and C" / "A, B і C").
- **Why it matters:** ADR-020: a new style (no-year range, list join) is added in `features/i18n` with `en`/`uk` expectations.
- **Recommended:** Keep `formatCalendarRange` (one range style everywhere, ranges can cross a year); add one `formatList` (conjunction, `Intl.ListFormat`) in `features/i18n` with its spec.

### Q4 [states, copy] — blocking

- **Question:** Loading and failed-read presentation and texts in the goal dialogs; no mockup draws them (EPIC-02 Archive dialog is text only).
- **Why it matters:** the spec's states table and `en`/`uk` keys; must differ from the existing action-failure `Banner`.
- **Recommended:** Loading: one muted line in the list's place, "Checking your weekly plans…" / "Перевіряємо ваші тижневі плани…", `role="status"`; confirm `aria-disabled`. Failure: destructive `Banner` "Couldn't check your weekly plans." / "Не вдалося перевірити ваші тижневі плани." (`role="alert"`) with an `outline` Try again (`RefreshCw`, `common` label) that repeats the read; confirm stays `aria-disabled`.

### Q5 [a11y] — non-blocking

- **Question:** Focus during and after the read.
- **Why it matters:** keyboard users and screen readers (NFR-005).
- **Recommended:** Focus opens on Cancel and is never moved by the read; Try again keeps focus while it reloads (`keepFocus`); if it was on Try again when the read succeeds (the button disappears), focus goes to Cancel.

## Needs an ADR

None.

## Drift

- Mockup 09 state 10 merges the stays-line with the future weeks; README → EPIC-03 Dialogs and BR-010 (cont., D45) say separately — README wins (Q1).
- GF-07 / GOAL-AC-28 "retained Weekly Focus entries" vs D45 "a consequence that does not apply is not shown" — BRD wins; confirm in Q2.
- Module map `goals` (web) row gains the impact reads at HUMAN_ACCEPTANCE.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/09-goal-details.html` — states `complete` (10 Completion confirmation), `complete-pending`, `complete-error`, `archive` (14 Archive confirmation), `archive-pending`, `archive-error`: the lists with the week lines. No loading or failed-read state is drawn (README → EPIC-02 Archive dialog text).
