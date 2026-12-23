---
artifact_type: implementation_plan
story: US-07-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:07:45Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
---

# US-07-04-web — Implementation plan

## Approach

The link is a plain URL with `?dialog=add`, built by one util the Dashboard stories will import. A
hook run by `AddContributionDialog` (below the owner, inside the slot's `<Suspense>`) reads the
parameter, opens the delivered dialog when the form data hold a Goal, and removes the parameter.
A second small hook closes Add Contribution when Activity hides its owner, for the list and Goal
Details. No route, BFF call, markup, string, style or dependency is added, and the shared dialog,
form and leave guard stay as they are.

## Changes

Paths under `apps/web/src/features/contributions/`, in this order.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `constants.ts` (modify) | `ADD_CONTRIBUTION_PARAM = 'dialog'`, `ADD_CONTRIBUTION_PARAM_VALUE = 'add'`, used by #2 and #3 | 1, 3 |
| 2 | `utils/add-contribution-href.ts` (create) | `addContributionHref(locale: Locale): string` → `/<locale>/contributions?dialog=add` | 1 |
| 3 | `schemas/add-contribution-link-schema.ts` (create) | `addContributionLinkSchema`: object with the one key of #1, the literal value, `.optional().catch(undefined)`; a repeated key (an array) gives no value | 3 |
| 4 | `hooks/use-add-contribution-link.ts` (create) | `useAddContributionLink(canOpen: boolean): void`; see spec → Opening and Decisions D2, D3 | 1, 2, 3 |
| 5 | `hooks/use-add-contribution-dialog.ts` (create) | `useAddContributionDialog(): FormDialogValue`: `useFormDialogState()`, closed by a layout-effect cleanup when hidden (D1) | 4 |
| 6 | `hooks/use-add-contribution-state.ts` (create) | `useAddContributionState(): { dialog: FormDialogValue; saved: SavedContributionValue }` from #5 and `useSavedContributionState()` | 4 |
| 7 | `components/contribution-form-gate/add-contribution-dialog.tsx` (modify) | calls #4 with "`form` is not `null` and `form.goals` is not empty" | 1, 2, 3 |
| 8 | `components/add-contribution/index.tsx` (modify) | one hook call, #6; `saved` to the context, `dialog` as `FormDialog`'s `state`; extend the doc comment by the close on hide | 4 |
| 9 | `components/goal-contributions/goal-add-contribution.tsx` (modify) | `'use client'` already; passes #5 as `state` | 4 |
| 10 | `index.ts` (modify) | exports `addContributionHref` for US-07-05-web and US-07-06-web | 1 |

## Impact

**Existing specs, setup only** (no expectation changes, so no `update` row). They render
`AddContributionDialog` and mock `next/navigation` without `useSearchParams`; each mock gets
`useSearchParams: () => new URLSearchParams()` (paths under `features/contributions/`):

- `components/add-contribution/index.spec.tsx`
- `components/contribution-form/index.spec.tsx`
- `hooks/use-contribution-form.spec.tsx`
- `hooks/use-contribution-form-saved.spec.tsx`

The edit, delete, restore and Goal Details specs that use an owner already mock it or do not render
`AddContributionDialog`. `layout.spec.tsx`, `contribution-form-gate/index.spec.tsx` and
`goal-contributions/index.spec.tsx` are unaffected.

**Must not change:** opening by the button, focus return to it, Edit and Update Progress after the
page was left (spec A1), the filters and their query key, the saved line (CON-AC-11).

**Requests and writes:** no new request; `replaceState` asks the server for nothing; nothing stored.

**Risks.** The browser rows observe both; if one stays red because the spec's mechanism cannot work,
the result is `CHANGES_REQUIRED` + `specification_gap`, not an added flag, timeout or
`router.replace`.

- Opened by address: the effect runs during hydration and could come before Next.js installs its
  `replaceState` patch (spec → Open points). Row "by address".
- Page visited before: a page revealed by Activity could run the effect while the slot still holds
  the old `goals: []`, which removes the parameter with no dialog. Row "page visited before".

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no manual memo; the value and "parameter present" are computed in render; correct also without the compiler, as in Vitest (#4, #5) |
| 3 | URL dialogs | Add Contribution keeps local state and the one `FormDialog` owner, no route; the URL only asks to arrive open (#4, #8, #9) |
| 4 | URL state | parsed by Zod with `.catch` through `searchParamsRecord(useSearchParams())`; nothing copied into state (#3, #4) |
| 5 | Context | #4 uses the existing `useFormDialogValue`; no new context (#8 keeps `SavedContributionContext`) |
| 6 | Suspense | `useSearchParams` is called only below the slot's `<Suspense>`; the layout does not change (#7) |
| 8 | File roles | constant, util, schema, hooks in their folders; one hook call in the owner (#6); export through `index.ts` (#10) |
| 10 | Localization | the link keeps the locale prefix; no new strings (#2) |
| 10a | Forms | form untouched; the leave guard closes a changed dialog on Discard as delivered; the hide reset belongs to the owner (#5) |
| 12 | Tests | specs beside their files; browser checks in `e2e/` with `signUp` and names from the message files |
| 13 | Browser navigation | `replaceState` in an effect of a hook, keeps the other parameters; `null` state is the spec's named departure (#4, D3). The wording of §13 changes at acceptance, not here |

§9 and §9a bind nothing: no markup, style or control is added.

## Decisions

No new library; nothing architectural.

- **D1 Close on hide** (#5): a `useLayoutEffect` cleanup with `[]` calls `close` through
  `useEffectEvent` (React 19.3). `close` is a new function on each render without the compiler: listed
  as a dependency it would close the dialog right after it opens, and omitted it draws an
  `exhaustive-deps` warning. The event is called inside the cleanup, never returned as a value.
  Activity guide: `01-app/02-guides/preserving-ui-state.md` (close in a
  layout-effect cleanup).
- **D2 Effect of #4**: its dependencies are three booleans, not the params object: parameter present,
  value valid, `canOpen`. It returns at once when the parameter is absent. Only the open action
  (`forgetOpener`, `handleOpenChange(true)`) is a `useEffectEvent`. A second use turns "present" from
  false to true; no "done" flag (Strict Mode, spec → Opening).
  `useSearchParams`: `01-app/03-api-reference/04-functions/use-search-params.md`.
- **D3 Cleaning the URL**: take the current address, delete only `dialog` (every occurrence; other
  parameters and hash stay), `window.history.replaceState(null, '', url)`; after
  `forgetOpener()` and `handleOpenChange(true)` when opening. Next.js syncs `useSearchParams`:
  `01-app/01-getting-started/04-linking-and-navigating.md` → Native History API.

## AC → test matrix

Paths under `apps/web/src/`; `C/` is `features/contributions/`. "ACD spec" is the new
`C/components/contribution-form-gate/add-contribution-dialog.spec.tsx`: the real owner, trigger,
dialog and guard (`test/contribution-form-harness.tsx` or the same tree where a wrapper is needed),
with `useSearchParams` mocked as `new URLSearchParams(window.location.search)`; the URL is set with
`history.replaceState` and followed by a rerender. A static mock would let a closed dialog reopen.
"Link spec" is the new `apps/web/e2e/add-contribution-link.browser-spec.ts`: all three projects,
data by `dashboardData` (`hasPlan: false` = one Goal; `versions: 2` with its plan = two Goals, never
combined with `hasPlan: false`), client navigation by `window.next.router.push` (typed locally).

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit | `C/utils/add-contribution-href.spec.ts` | `en`, `uk` |
| AC-1, AC-3 | unit | `C/schemas/add-contribution-link-schema.spec.ts` | `add` accepted; other value, empty, repeated key, none → no value |
| AC-1 | component | ACD spec | parameter a second time after a close → opens again; in `StrictMode` → open; slot still suspended → no dialog, parameter stays, then data with a Goal → open, parameter gone |
| AC-2 | component | ACD spec | button open and close, then link open and close → title focused; button again → button focused; no parameter (also dropped by a filter change before the data) → no dialog, address not rewritten |
| AC-3 | component | ACD spec | unknown value, `goals: []`, `null`, each with a filter and another parameter: no dialog, only `dialog` removed; later `form` with a Goal opens none; focus of an earlier control kept |
| AC-4 | component | `C/components/add-contribution/index.spec.tsx` (new case) | `<Activity>`: opened by the button, hidden, shown → no dialog; the button opens again |
| AC-4 | component | `C/components/goal-contributions/goal-add-contribution.spec.tsx` (new) | the same for the Goal Details owner |
| AC-1, AC-2 | browser | Link spec | **by navigation** from the Dashboard: dialog, Project focused, nothing chosen, bare URL; Tab and Shift+Tab stay inside (WebKit Alt+Tab); Esc → title focused; re-read by window `focus` (request awaited); Back, Forward, then another page and Back: bare URL, no dialog; reload last |
| AC-1, AC-2 | browser | Link spec | **by address**: same opening, Esc, focus, re-read; another page, Back: bare URL, no dialog; reload last |
| AC-1 | browser | Link spec | **page visited before** without a Goal, client navigation away, Goal created, link by navigation: dialog offers that Goal |
| AC-2 | browser | Link spec | **saved**: by address with `goalId` of one Goal, entry for the other: closed, title focused, saved line shown and still there after a re-read, URL keeps `goalId` only; another page, Back: no dialog, URL still with `goalId` only |
| AC-3 | browser | Link spec | unknown value and no eligible Goal, by address with valid `from`, `to`: no dialog, dates in URL and filter bar, `dialog` gone also after a re-read |
| AC-4 | browser | Link spec | unchanged, opened by the link (from the Dashboard) and by the button: Back, Forward → no dialog; changed: Back asks, Discard → Dashboard, Forward → bare list, no dialog |
| AC-1 (NFR-006) | browser | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` (new cases) | dialog opened by the link at 320 px, `en`, `uk` |
| AC-2 | component, existing | `C/components/add-contribution/index.spec.tsx` | spec → Tests rows "closing", "Saving", "Failed save" (their named cases) |
| AC-4 | component, existing | `C/components/add-contribution/index.spec.tsx` | "asks on Back, and Discard closes the dialog and completes the Back (AC-6)" |
| AC-1 (session ended) | unit, existing | `features/auth/utils/redirect-by-session.spec.ts`, `redirect-if-session-ended.spec.ts` | the spec's named cases (path and query kept) |
| AC-1 (session ended) | integration, existing | `app/api/session/clear/route.int-spec.ts` | the spec's named case |
| AC-1 (session ended) | component, existing | `features/auth/components/session-recovery/index.spec.tsx` | the spec's named case |
| AC-1 (no cookie) | unit, existing | `proxy.spec.ts` | the spec's named case |

## Checks

- Before TEST_FIRST judges its red run, and at REVIEW: a baseline of the delivered WebKit browser
  suite (`pnpm --filter @archipelago/web test:browser --project=webkit`). Spec review N1: clicks,
  which `signUp` also makes, were refused on this machine; such a failure is not the story's red.
- `pnpm --filter @archipelago/web test:browser` (all projects).
- `pnpm --filter @archipelago/web test:int` for the existing session row.
- `pnpm build`: the `useSearchParams` boundary and the `index.ts` export.
