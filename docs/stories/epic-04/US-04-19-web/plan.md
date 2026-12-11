---
artifact_type: implementation_plan
story: US-04-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T13:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
---

# US-04-19-web — Plan

Paths are under `apps/web/src/`; `F/` = `features/contributions/`.

## Approach

The BFF Create answer grows from `{ id }` to the saved fields plus the entry's week read from the api (`GET /weeks/of`, spec AC-6), so the web computes no week (ADR-014 → Web). The browser parses it into a `SavedContribution`, and `useContributionForm` hands it to a feature-local context owned by `AddContribution`, the common client ancestor of the server-rendered dialog slot and the page. A server region (`role="status"`, always mounted, outside any Suspense) sits between the filter bar and the range line; a Suspense-wrapped gate reads the api's current week and renders a client line. The line is derived, never synced: a pure `savedOutsideReason` compares the stamped entry with filters parsed from `useSearchParams`. The stamp keeps pathname and search of the save; an effect clears it on mismatch and a `useLayoutEffect` cleanup clears it when the owner is hidden (spec State, AC-5). No new library.

## Changes

Ordered as the implementor works (types → utils → requests → context and hooks → components → route → BFF).

1. `F/types.ts` (modify): add `SavedContribution`, `SavedContributionStamp`, `SavedContributionValue` (fields: spec State); `CreateContributionOutcome` `created` becomes `{ kind: 'created'; saved: SavedContribution | null }`. No runtime code. (AC-1–6)
2. `F/utils/to-saved-contribution.ts` (create): `toSavedContribution(body: unknown): SavedContribution | null`. `date`, `goalId`, `projectId` must be strings, else `null`; `week` set only when both week strings are present. Pure, so the request file stays one fetch (pattern 8). (AC-1, AC-3)
3. `F/requests/post-create-contribution.ts` (modify): on `200`/`201` return `{ kind: 'created', saved: toSavedContribution(await response.json().catch(() => null)) }`; a malformed or `{ id }` body gives `saved: null` (the save stands). (AC-1–3)
4. `F/utils/saved-outside-reason.ts` (create): `savedOutsideReason(entry: Pick<SavedContribution, 'date' | 'goalId' | 'projectId'>, filters: ContributionFilters, currentWeek: Today): 'dates' | 'filters' | null`; rules in spec Components (bounds, lexical compare, dates first, lowercase ids, reversed pair). (AC-1, AC-2)
5. `F/utils/saved-week-href.ts` (create): `savedWeekHref(locale: Locale, entryWeek: { weekStart: string; weekEnd: string }, currentWeek: Today): string` via `contributionListHref`; `{}` when the `weekStart`s are equal, else `{ from, to }`. (AC-3)
6. `F/components/saved-contribution-context.ts` (create): `SavedContributionContext = createContext<SavedContributionValue | null>(null)`, next to its components like `components/ui/toast-pause-context.ts`. (AC-4, AC-5)
7. `F/hooks/use-saved-contribution-state.ts` (create): `useSavedContributionState(): SavedContributionValue`. `report` stamps `window.location.pathname` and `new URLSearchParams(window.location.search).toString()`, read inside the handler (pattern 13); `report(null)` clears; `useLayoutEffect(() => () => clear(), [])`. (AC-4, AC-5)
8. `F/hooks/use-saved-contribution.ts` (create): `useSavedContribution(): SavedContributionValue` = `use(context)`; throws without the Provider (pattern 5). (AC-4, AC-5)
9. `F/components/add-contribution.tsx` (modify): one call of #7; wrap `FormDialog` in `<SavedContributionContext value={value}>`; update the doc comment. (AC-4, AC-5)
10. `F/hooks/use-contribution-form.ts` (modify): read `report` from #8; on `created`: `hasSucceeded.current = true; await leave(); report(outcome.saved); close();`. Every created outcome is reported. (AC-1, AC-2, AC-4)
11. `F/hooks/use-contribution-saved-line.ts` (create): `useContributionSavedLine(locale: Locale, currentWeek: Today | null)` returns `{ text; href: string | null; handleShowWeek(event); handleClose() } | null` (null cases: spec State). Reads `useSearchParams`, `usePathname`, the context, `useFormDialogValue().openerRef` and `useI18n` at its top; an effect clears a stale stamp (search or pathname differs). `handleShowWeek`: unless `isModifiedClick`, `markFilterFocus({ control: 'from', href })`. `handleClose`: `clear()`, then `restoreFocus(openerRef.current)` (its `main h1` fallback is C4's page title). Text: `formatMessage` with `formatCalendarDate(locale, date)`. (AC-1–5)
12. `F/components/contribution-saved-line.tsx` (create): `'use client'`; `ContributionSavedLine({ locale, currentWeek }: { locale: Locale; currentWeek: Today | null }): ReactElement | null`. One hook call; box classes, `CircleCheck`, `<p>` with the text and a `next/link` (`link` utility, `scroll={false}`), ghost `iconSm` Close with `X` and an `sr-only` label (spec Design). (AC-1–4)
13. `F/components/contribution-saved-gate.tsx` (create): async `ContributionSavedGate({ locale }: { locale: Locale })`; `requireTodayWeek(locale)`, renders #12; like `ContributionRangeTotalGate`. (AC-1, AC-4)
14. `F/components/contribution-saved-region.tsx` (create): server markup, `<div role="status" className="empty:-mt-6">` outside any Suspense, containing `<Suspense fallback={null}>` around #13. The implementor checks the real column gap before fixing `-mt-6`. (AC-4)
15. `F/index.ts` (modify): export `ContributionSavedRegion`. (AC-4)
16. `app/[locale]/(protected)/contributions/(list)/layout.tsx` (modify): insert `<ContributionSavedRegion locale={locale} />` between `{children}` and the range-total Suspense; extend the doc comment. (AC-4)
17. `lib/api/get-week-of.ts` (create): `getWeekOf(date: string): Promise<Result<{ weekStart: string; weekEnd: string }>>`, `server-only`, like `get-today.ts`: GET `'/api/v1/weeks/of' satisfies GetWeekOfDateData['url']`, `date` URL-encoded; shape-check two `YYYY-MM-DD`; expected `400 validation_failed` and `401 session_invalid/expired`; never throws or logs. (AC-6)
18. `lib/api/create-contribution.ts` (modify): return `Result<CreatedContribution>` (`{ id, date, goalId, projectId }`, strings, shape-checked, from `201` and `200`); export `CreatedContribution`; an unreadable body is `unexpectedFailure`; failure mapping unchanged. (AC-6)
19. `app/api/contributions/route.ts` (modify): `POST`, after `ok`, `getWeekOf(result.data.date)` (the api's date, D-04-24); answer `201` with `{ ...result.data, ...(week.ok ? week.data : {}) }`. A failed week read never reaches `sessionFailureResponse`; `withSameOrigin` and the failure paths unchanged. (AC-6)
20. `features/i18n/messages/en.json`, `uk.json` (modify): `contributions.list.saved.{outsideDates,outsideFilters,showWeek}` (texts: spec Strings); Close reuses `contributions.form.close`. (AC-1, AC-3)
21. `styles/theme.spec.ts` (modify): add pairs `['primary', 'success-soft', 4.5]` and `['muted-foreground', 'success-soft', 3]` to the existing `it.each`. If a pair fails, stop: a token change is not in the spec. (AC-4)

## Impact

- Existing expectations that change (a contract change, not a repair): the BFF `POST` answer, the `createContribution` result, the `created` outcome, the layout tree. Each is `update` in the matrix.
- `use-contribution-form.spec.tsx`, `add-contribution.spec.tsx` and `test/contribution-form-harness.tsx` need no change: their `{ id }` mocks give `saved: null`, and `AddContribution` provides the context. A form rendered outside `AddContribution` now throws; none exists today (R8).
- Invalidation of `['contributions']` (ADR-019), focus return after save, the leave guard and the `hasSucceeded` lock do not change.
- `Today` and `requireTodayWeek` are reused unchanged.
- Spec-review notes: F1 (AC-5 "a link to the same URL" applies only after the line was already removed) is built into the AC-5 cases below; F2, F3 and F4 are carried by #11.

## Patterns

- §1 React Compiler: no manual memo; hooks at the top, `window.location` read in a handler (#7, #11).
- §4 URL filters: filters parsed from `useSearchParams` each render; the stamp only identifies the save, nothing is synced (#4, #11).
- §5 Context: the Provider holds a transient UI status, no server data; a hook that throws without it (#6, #8). A promotion candidate at acceptance.
- §6 Suspense: the `useSearchParams` client line sits inside the gate's Suspense; the region and the owner sit outside (#12–#14).
- §7 BFF errors: `getWeekOf` never throws or logs; a failed week read still answers `201`, no `sessionFailureResponse` (#17, #19).
- §8 File roles: UI in components, logic in hooks, helpers in utils, one fetch in requests, types in `types.ts`, imports through `index.ts` (#1–#16).
- §9 Styles: the box classes are used once and stay in JSX; no `components.css` row (#12, #14).
- §9a Interactive elements, D-04-15: Close is `Button ghost iconSm`; the link uses `link`; "Show that week" focuses From through `markFilterFocus` and the bar's `useFilterFocus(href)`, the href format from #5; Close through `restoreFocus` (#11, #12).
- §10 Localization: keys in `en` and `uk`; `formatCalendarDate`, `formatMessage`, no `Intl` in components (#11, #20).
- §11 BFF session: `withSameOrigin` kept; no token or session id in the answer (#19).
- §12 Tests: hooks by `renderHook`, components by role and name, handlers with NestJS mocked; the Activity wrapper as in `features/goals/components/edit-goal.spec.tsx` (matrix).
- §13 Browser navigation: the stamp reads `window.location` in `report`; `next/link` without a redirect (#7, #12).

## Migration

None (no Prisma change, no `bff` schema change).

## Decisions

- A feature-local Provider, not `useMutationState` (a mutation outlives the page) and not a prop (the dialog is a server-rendered slot): spec State. UI status only, no ADR.
- The week comes in the BFF Create answer (C1), not a second browser call: one request, and the line appears with the closing dialog.
- Next.js docs relied on (`apps/web/node_modules/next/dist/docs/`): `useSearchParams` (`01-app/03-api-reference/04-functions/use-search-params.md`), `usePathname` (`.../04-functions/use-pathname.md`), `Link` `scroll` (`.../02-components/link.md`), layout persistence across query changes (`.../03-file-conventions/layout.md`), Activity and stale status (`01-app/02-guides/preserving-ui-state.md`).

## AC → test matrix

`update` = an existing expectation changes; TEST_FIRST edits it and records the hash. `F/` as above.

| AC | Level | Test file | Cases |
| ------- | ------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 2 | unit | F/utils/saved-outside-reason.spec.ts | week default in/before/after; from+to; lone from; lone to; date equal to a bound; reversed pair; project mismatch; goal mismatch; D-04-06 disagreeing; upper-case ids; dates before filters; inside → null |
| 1, 3 | unit | F/utils/to-saved-contribution.spec.ts | full body; no week; one week key; non-string fields; `{ id }` only; non-object |
| 3 | unit | F/utils/saved-week-href.spec.ts | current week → `/en/contributions`; other week → `?from=&to=`; `uk` prefix |
| 1–3 | unit | update F/requests/post-create-contribution.spec.ts | `201` and `200` with fields and week → `saved`; `{ id }` → `saved: null`; unreadable body; failures unchanged |
| 1–5 | hook | F/hooks/use-contribution-saved-line.spec.tsx | outside dates / filters text `en`, `uk`; inside → null; null `currentWeek`; no week → `href` null; search change clears; Back to stamped search stays cleared; pathname change; second outside replaces; inside removes; show-week marks focus, not on modified click; Close focuses opener, then page title when gone |
| 1, 3, 4 | component | F/components/contribution-saved-line.spec.tsx | `en`/`uk` text with the formatted date; link href current vs other week; no link without a week; Close named "Close"/"Закрити"; no toast |
| 4 | component | F/components/contribution-saved-region.spec.tsx, contribution-saved-gate.spec.tsx | region `role="status"` empty without a line; Suspense wraps only the gate; gate passes the week, or null when unreadable |
| 4 | layout | update app/[locale]/(protected)/contributions/(list)/layout.spec.tsx | region after `{children}`, before the range Suspense, outside any Suspense |
| 1, 2, 4 | hook (form) | F/hooks/use-contribution-form.spec.tsx (add cases) | created outcome reports the entry before the dialog closes; `{ id }` body reports null; focus returns to the opener after save (existing check keeps passing) |
| 5 | hook | F/hooks/use-saved-contribution-state.spec.tsx | `report` stamps current location; `report(null)` clears; unmount clears; `useSavedContribution` throws without a Provider |
| 5 | component | F/components/saved-contribution-activity.spec.tsx | owner and line in `<Activity mode>`; outside save; hidden → visible with the URL unchanged → region empty (stands for leaving, returning, locale switch and back) |
| 1, 3 | unit | features/i18n/messages/saved-strings.spec.ts | the three keys, `en` and `uk` exactly as spec Strings (as `contribution-filter-strings.spec.ts`) |
| 4 | unit | update styles/theme.spec.ts | two new pairs |
| 6 | unit | lib/api/get-week-of.spec.ts | 200; 400; 401 session_invalid/expired; 5xx; malformed body; non-date strings; timeout/throw; date encoded, bearer sent |
| 6 | unit | update lib/api/create-contribution.spec.ts | `201` and `200` → four fields; body missing a field → unexpected; failure mapping unchanged |
| 6 | route handler | update app/api/contributions/route.spec.ts | `201`/`200` → `201` with week; week read uses the api's date; each week failure (5xx, malformed, 400, 401 session_*, throw) → `201` without week, `sessionFailureResponse` not called; Create failures as before; cross-origin refused |
| 6 | integration | update app/api/contributions/route.int-spec.ts | answer shape; a failed week read leaves session and cookie intact |
| 1, 3, 4 | manual | `tests.md` rows (steps and evidence there) | 320 px: box wraps, no horizontal scroll, no gap above the range line while the gate streams; keyboard: Tab to "Show that week" then Close, focus targets; VoiceOver/NVDA announces the line on save (Q6) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test`, `build` for `@archipelago/web`; read lint warnings for the changed files.
- `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up` and `apps/web/.env`) for `route.int-spec.ts`.
- `pnpm format:check`.
- No `packages/api-client` regeneration: `GetWeekOfDateData`, `WeekResponseDto`, `ContributionResponseDto` exist.
