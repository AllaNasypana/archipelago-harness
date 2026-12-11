---
artifact_type: context
story: US-00-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T08:55:37Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-00-24-web — Context

## Story in one line

On the Goals List, Clear filters removes itself and today leaves the focus nowhere (runbook GL-6,
WCAG 2.4.3); after it the focus must land on the first filter control of the bar, the Status
select (D-03-48), with no other change to the clear behaviour, to Back, or to the visible UI. The
same rule binds the Contributions filters (US-04-09-web), so the mechanism should be one a second
list can take over.

## Sources

### docs/stories/epic-03/decisions.md

#### D-03-48 — Decision

> - **Decision:** Clear filters removes itself, and today no element holds the focus afterwards
>   (runbook GL-6; WCAG 2.4.3). After Clear filters the focus moves to the first filter control of
>   the bar (Status on the Goals List). Delivered by a `US-00` web story at the start of EPIC-04,
>   before its first filtered list, which follows the same rule; runbook GL-6 then expects that
>   landing.

#### D-03-48 — Affects

> - **Affects:** EPIC-04 (a `US-00` web story), every later list with Clear filters

### docs/stories/epic-04/decisions.md

#### D-04-01 — item 2

> 2. **Focus after Clear filters** (D-03-48): the focus moves to the first filter control of the
>    bar → US-00-24-web, before the first filtered list of this epic (US-04-09-web), which
>    follows the same rule.

#### D-04-11 — GL-6 re-run (not this story)

> re-runs the rows the foundation stories change: GL-6 (now the focus lands on the first filter,
> D-03-48) and the Deadline rows of the Goal forms (GF-1, GF-2, GF-6; DatePicker, D-03-50). Web
> stories cannot write `docs/runbooks/`.

### docs/product/archipelago-business-requirements.md

#### FR-017 — Acceptance criteria

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-16

> - **GOAL-AC-16:** Changing filters updates the URL without a full page reload.

#### GOAL-AC-17

> - **GOAL-AC-17:** Refresh and Back/Forward restore the selected filters from the URL.

#### GOAL-AC-18

> - **GOAL-AC-18:** Clear filters removes filter parameters; invalid values are handled gracefully.

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 — Clear Filters

> - **Clear Filters** removes filter parameters.

#### CON-AC-38

> - **CON-AC-38:** Clear Filters removes filtering parameters.

### docs/design/README.md

#### EPIC-03 — Filters

> - **Filters.** The archive view (`view`) is the row of pill links of the Projects List; Status,
>   Project and Priority are three selects; Clear filters appears when the URL has a filter
>   parameter.

#### EPIC-03 — Empty states

> - **Empty states.** Archived view: "No archived goals" with Clear filters (inventory row 3); any
>   other filter with no result: "No goals match these filters" with Clear filters; no Goal in the
>   Workspace: "No goals yet" with Create Goal and no filters.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

No other ADR binds this story: no api call, no string, no date, no list read change.

## Existing code

