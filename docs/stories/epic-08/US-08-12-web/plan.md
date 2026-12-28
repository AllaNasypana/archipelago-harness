---
artifact_type: implementation_plan
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:25:58Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
---

# US-08-12-web — Plan

## Approach

The api adapter carries the delivered `reviewable` field into `PlanningState`, so `WeekView` gets it with no
further change. `WeekBannerGate`, which already draws the past-week banner, passes one plain `Link` as the
`Banner`'s `action` when the week is reviewable and not finalized. The address comes from the existing
`reflectionWeekHref`. No new component, util, read, route or generated file.

## Changes

Paths under `apps/web/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/lib/api/get-week-planning-state.ts` (modify) | `PlanningState` gets `reviewable: boolean` beside `finalized`; `toState` refuses a non-boolean and returns the value (spec → Components) | AC-1, AC-3 |
| 2 | `src/test/fixtures/week-view.ts` (modify, **written by TEST_FIRST**) | `weekView` default `reviewable: false` | AC-1, AC-2 |
| 3 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | key `focus.page.pastBanner.review` (spec → Strings) | AC-1 |
| 4 | `src/features/focus/components/week-banner-gate/index.tsx` (modify) | past-week guard unchanged; when `view.reviewable && !view.finalized`, pass `action`: a `next/link` `Link`, `href={reflectionWeekHref(locale, view.weekStart)}` (from `@/features/reflections`), `className="link text-sm"`, text from #3; otherwise no `action`. Update the doc comment | AC-1, AC-2 |

## Impact

- `reflectionWeekHref` makes `focus/index.ts` load `reflections/index.ts`. No cycle (spec → Components);
  the gate is not exported by `focus/client.ts` or `server.ts`. Specs that load the real `focus` index
  (analytics, onboarding) need no planned setup change; the full test run confirms it.
- Setup only: the fixture (#2) covers every `weekView()` user (`require-week-view.spec.ts`, the `week-control`
  and gate specs). Until #1, `typecheck` fails on the fixture's extra property: expected in the red run.
- Unchanged: titles, texts and badges; no banner in the current or a future week or on a failed read; the
  Load error in the tab (R10); `Banner`; the read, still one per render (`requireWeekView`, `React.cache`).
- Writes: none, so no retry or concurrency case. Back before the server answered a finalization may show the
  old banner and link until the next read (spec → UI states; spec-review F2): accepted by the spec, no code.
- spec-review F1 (text link about 20 px high): the shared link look is kept, no change in this story.
- At `HUMAN_ACCEPTANCE`: the module map `focus` row (web) names the link and the import of `reflections`.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 6 | Suspense | the link is drawn by the existing gate in its own `<Suspense fallback={null}>`; no new boundary or read: #4 |
| 7 | BFF errors | a malformed `reviewable` is `unexpected` in the one adapter, as every field: #1 |
| 8 | File roles | adapter in `lib/api`, gate only renders, `reflections` imported through `index.ts`: #1, #4 |
| 9 | Styles | `link` is the shared home, `text-sm` only sets the size; `.icon-link` does not apply (no icon); no new class or token: #4 |
| 9a | Interactive | navigation is a `Link` with the `link` utility (focus ring, states); new contrast pairs `primary` and `primary-active` on `info-soft` go into `theme.spec.ts`: #4 |
| 10 | Localization | one key in both files; the address keeps the locale prefix: #3, #4 |
| 12 | Tests | component tests by role and name; past weeks by `moveBackWeeks` through `pastWeekData`, finalizing through the page: matrix |
| 13 | Navigation | plain `Link`, no `GuardedLink` (a past week holds no unsaved form, R8), no `window` API: #4 |

## Decisions

- No new library, pattern or project-wide decision; no ADR needed.
- `Link` with `href` only, default props:
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`.

## AC → test matrix

Green before the code, by design: the no-link component cases, the two `theme.spec.ts` pairs (the tokens
exist) and the 320 px new-account case. Red: the link cases, the carried `reviewable`, its malformed cases,
the keyboard and Back checks and the 320 px states that look for the link first.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | component | `src/features/focus/components/week-banner-gate/index.spec.tsx` | past, reviewable, not finalized, `en` and `uk`: exactly one link, name, `href` from the view's `weekStart` while the URL `week` is another text, delivered title and text; the same link with `tab=comparison` and `tab=history` |
| AC-2 | component | same file | finalized with `reviewable: true`: finalized texts, no link; not finalized with `reviewable: false`, `en` and `uk`: not finalized texts, no link |
| AC-3 | unit | `update` `src/lib/api/get-week-planning-state.spec.ts` | the shared `body` gets `reviewable: false` (without it every "returns unexpected for a 200 with %s" case would pass on the missing field alone), so the expected result of "returns the planning state of the api without the time zone" and of the three "keeps null for %s" cases holds it; new: `true` and `false` carried as given; missing, `null`, a string → `unexpected` |
| AC-1 | unit | `src/styles/theme.spec.ts` | rows `primary` on `info-soft` 4.5, `primary-active` on `info-soft` 4.5 (spec → Design, Tokens) |
| AC-1 | browser | `e2e/weekly-focus.browser-spec.ts` (create) | keyboard path of spec → Accessibility on last week, not finalized: from "Go to the current week" Tab → link, Tab → Plan tab, Shift+Tab → link, Enter → `/en/reflection?week=<Monday>` with the Pending badge in the `h1`; WebKit `Alt+Tab` |
| AC-2 | browser | same file | open the link, finalize (`finalizeShownWeek`), Back: Weekly Focus of that week, finalized banner, no link |
| AC-1, AC-2 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` | 320 px, `en` and `uk`, no horizontal scroll: not finalized banner with its link; finalized banner; a new account not moved back, banner of last week, no link |

The covered-by-existing-tests table of `spec.md` → Tests holds unchanged. Browser data: `signUp`, then
`pastWeekData` (or only `lastWeek` for the week before the first week of use), no SQL (D-08-18). No manual,
deferred row.

## Checks

Beyond the baseline, with `pnpm db:up`, `pnpm dev` and the display on:
`caffeinate -d -u pnpm --filter @archipelago/web test:browser weekly-focus no-horizontal-scroll`
