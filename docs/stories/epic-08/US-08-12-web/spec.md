---
artifact_type: specification
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:18:10Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
risk: normal
---

# US-08-12-web — Open the review of a past week from Weekly Focus

## Summary

The banner of a past week on Weekly Focus gets the link "Review and finalize this week", which opens
the Reflection page of that week. It is there only when the api says that Reflection reviews the week
(`reviewable`) and the week is not finalized. Nothing else on the page changes.

## Acceptance criteria

- **AC-1** Given a past week that Reflection reviews and that is not finalized, with or without a plan
  or recorded time, on the Plan, Comparison or History tab, then its banner has one link "Review and
  finalize this week" under the text, and activating it opens `/<locale>/reflection?week=<Monday>` of
  that week. _(story AC-1; epic §11 EPIC-06; WR-AC-06, WR-AC-37, WR-AC-38, WF-AC-31; R1–R7)_
- **AC-2** Given a finalized week, or a past week before the first week of use, when Weekly Focus reads
  that week, then the banner has no link, also not a disabled one. Titles, texts and badges stay as
  delivered in both cases. _(story AC-2; WR-AC-48, BR-028, D61, D-08-06 item 6; C1)_
- **AC-3** Given an answer of the planning state in which `reviewable` is missing or not a boolean,
  then it is a failed read as for every other field: no banner and no link, and the Load error in the
  tab. _(clarification, Spec checklist; R9, R10; web-patterns §7)_

## Out of scope

| Item | Reason |
| --- | --- |
| A separate badge or banner text for a week before the first week of use | C1 |
| The Dashboard's link and its missing status for such a week (D69) | US-08-11-web, delivered |
| The Updated notice | US-08-13-web |
| The pass in real Safari and the runbook (D-08-01 item 4) | US-08-01-ops |
| The api, the Reflection page and its URL rules (FR-040, D60), finalizing (BR-029) | unchanged; the link only leads there |
| Planning rules and read-only past weeks (BR-020, WF-AC-27), the week in the URL and the two labels (FR-032, WF-09, EPIC-06 §7 screen 14) | delivered, unchanged |

## Design — web

### Route