| What                                                                                                                                                                                                                                                                                                                 | Where                                                                                                                                             | Use                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Filter bar: view pills (`nav`), then Status, Project, Priority `Select`s with `data-filter`, then Clear filters (`ButtonLink`, `ghost`, default `scroll`) when `clearHref` is set                                                                                                                                    | `apps/web/src/features/goals/components/goal-filter-bar.tsx`                                                                                      | the bar's Clear filters; target control `[data-filter="status"]` |
| `useGoalFilters`: parses the URL, `rootRef`, an effect on `[href]` that focuses the marked control inside `rootRef`, `handleSelect` (marks, then `router.push(…, { scroll: false })` in `startTransition`), `handlePillNavigate` (marks from `onNavigate`), `clearHref` = `goalListHref(locale, { view: 'active' })` | `apps/web/src/features/goals/hooks/use-goal-filters.ts`                                                                                           | extend; Clear sets no mark today                                 |
| `markGoalFilterFocus` / `takeGoalFilterFocus`: module-level pending mark `{ control, href }`; taken only when `href` matches, always cleared                                                                                                                                                                         | `apps/web/src/features/goals/utils/pending-goal-filter-focus.ts`; types `GoalFilterControl`, `GoalFilterFocusTarget` in `features/goals/types.ts` | the existing focus-after-navigation mechanism to reuse           |
| Empty block with its own Clear filters (`ButtonLink`, `outline`), a server component (`getMessages`, no `'use client'`)                                                                                                                                                                                              | `apps/web/src/features/goals/components/goal-list-filtered-empty.tsx`, rendered by `goal-list-empty-gate.tsx`                                     | see Q1                                                           |
| `GoalFilterGate` returns `null` (no bar) when the URL has no filter and the Workspace has no Goal (`requireNoGoalsYet`)                                                                                                                                                                                              | `apps/web/src/features/goals/components/goal-filter-gate.tsx`, `utils/require-no-goals-yet.ts`                                                    | see Q2                                                           |
| Page: header, filter gate and empty gate each in `<Suspense>`; rows in the `(list)` layout                                                                                                                                                                                                                           | `apps/web/src/app/[locale]/(protected)/goals/(list)/page.tsx`, `layout.tsx`                                                                       | no route change expected                                         |
| `Select` spreads extra props (`data-filter`) onto its trigger                                                                                                                                                                                                                                                        | `apps/web/src/components/ui/select.tsx`                                                                                                           | the focus target is the trigger                                  |
| `focusPageTitle()`                                                                                                                                                                                                                                                                                                   | `apps/web/src/lib/utils/focus-page-title.ts`                                                                                                      | fallback landing per pattern 9a (Q2)                             |
| Focus-mark specs                                                                                                                                                                                                                                                                                                     | `apps/web/src/features/goals/hooks/use-goal-filters.spec.tsx`, `components/goal-filter-bar.spec.tsx`                                              | extend, same style                                               |
| `Link` `onNavigate` (client navigations only, not modified clicks) and `scroll` (default keeps position unless the page is out of view)                                                                                                                                                                              | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md` → `onNavigate`, `scroll`                                     | cite in spec and plan                                            |

No other list has Clear filters today: the Projects List has only its `status` pill links.

## Answered by the repository

| #   | Question                                                               | Answer                                                                                                 | Source                                   |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| R1  | Which control is "first" when the view pills render above the selects? | Status: the owner named it; the pills are a navigation row, not the first control                      | D-03-48                                  |
| R2  | Does the clear destination change?                                     | No: `/<locale>/goals` (Active view, no params) as today                                                | GOAL-AC-18, `useGoalFilters` `clearHref` |
| R3  | Does Back after clearing force the focus (AC-3)?                       | No, if the mark is used: it is taken once and only for the cleared `href`, so a Back render finds none | `pending-goal-filter-focus.ts`           |
| R4  | New strings?                                                           | None: the Status select already has its sr-only label (`goals.list.filters.statusLabel`)               | `goal-filter-bar.tsx`                    |
| R5  | Runbook GL-6 and the promotion of the rule?                            | Not in this story: GL-6 by US-04-15-ops; pattern 04 and design README at HUMAN_ACCEPTANCE              | D-04-11, story Notes                     |
| R6  | What proves the landing?                                               | A jsdom spec proves the focus move; the real browser landing is the keyboard pass (US-04-15-ops)       | pattern 12 "Keyboard rules"              |
| R7  | Does Tab after the landing go on in visual order (AC-2)?               | Yes by DOM order: Status → Project → Priority, then the list; Clear filters is gone                    | `goal-filter-bar.tsx`                    |

## Questions for the human

### Q1 [states] — blocking

- **Question:** The Goals List has a second Clear filters, in the empty blocks "No archived goals"
  and "No goals match these filters". It removes itself too. Should it also move the focus to
  Status?
- **Why it matters:** AC-1 says only "Clear filters". D-03-48 says "After Clear filters", and the
  design README lists both controls. The empty-block control is a server component, so it needs a
  small client part to set the mark. This adds a component and its tests.
- **Recommended:** Yes, the same landing for both. Each loses the focus the same way (D-03-48,
  WCAG 2.4.3), and the empty block is in mockup states 03 Empty · Archived and Empty · filtered.

### Q2 [states] — non-blocking

- **Question:** With no Goal in the Workspace, `/goals?view=archived` shows the bar and "No
  archived goals". Clear filters then leads to "No goals yet", which has no filter bar. Where does
  the focus go then?
- **Why it matters:** The Status control does not exist after that Clear. The AC needs a defined
  landing, or the focus is lost again.
- **Recommended:** The page title, through `focusPageTitle()`. This is the pattern 9a rule for an
  action that removes its trigger.

### Q3 [a11y] — non-blocking

- **Question:** Should the Clear link stop the page scrolling (`scroll={false}`, as the selects
  already push), and should the landing focus avoid scrolling (`focus({ preventScroll: true })`)?
- **Why it matters:** AC-2 says "nothing else on the page moves". The default `Link` scroll can
  jump to the top when the page is out of view (`link.md` → `scroll`).
- **Recommended:** Use `scroll={false}` on Clear, as the selects do. Use a plain `.focus()`,
  because the Status control must come into view.

### Q4 [scope] — non-blocking

- **Question:** Should the mechanism stay in `features/goals`, or move now to `src/hooks/` for
  US-04-09-web?
- **Why it matters:** The story note asks for reuse. `apps/web/AGENTS.md` moves shared code to
  `hooks/` "only after a second feature needs it".
- **Recommended:** Keep it in `features/goals` and extend the existing mark. US-04-09-web, the
  second user, moves it to `src/hooks/`, as D-04-07 did for the paged-list hook. The promoted
  pattern 04 line states the rule, not the code.

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/01-goals-list.html`, states:
  - 02 Filtered → 01 Default: the bar's Clear filters (ghost) and the bar after it.
  - 03 Empty · Archived and Empty · filtered: the empty-block Clear filters (outline; Q1).
  - Empty · no goals: no bar (Q2).
