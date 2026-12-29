---
artifact_type: context
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:13:41Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: ca213dcf7f95 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: ff3d77a80b4d }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-12-web — Context

## Story in one line

The banner of a past week on Weekly Focus gets the link "Review and finalize this week" to the Reflection
page of that week, only when the week is not finalized and the api says that Reflection reviews it.

Not in this story: the Dashboard link (US-08-11-web, delivered), the Updated notice (US-08-13-web), the pass
in real Safari and the runbook (US-08-01-ops), any change of the api or of the Reflection page.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards. A `week` that is a valid date but not a Monday opens the week that contains it and the URL is corrected to its Monday; a value that is not a date opens the current week (D-06-06). Reflection differs on purpose (FR-040, D60).

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.

>   - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### D61

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### D69 (the Dashboard; for Q1)

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### A2

> `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### WR-AC-06, 48

> | WR-AC-06 | Navigation from Dashboard preserves the selected week context. |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

#### WR-AC-37, 38

> | WR-AC-37 | Finalization is allowed without a confirmed Weekly Plan. |
> | WR-AC-38 | Finalization is allowed without Contributions. |

#### §4 — week and status

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - Canonical overview URL: `/reflection`. Selected-week URL: `/reflection?week=YYYY-MM-DD`, where the value is the Monday date for the week (e.g., `/reflection?week=2026-11-02`).

> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### §11 — EPIC-06

> - The past-week banner of Weekly Focus (Past Week · Not Finalized) gets its link to `/reflection?week=<Monday>`, left to this epic by EPIC-06 (design README → EPIC-06 → Past weeks).

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-09

> 3. Distinguish `Past Week · Not Finalized` from `Past Week · Finalized`; Reflection availability follows EPIC-08.

#### §7, screen 14

> | 14 | Weekly Focus | `/weekly-focus?week=2026-11-02` | Past Week / Read-only | Distinguish **Past Week · Not Finalized** (Reflection available) vs **Past Week · Finalized** (historical records locked); Weekly Plan read-only in both. |

#### WF-AC-27, 31

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.

> - **WF-AC-31:** Reflection may finalize a past week without a confirmed plan.

### docs/adr/ADR-001-web-testing.md

#### Decision — what must be tested

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
>   under its text;

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan". The banner of a week that is not
>   finalized carries a link to its Reflection page (drawn with the EPIC-08 mockups).

#### EPIC-08 — Links from the earlier epics

> Links from the earlier epics, drawn with these mockups: **Review Week** of the Dashboard
> (EPIC-07 AD-AC-09) and the link of the past-week banner of Weekly Focus (EPIC-06 → Past weeks)
> open the week page.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.

#### D-08-06 item 6

>   6. The link of the past-week banner of Weekly Focus (epic §11): US-08-12-web. The banner must not
>      offer it before the first week of use (D61) and the planning state does not tell such a week,
>      so US-08-12-api adds the fact.

#### D-08-18

> tests seed kept values or finalize through the application

## Existing code

Paths under `apps/web/`; `focus/` = `src/features/focus/`.

| What | Where | Use |
| --- | --- | --- |
| `reviewable`: required boolean of `GET /focus/planning-state` | `packages/api-client/src/generated/types.gen.ts`; US-08-12-api `spec.md` | The one new fact: `true` for a past week from the first week of use on, finalized or not. Already generated; no error code or vector set is new |
| `getWeekPlanningState`, `PlanningState`, `toState` | `src/lib/api/get-week-planning-state.ts` | Builds its result field by field and drops `reviewable` today: the type, the shape check and the result need it |
| `WeekView`, `requireWeekView` | `focus/types.ts`, `focus/utils/require-week-view.ts` | `WeekView` = `PlanningState` + `today`, so it gets the field by itself. One `React.cache` read for all gates; no new read or BFF route |
| `WeekBannerGate` | `focus/components/week-banner-gate/index.tsx` | The place of the change: draws the past and the finalized banner, nothing for another week or a failed read |
| `Banner` (`action`) | `src/components/ui/banner/index.tsx` | `action` is drawn under the text; precedent with a link: `goals/components/goal-details-gate/goal-banner.tsx` |
| `reflectionWeekHref(locale, weekStart)` | exported by `src/features/reflections/index.ts` | The address; do not write a second one. Precedent: `analytics/components/review-week-gate/` |
| `focus.page.pastBanner` | `src/features/i18n/messages/{en,uk}.json` | Title and description of the banner; the new label goes beside them, in both files |
| `weekView(overrides)` | `src/test/fixtures/week-view.ts` | Typed `WeekView`: needs `reviewable` |
| `signUp`, `pastWeekData`, `moveBackWeeks`, `lastWeek`, `finalizeShownWeek` | `e2e/sign-up.ts`, `e2e/past-weeks.ts` | After `pastWeekData` last week is reviewable and not finalized. For a new account that is not moved, last week is before its first week of use |

Traps:

- `get-week-planning-state.spec.ts` compares the whole result (`toEqual`) with its `body` without
  `timeZone`: `body` needs `reviewable`.
- `reviewable` is `true` for a finalized week too: the link needs `reviewable` and not `finalized`.
- `e2e/` has no check of the Weekly Focus page itself yet.
- Browser checks: Tab reaches links in WebKit with `Alt+Tab` (`e2e/dashboard.browser-spec.ts`). A week is
  finalized through the page, never by SQL (D-08-18).
- `text-primary` on `--info-soft` is 4.69:1 (calculated from `theme.css`), above 4.5:1; `theme.spec.ts` does
  not list that pair.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What is the text of the link? | "Review and finalize this week" / «Переглянути й фіналізувати цей тиждень» | `weekly-focus.js` of the approved mockups, line 787; story AC-1 |
| R2 | Where does it stand and how does it look? | Under the text of the banner, a text link (`link` utility), no icon and no button. The banner keeps its info tone, title and text | the same line; README → Foundations, Messages |
| R3 | When is it shown? | `kind` is `past`, `reviewable` is `true` and `finalized` is `false`. Otherwise absent, not disabled | story AC-1, AC-2; D-08-06 item 6; US-08-12-api AC-1, AC-2 |
| R4 | Also without a plan or without time? | Yes: the banner does not depend on either, and such a week can be finalized | WR-AC-37, WR-AC-38, WF-AC-31 |
| R5 | On which tabs? | On Plan, Comparison and History: the banner stands above the tabs and stays on every tab of the week | `weekly-focus/page.tsx`; note of the mockup state `past` |
| R6 | Which week does it open? | The api's `weekStart` as `/<locale>/reflection?week=<Monday>`; the web computes no date | WR-AC-06, ADR-014 → Web |
| R7 | May `focus` import `reflections`? | Yes, through `index.ts`: `reflections` imports only `auth`, `contributions` and `i18n`, and none of them, nor `goals`, imports `focus`, so there is no cycle | the imports of these features; web-patterns §8 |
| R8 | Does the link need the leave guard (`GuardedLink`)? | No: the plan form needs a `plannable` week, so a past week never holds unsaved changes. `no-actual-data.tsx` on the same page uses a plain `Link` | BR-020; `focus/components/week-tab-gate/`; web-patterns §13 |
| R9 | What if the planning state has no `reviewable` or it is not a boolean? | The answer is malformed, as for every other field: `unexpected`, the page's Load error, no banner | `toState`; web-patterns §7 |
| R10 | What do a failed read and a failed re-read of a shown week show? | As delivered: no banner, and the Load error in the tab. The story keeps this; the server-read week page of Reflection does the same | `WeekBannerGate`, `WeekTabGate`; module map, row `reflections` (web) |
| R11 | What does Back from the finalized week show? | By the code, the finalized banner without the link: `router.refresh()` after the finalization drops the pages kept for Back. Back before the server answered may show the old banner until the next read; accepted for the Dashboard in US-08-11-web (C1), the mechanism is the same | US-08-11-web `context.md` R9, `clarification.md` C1 |

## Questions for the human

### Q1 [copy] — not blocking

- **Question:** For a past week before the first week of use the badge reads "Past week · Not finalized" and
  the banner says "The week is not finalized yet, so its time can still be corrected in Contributions." Such
  a week can never be finalized. Do these texts stay, only without the link?
- **Why it matters:** "yet" promises a step the user will not find. The Dashboard shows no finalization
  status for such a week (BRD D69) and says that it has no review; no source says this for Weekly Focus. A
  change adds a third banner text and badge in `en` and `uk`, with their tests.
- **Recommended:** keep the texts. AC-2 asks only for no link, FR-032 names two labels for past weeks, and
  the sentence about correcting the time is true for that week.

## Needs an ADR

None.

## Drift

- The note of the mockup state `past` (`11-history-comparison.html`, line 189) says that EPIC-08 adds
  "Go to Reflection"; the approved drawing (`weekly-focus.js`) and the story say "Review and finalize this
  week". The story and the drawing are followed.
- The epic packet holds older text of README → Foundations — Tables and → EPIC-08. The story has no table;
  the paragraph on the links is quoted from the README as it is now.
- The module map, row `focus` (web), does not name the link: to be updated at the acceptance of this story.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` — with the link: `past`,
  `past-comparison`, `past-empty`; without it: `past-finalized`. A week before the first week of use is not
  drawn.
- `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` — `pastBanner`, lines 770–789.

The link leads to `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html`, delivered.
