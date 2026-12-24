---
artifact_type: implementation_plan
story: US-07-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T22:43:10Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
---

# US-07-08-web — Implementation plan

## Approach

A counter of saves and a store of what this tab showed, both module state, carry the whole behaviour;
the api, the BFF and the read are unchanged. The body gate reports each read to the store through a
client reporter, a client wrapper keeps the last good output of the four gates, and a notice region in
the page's static frame draws the line. An outdated read is repaired by the existing
`router.refresh()` path, so no new request, endpoint or library is added.

## Changes

Under `apps/web/src/`; `an/` = `features/analytics/`. All "create" unless marked. Store rules are
spec → "Rules of `dashboard-read-store`"; snapshot fields are spec → "The snapshot".

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `an/types.ts` (modify) | add `DashboardRead = { id: string; week: { weekStart: string; snapshot: string } \| null }` | 2, 5 |
| 2 | `an/constants.ts` (modify) | `UPDATED_LINE_MS = 5_000` | 2 |
| 3 | `lib/utils/dashboard-save-store.ts` | `reportDashboardSave(): void`, `getDashboardSaves(): number`, `getServerDashboardSaves(): number` (0), `subscribeDashboardSaves(onChange: () => void): () => void` | 1, 2 |
| 4 | `an/utils/dashboard-read-store.ts` | the rules table; API below; reads the counter from #3 | 1–6 |
| 5 | `an/utils/week-snapshot.ts` | `server-only`; `weekSnapshot(week: DashboardWeek): string`, SHA-256 (`node:crypto`) of the drawn values in drawn order; the Goal state through `planGoalState` | 2, 3 |
| 6 | `an/hooks/use-dashboard-read.ts` | `useDashboardRead(read: DashboardRead): void`. One effect on `read` calls `showDashboardRead`; a second on `read` and the save counter (`useSyncExternalStore`, #3) refreshes when `claimDashboardReread(read.id)` answers true, in `useRefreshTransition`. Check `navigator.onLine` before claiming. A save settling must not re-run `showDashboardRead` | 1, 4, 5 |
| 7 | `an/hooks/use-kept-content.ts` | `useKeptContent(content: ReactNode, isFailed: boolean, weekStart?: string): ReactNode`; records the good content and its week during render, forgets it when a failed answer names another week; returns the kept one only while `isFailed` and `hasDashboardValuesOnScreen()` (subscribed, server value false). Nothing recorded (also just forgotten) → `content`; a recorded `null` is kept output, so "nothing recorded" is a state of its own | 6 |
| 8 | `an/components/kept-content/index.tsx` | `'use client'`; `KeptContent({ isFailed, weekStart, children }: KeptContentProps)`, one call of #7 | 6 |
| 9 | `an/components/dashboard-gate/dashboard-read-reporter.tsx` | `'use client'`; `DashboardReadReporter({ read })`, calls #6, renders nothing | 1, 4 |
| 10 | `an/components/dashboard-gate/dashboard-content.tsx` | **synchronous** server component `DashboardContent({ locale, week, step, canAddContribution })` (`step: NextStep \| null`): the sections that `index.tsx` draws today for a good read, moved unchanged. Synchronous so the existing specs can render the gate's result | 6 |
| 11 | `an/components/dashboard-gate/index.tsx` (modify) | does every await (week, `requireNextStep`, `requireEligibleGoals`, same conditions as today); `isFailed` = no week, or a Current Week with no plan, no time and no step. One return: #9, then #8 around `DashboardLoadError` or #10. `read.id` = `crypto.randomUUID()` made after the awaits; `read.week` is `null` when `isFailed`, else `weekStart` + #5; `weekStart` goes to #8 whenever the week's read succeeded | 2, 5, 6 |
| 12 | `an/components/week-range-gate/index.tsx`, `plan-link-gate/index.tsx`, `past-week-badge-gate/index.tsx` (modify) | always return #8 with `isFailed={!week}` around today's output or `null`; no `weekStart` | 6 |
| 13 | `features/i18n/messages/en.json`, `uk.json` (modify) | `dashboard.updated.title`, `.text` (spec → Strings) | 2 |
| 14 | `an/hooks/use-updated-notice.ts` | `useUpdatedNotice(): boolean`. Layout effect on `bfcacheId` and `period` (`useRouter`, `useSearchParams` + `dashboardQuerySchema`, invalid → `current`) calls `showDashboard(bfcacheId, period)` and returns its release; reads `getUpdatedLine`; an effect on the line id ends it after `UPDATED_LINE_MS`. Layout effect, so the entry is named before any read is reported | 2, 4 |
| 15 | `an/components/updated-notice/updated-notice-line.tsx` | `'use client'`; calls #14; the `p.notice-line` of spec → Design, or nothing | 2 |
| 16 | `an/components/updated-notice/index.tsx` | `UpdatedNotice()`: the always mounted `role="status"` region with `empty:-mt-6`, #15 in `<Suspense fallback={null}>` | 2 |
| 17 | `an/index.ts` (modify) | export `UpdatedNotice` | 2 |
| 18 | `app/[locale]/(protected)/dashboard/page.tsx` (modify) | `<UpdatedNotice />` between the pills' `<Suspense>` and the body's `PeriodBoundary` | 2 |
| 19 | `features/contributions/hooks/use-contribution-form.ts`, `use-edit-contribution-form.ts`, `use-delete-contribution-state.ts`; `features/goals/hooks/use-update-progress-form.ts`; `features/focus/hooks/use-plan-form.ts` (modify) | first line of `onSettled`: `reportDashboardSave()` for the success outcome(s) of spec → BFF and data only; `use-plan-form.ts` gains the `onSettled` | 1, 2 |

### API of `dashboard-read-store` (#4)

| Signature | Contract |
| --- | --- |
| `showDashboard(bfcacheId: string, period: DashboardPeriod): () => void` | the page is shown; an entry is the pair; returns the release. A release is a hide unless `showDashboard` with the same `bfcacheId` follows in the same task (`queueMicrotask`): the same period then is a no-op (Strict Mode), another one a change of period. Another `bfcacheId` is a hide, then an open. A first call, or one after a hide, is "opened" |
| `showDashboardRead(read: DashboardRead): void` | a showing of a read; works before any entry is known (stored with the counter), which the gate specs rely on |
| `claimDashboardReread(id: string): boolean` | true once per shown `id` until a hide, when that read is outdated now |
| `hasDashboardValuesOnScreen(): boolean` | values on screen and no save since; derived from the counter at each call |
| `getUpdatedLine(): number \| null` | id of the line to show |
| `endUpdatedLine(line: number): void` | ends that line only |
| `subscribeDashboardReads(onChange: () => void): () => void` | notified when the store changes; it does not subscribe to #3, so `hasDashboardValuesOnScreen` reads the counter at each call |

Both stores have no reset export. Store specs isolate with `vi.resetModules()` and a dynamic import;
component and hook specs give each test its own `bfcacheId` and `weekStart`, and compare save counts
relatively.

## Impact

- Gates #11, #12 no longer return `null` or a bare Load error at the top level; four existing specs
  change an expectation (matrix, `update`). `page.spec.tsx` keeps its expectations.
- Requests: none added. One extra `router.refresh()` (the page's reads) per outdated answer; two when a
  save settles while the page is visible. The snapshot grows with the week's Goals, hashed once per render.
- The store maps gain an id per shown read and live as long as the tab; bounded by the user's navigation.
- A failed background re-read now keeps header parts and body; `DashboardSections` stays in the same
  tree position, so the Original choice survives. The delivered "Original stays chosen…" browser check
  must stay green.
- The save signal changes nothing else in `contributions`, `focus` or `goals`; delivered hook cases stay.
- Spec-review F5 (a change only in `finalization` gives no line) and F7 (a save between a link click and
  the frame commit) stay open for the human; built as the spec states.
- At acceptance, not in this stage: the `analytics` row of the module map and the shared
  `dashboard-save-store`.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no memo; render stays pure except the guarded `setState` of #7; no `setState` in an effect body |
| 5 | Context | no Provider: module stores with `useSyncExternalStore`, as `page-reread-store` (#3, #4) |
| 6 | Suspense | static frame holds the region; `useSearchParams` inside its own `<Suspense>` (#16); reads stay in gates (#11, #12) |
| 7 | BFF errors | no new error or route; a failed read stays a value, no toast (#11) |
| 8 | File roles | own folders for `kept-content` and `updated-notice`; single-owner parts flat (#9, #10, #15); the signal of four features in `lib/utils` (#3); features import `analytics` nowhere |
| 9 | Styles | `.notice-line` + `.line-icon`; the tone pair `border-success bg-success-soft` is added by the caller as §9 says (also in `plan-notice-line.tsx`, not imported from `focus`); no new class (#15, #16) |
| 10 | Localization | both message files in one change (#13) |
| 12 | Tests | fake timers for the 5 s; browser checks with `signUp` |
| 13 | Navigation | own refresh in `useRefreshTransition`, skipped offline (#6); no `window` navigation |

## Decisions

No library, ADR or project-wide convention. Next.js facts, under `apps/web/node_modules/next/dist/docs/01-app/`:

| Fact used | Guide |
| --- | --- |
| Activity hides a left page; effect cleanups run on hide, effects again on return (#14) | `02-guides/preserving-ui-state.md` |
| `router.bfcacheId` stays over Back, `refresh()` and search-param changes; used as identity, not `key` (#14) | `03-api-reference/04-functions/use-router.md` |
| `router.refresh()` keeps client state and clears the client cache of the route (#6) | same |
| `crypto.randomUUID()` under Cache Components only after request-time data (#11; the read's `cookies()`) | `01-getting-started/08-caching.md` |
| Strict Mode on by default (#4) | `03-api-reference/05-config/01-next-config-js/reactStrictMode.md` |

## AC → test matrix

Under `apps/web/src/` (`e2e/` under `apps/web/`). "Spec: <name>" means the cases of that row of spec → Tests.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 2, 3 | unit | `an/utils/week-snapshot.spec.ts` | Spec: snapshot |
| 2, 3, 4 | unit | `an/utils/dashboard-read-store.spec.ts` | Spec: store rules; also Strict Mode release + show is no hide |
| 1 | unit | same | Spec: outdated read, also after the save was used up |
| 1, 4 | unit | same | Spec: the date of a read |
| 1 | unit (hook) | `an/hooks/use-dashboard-read.spec.tsx` | Spec: re-read of an outdated read |
| 1, 2 | unit (hook) | `features/contributions/hooks/use-contribution-form.spec.tsx` | `created` raises once; refusal, failure nothing |
| 1, 2 | unit (hook) | `features/contributions/hooks/use-edit-contribution-form.spec.tsx` | `updated` once; refusal, failure, `deleted` nothing |
| 1, 2 | unit (hook) | `features/contributions/hooks/use-delete-contribution.spec.tsx` | `deleted` once; once when it settles after Activity hid the page; refusal, failure nothing |
| 1, 2 | unit (hook) | `features/focus/hooks/use-plan-form.spec.tsx` | `confirmed`, `saved` once each; refusal, failure nothing |
| 1, 2 | unit (hook) | `features/goals/hooks/use-update-progress-form.spec.tsx` | `updated` once; refusal, failure nothing |
| 2 | component | `an/components/updated-notice/index.spec.tsx` (notice + reporter) | Spec: the line `en`/`uk`; re-read with no unused save within the 5 s |
| 4 | component | same | Spec: change of period; hide and show by Activity |
| 2, 4 | component | same | Spec: Strict Mode on, body mounted together and later |
| 5 | component | `an/components/dashboard-gate/dashboard-rereads.spec.tsx` (notice + gate) | Spec: failed read after a save, then Try again |
| 6 | component | same | body: failed re-read keeps it and the Original choice; hide, same read, failed re-read stays; after a hide a new failed answer, the covered one again, or the other period → Load error |
| 5, 6 | component | same | Spec: only the next-step read fails without time (body part); another `weekStart`, then a whole failure; only next-step with time or only eligible Goals after a save |
| 6 | component | `an/components/week-range-gate/index.spec.tsx`, `plan-link-gate/index.spec.tsx`, `past-week-badge-gate/index.spec.tsx` | setup: a good read is first reported through `showDashboardRead` (these specs mount no reporter), the after-a-save case then calls `reportDashboardSave`; earlier output stays on a failed re-read, an empty link stays empty; nothing after a save or a fresh failed mount; new `weekStart` answer shown in the header parts |
| 6 | component | update `an/components/week-range-gate/index.spec.tsx` | "shows nothing on a failed read": renders nothing, instead of the gate returning `null` |
| 6 | component | update `an/components/plan-link-gate/index.spec.tsx` | "renders nothing without a plan / on a failed read": same new expectation |
| 6 | component | update `an/components/past-week-badge-gate/index.spec.tsx` | "renders nothing for …" (three cases): same new expectation |
| 6 | component | update `an/components/dashboard-gate/dashboard-sections.spec.tsx` | "returns to Current after a failed re-read and a later success": the table and the Original choice stay after the failure and after the success |
| 2 | unit | update `features/i18n/utils/app-shell-messages.spec.ts` | expected `dashboard` gains `updated` in `en` and `uk` |
| 2 | component | `app/[locale]/(protected)/dashboard/page.spec.tsx` | Spec: place of the region |
| 1, 2 | browser | `e2e/dashboard-updated.browser-spec.ts` | Spec: Contribution added in the form, return by the sidebar link (focus not in the line, line goes) |
| 1, 2 | browser | same | Spec: the same, return by Back |
| 1, 4 | browser | same | Spec: `?period=current` entry, sidebar link, then Back to the pill's entry |
| 3 | browser | same | Spec: save by `bffCall`; reload after a save in the form |
| 2 | browser | same | Spec: 320 px with the line, `en` and `uk` |

The browser saves go through the real Add Contribution dialog (as `add-contribution-link.browser-spec.ts`
drives it); `bffCall` stands only for the save elsewhere. No manual row: a failed server read cannot be
caused from a browser (spec → Tests); Safari is US-07-01-ops.

## Checks

Beyond the baseline, with `pnpm db:up` and `pnpm dev`: `pnpm --filter @archipelago/web test:browser`
(the new file, `dashboard.browser-spec.ts` and `add-contribution-link.browser-spec.ts` green in the three
browsers), and `pnpm --filter @archipelago/web build` (`server-only` and the new client boundaries).