| Part | Decision |
| --- | --- |
| `/[locale]/weekly-focus` | unchanged: `WeekBannerGate` already stands above the tabs in its own `<Suspense>`, on every tab |
| Target | `/[locale]/reflection?week=<Monday>`, delivered (US-08-02-web) |
| Navigation | plain `Link` of `next/link`, default props (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`). No `GuardedLink`: `WeekTabGate` renders the plan form only for a `plannable` week (R8) |

### Components

| File | Role | Change |
| --- | --- | --- |
| `src/lib/api/get-week-planning-state.ts` | api adapter | `PlanningState` gets `reviewable: boolean`; `toState` checks that it is a boolean and returns it |
| `src/features/focus/components/week-banner-gate/index.tsx` | gate (Server Component) | for a `past` view (its guard, unchanged) with `reviewable` and not `finalized`, passes the link to `Banner` as `action`; otherwise no `action` |
| `src/features/i18n/messages/en.json`, `uk.json` | strings | one key |
| `src/test/fixtures/week-view.ts` | fixture | `weekView` gets `reviewable: false`, true to its current week |

- `WeekView` (`focus/types.ts`) is `{ today } & PlanningState` and `requireWeekView` spreads the state,
  so both carry the field without a change.
- Reused: `Banner` (`action`, drawn under the description) and `reflectionWeekHref(locale, weekStart)`,
  imported from `@/features/reflections` (its `index.ts`). No cycle: `reflections` imports `auth`,
  `contributions` and `i18n`, and none of these, nor `goals`, imports `focus` (R7).
- No new component, hook, util, type or `components/ui` change.

### Form

None.

### UI states

| State | The banner shows |
| --- | --- |
| Past, reviewable, not finalized | info tone, delivered title and text, the link under the text |
| Past, finalized (`reviewable` is `true` too) | the delivered finalized banner, no link |
| Past, before the first week of use | the delivered not finalized title and text, no link (C1) |
| Current or future week | no banner, as delivered |
| Loading | nothing in the banner's place, as delivered (`fallback={null}`) |
| Failed read, also a failed re-read of a shown week | no banner; the Load error in the tab, as delivered (R10) |
| Back to this page after the week was finalized through the link | the finalized banner, no link. Back before the server answered the finalization may show the old banner until the next read (R11; accepted for the same mechanism in US-08-11-web, C1) |

There is no disabled or pending state of the link.

### Design

| Point | Decision |
| --- | --- |
| Mockups | `11-history-comparison.html`: `past`, `past-comparison`, `past-empty` with the link, `past-finalized` without; drawing in `weekly-focus.js`, `pastBanner` |
| Corrections | README → EPIC-06 → Past weeks; → EPIC-08, Links from the earlier epics; → Foundations, Messages (one link under the text). The label is the drawing's, not "Go to Reflection" of the mockup note (context, Drift) |
| Look | text link with the `link` utility at `text-sm`, the size of the banner's text; no icon, not a button (R2) |
| Tokens | none new; the link takes the orange accent (NFR-007). `--primary` and `--primary-active` on `--info-soft` are a new pair for the `theme.spec.ts` list (§9, §9a): 4.69:1 and 8.49:1, calculated from `theme.css` |

### Strings

Both files in the same change (BR-032).

| Key | `en` | `uk` |
| --- | --- | --- |
| `focus.page.pastBanner.review` | Review and finalize this week | Переглянути й фіналізувати цей тиждень |

`pastBanner.title`, `pastBanner.description`, `finalizedBanner` and `badge` do not change (C1).

### BFF and data

| Point | Decision |
| --- | --- |
| Read | the existing `GET /api/v1/focus/planning-state?week=` through `getWeekPlanningState`, once per render (`requireWeekView`, `React.cache`). No new request, BFF route or query |
| `reviewable` | taken as the api gives it (US-08-12-api, Response DTO); the web does not work out the first week of use (epic §4, ADR-014 → Web) |
| Address | the `weekStart` of the api's answer, not the text of the URL; no date is computed |
| Errors | no new code. A malformed answer is `unexpected` (AC-3); `400` and `session_*` as delivered |
| Session, cookies | no effect |

### Accessibility

| Point | Decision |
| --- | --- |
| Keyboard path (NFR-005) | from "Go to the current week" of the week control: Tab → the link; Tab → the Plan tab; Shift+Tab → the link; Enter → the Reflection page of the week. In WebKit `Alt+Tab` in place of Tab |
| Name | the visible text; it says what opens without its surroundings |
| Not colour alone | the status stays in the badge and the banner title as text; the link stands on its own line, not inside a sentence |
| Focus | `focus-ring` from the `link` utility; the link takes no focus by itself |
| 320 px (NFR-006) | the label wraps inside the banner; no horizontal page scroll in `en` and `uk` |

## Tests

Components are queried by role and name (ADR-001); browser checks follow ADR-021.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: the link, `en` and `uk` | component | the banner of a past, reviewable, not finalized week has exactly one link, with the Strings name and `href` `/<locale>/reflection?week=<weekStart of the view>`, also when the `week` of the URL is another text; title and text as delivered |
| AC-1: Comparison and History tab | component | `WeekBannerGate` with `tab=comparison` and with `tab=history` renders the link |
| AC-2: finalized and `reviewable: true` | component | the finalized title and text, no link |
| AC-2: not finalized and `reviewable: false` | component | in `en` and `uk` the delivered not finalized title and text, no link |
| AC-3: `reviewable` carried | unit | `getWeekPlanningState` returns `true` and `false` as the api gave them |
| AC-3: `reviewable` missing, `null`, a string | unit | `getWeekPlanningState` answers `unexpected` |
| Design, Tokens | unit | `primary` and `primary-active` on `info-soft` reach 4.5:1 (`theme.spec.ts`) |
| AC-1: keyboard path (NFR-005) | browser check, three projects | the focus after each step of the Accessibility row; Enter ends on `/en/reflection?week=<Monday>` with the Pending badge in the page title |
| AC-2: Back after the finalization | browser check | open the link, finalize through the page, Back: Weekly Focus of that week with the finalized banner and no link |
| AC-1, AC-2: 320 px, `en` and `uk` (NFR-006) | browser check | `scrollWidth <= clientWidth` with the not finalized banner and its link, with the finalized banner, and, for a new account that was not moved back, with the banner of last week, which has no link |

Covered by existing tests, no new row:

| Case | Test |
| --- | --- |
| No banner in the current or a future week; no banner on a failed read | "shows no banner for %s (AC-5)", "shows no banner when the week could not be read (AC-7)" in `week-banner-gate/index.spec.tsx` |
| The Load error in the tab on a failed read (AC-3) | "keeps the %s card heading and shows the Load error inside it when the week could not be read (AC-7)" (Plan, History) and "reads none and shows the Load error when the week view failed (AC-6)" (Comparison) in `week-tab-gate/index.spec.tsx` |
| A failed planning state becomes the failed read (AC-3) | "answers null, the Load error, for a planning state %s (AC-7)" in `require-week-view.spec.ts` |
| The badges of a past and a finalized week, `en` and `uk` (AC-2); `weekBadgeKind` does not read `reviewable` | "shows the %s badge in en and uk, in its tone, by text (AC-5)" in `week-badge-gate/index.spec.tsx` |
| No banner while loading | "stands a skeleton control and a skeleton card in for the gates, with no badge or banner (AC-7)" in `weekly-focus/page.spec.tsx` |
| The address of the week page | "keeps the %s prefix and names the Monday (AC-4)" in `reflection-week-href.spec.ts` |

With or without a plan or time (AC-1) has no row of its own: `WeekBannerGate` reads only the planning
state, which holds neither.

## Open points

- The browser checks make a past week with `pastWeekData` and finalize with `finalizeShownWeek`
  (`e2e/past-weeks.ts`), never by SQL (D-08-18, D-08-04). For a new account that is not moved back, last
  week is before the first week of use (A2).
- At `HUMAN_ACCEPTANCE` the `focus` row (web) of `docs/architecture/module-map.md` should name the link
  and the import of `reflections`.
