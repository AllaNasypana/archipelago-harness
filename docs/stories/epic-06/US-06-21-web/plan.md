---
artifact_type: implementation_plan
story: US-06-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T12:35:32Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
---

# US-06-21-web — Plan

## Approach

Two new BFF GET routes mirror the api impact reads (adapters as `get-expected-attention.ts`). The
browser side is one request function, one `useQuery` hook (`useGoalImpact`) and one pure line
builder; both dialogs call the hook, render the lines through two flat parts and gate the confirm on
`ready`. `useGoalState` and `goal-state-actions` logic stay as they are (AC-6); only `goalId` is
passed down. `formatList` is a new ADR-020 function in `features/i18n`. The spec fixes every
shape, text and state, so the plan lists files and tests only.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/lib/api/affected-weeks.ts` (create, server-only) | `type AffectedWeek`; `parseAffectedWeeks(value: unknown): AffectedWeek[] \| null` with `isDateShape` | 1, 2 |
| 2 | `src/lib/api/get-goal-archive-impact.ts` (create) | `getGoalArchiveImpact(goalId: string): Promise<Result<{ weeks: AffectedWeek[] }>>`; path `satisfies GetGoalArchiveImpactData['url']`, id encoded; codes per spec BFF table | 1, 4 |
| 3 | `src/lib/api/get-goal-completion-impact.ts` (create) | `getGoalCompletionImpact(goalId): Promise<Result<{ weeks; staysInCurrentWeek: boolean }>>`; `GetGoalCompletionImpactData['url']` | 2, 4 |
| 4 | `src/app/api/focus/impact/goal-archive/[goalId]/route.ts` (create) | `GET(request, { params }): Promise<Response>`; copy of `goals/[id]/progress-events/route.ts` shape: no `withSameOrigin`, `no-store`, `bffErrorResponse`, throw → `unexpectedFailure` | 1, 4 |
| 5 | `src/app/api/focus/impact/goal-completion/[goalId]/route.ts` (create) | same, completion adapter | 2, 4 |
| 6 | `src/features/i18n/utils/format-list.ts` (create) + export in `features/i18n/index.ts` (modify) | `formatList(locale: Locale, items: string[]): string`: `Intl.ListFormat` conjunction/long, `LOCALE_TAGS`, `plainSpaces` | 1, 2 |
| 7 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | add the Strings keys of the spec (`archiveDialog.weeks`, `completeDialog.weeks`, `completeDialog.staysInCurrentWeek`, `impact.loading`, `impact.error`; `uk` plurals `one`/`few`/`many`/`other`); remove both `goals.details.*Dialog.weeklyFocus` (not the projects one) | 1-4 |
| 8 | `src/features/goals/types.ts` (modify) | `GoalImpactKind`, `GoalImpact`, `GoalImpactOutcome` as in spec; `AffectedWeek` type-only import | 1-4 |
| 9 | `src/features/goals/constants.ts` (modify) | `GOAL_IMPACT_QUERY_KEY = ['goal-impact'] as const` | 3 |
| 10 | `src/features/goals/requests/get-goal-impact.ts` (create) | `getGoalImpact(goalId: string, kind: GoalImpactKind, redirectIfEnded: (body: unknown) => boolean): Promise<GoalImpactOutcome>`; as `get-goal-progress-events-page.ts`; `isDateShape`; archive → `staysInCurrentWeek: false` | 1-4 |
| 11 | `src/features/goals/utils/goal-impact-lines.ts` (create) | `goalImpactLines(locale: Locale, messages: Messages, kind: GoalImpactKind, impact: GoalImpact): string[]`; order of spec UI states; `formatCalendarRange` + `formatList` + `formatPlural` + `formatMessage` | 1, 2 |
| 12 | `src/features/goals/hooks/use-goal-impact.ts` (create) | `useGoalImpact({ goalId, kind, isOpen }): { state: 'loading' \| 'failed' \| 'ready'; lines: string[]; isRetrying: boolean; retry: () => void; retryRef; cancelRef }`; options and focus rule per spec "useGoalImpact" | 3-5 |
| 13 | `goal-details-gate/goal-impact-lines.tsx` (create, flat part) | `GoalImpactLines({ state, lines, loadingText })`: weeks `li`s or the loading `li` (`span role="status" text-muted-foreground`) | 1-3 |
| 14 | `goal-details-gate/goal-impact-error.tsx` (create, flat part) | `GoalImpactError({ isRetrying, onRetry, retryRef })`: destructive `Banner` + outline `sm` `keepFocus` `RefreshCw` Try again | 4 |
| 15 | `goal-details-gate/archive-goal-dialog.tsx` (modify) | prop `goalId`; `useGoalImpact`; parts in the list; Cancel `ref`; confirm `keepFocus`, `disabled` unless `ready`, click ignored unless `ready` | 1, 3-5 |
| 16 | `goal-details-gate/complete-goal-dialog.tsx` (modify) | same; stays line + weeks line order per spec | 2-5 |
| 17 | `goal-details-gate/goal-state-actions.tsx` (modify) | pass `goalId={id}` to both dialogs | 6 |

Order: 1-3, 6, 7, 8-11, 12, 4-5, 13-17. Nothing is regenerated: the `packages/api-client` types
(`GetGoal*ImpactData`) already exist (US-06-21-api).

## Impact

- Existing specs whose **expectation** changes are `update` rows below. Specs that only need new
  **setup** (they now mount `useQuery` + `useSessionClearRedirect`): a `QueryClientProvider`
  (`QUERY_DEFAULTS` retry off), `LeaveGuardProvider` (`TestProviders`), and the impact GET
  answered: `goal-details.spec.tsx` and `goal-details-can-update.spec.tsx` where they open a dialog,
  `index.spec.tsx` of the gate if it renders `GoalStateActions`, and the fetch-count cases of
  `goal-state-actions.spec.tsx` (e.g. "sends one request for a second confirm click while
  pending": the GET is not a POST, assert POST count only). TEST_FIRST finds the rest by running the
  folder.
- `use-goal-state.ts` and its spec: unchanged (AC-6 rests on them).
- Project dialogs and `projects.*.weeklyFocus` untouched (US-06-22-web).
- Behavior that must not change: archive and complete POSTs, refusals, toasts, focus return.
- HUMAN_ACCEPTANCE promotions (not this stage): pattern 10 (`formatList`, narrowed plural check),
  module map web `goals` row.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | React Compiler | no manual memo; hook returns plain values/refs: #12 |
| 03 | URL dialogs | dialogs keep delivered open state (`useGoalState`), focus trap/return unchanged: #15-17 |
| 07 | BFF errors | GET handlers use `bffErrorResponse` only, never end a session; client `401 session_*` → `useSessionClearRedirect`: #2-5, #10, #12 |
| 08 | File roles | request in `requests/`, pure lines in `utils/`, query/focus in a hook, UI only in two flat parts (importers all in `goal-details-gate/`), types in `types.ts`, shape check via `isDateShape`: #8-14 |
| 09 | Styles | reuse `.consequence-list`, `Banner`, `Button`; no new class set (grep: none needed): #13-16 |
| 09a | Interactive | Try again and confirm use `keepFocus` + `aria-disabled`, handler ignores click: #14-16 |
| 10 | Localization | en + uk keys with plural categories; `Intl` only in `features/i18n` (`intl-scan`); `formatList` with its spec: #6, #7 |
| 11 | BFF session | GET: no `withSameOrigin`, no cookie write: #4, #5 |
| 12 | Tests | Vitest + Testing Library; matrix below |

## Migration

None (no `bff` schema change).

## Decisions

| Decision | Choice and why |
| --- | --- |
| Route handler files | Dynamic segment `[goalId]`, `params` a Promise: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` (Parameters), `dynamic-routes.md`. |
| Read mechanism | `useQuery` (TanStack, already used by `useExpectedAttention`), `staleTime: 0`, `gcTime: 0`, `networkMode: 'always'` (spec, FR-019/FR-020); no new library. |
| `formatList` | `Intl.ListFormat` in `features/i18n` (ADR-020), not a hand-built join. |
| Plural check | Narrow `messages.spec.ts` "each non-empty with {count}" to all-or-none per object (spec F3); owner confirms at HUMAN_SPEC_APPROVAL. |
| Query options | Inline in `useGoalImpact`, no `utils/*-query.ts`: a single use (no second consumer until US-06-22-web). |

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | component | `goal-details-gate/archive-goal-dialog.spec.tsx` (**update**: bullets expectation, `weeklyFocus` text gone; read mocked) | 1, 2, 5 weeks; `[]` → three bullets; `en`, `uk` (`one`/`few`/`many`); cross-year range |
| AC-2 | component | `goal-details-gate/complete-goal-dialog.spec.tsx` (**update**, same) | stays × weeks (4 combos), order, no `TriangleAlert`/warning class; `en`, `uk` |
| AC-1, AC-2 | unit | `features/goals/utils/goal-impact-lines.spec.ts` | lines per kind and order; `formatCalendarRange`; year-crossing range |
| AC-1, AC-2 | unit | `features/i18n/utils/format-list.spec.ts` | `en`/`uk` for 1, 2, 3, 5 items |
| AC-1, AC-2 | unit | **update** `features/i18n/utils/messages.spec.ts` (test at l.361 "each non-empty with {count}") | new expectation: texts of one plural object all hold `{count}` or none; mixed object fails; new keys present in both files, `weeklyFocus` (goal dialogs) gone, parity |
| AC-3 | component (hook) | `features/goals/hooks/use-goal-impact.spec.tsx` | loading while pending; reopen shows loading not earlier lines; `session_ended` stays `loading` |
| AC-3 | component | `archive-goal-dialog.spec.tsx`, `complete-goal-dialog.spec.tsx` | focus on Cancel; `role="status"` text; confirm `aria-disabled`; click and Enter call no `onConfirm` |
| AC-4 | component (hook) | `use-goal-impact.spec.tsx` | `500`, `403`, `404`, unreadable `200`, network error, `goOffline` → `failed` |
| AC-4 | component | both dialog specs | alert Banner + Try again; confirm `aria-disabled`, click/Enter no `onConfirm`; retry keeps Banner and focus, success → Banner gone and focus on Cancel; repeated failure keeps focus; one fetch per click while retrying |
| AC-4 | unit | `features/goals/requests/get-goal-impact.spec.ts` | path per kind, id encoded; shape checks; archive → `staysInCurrentWeek: false`; `401 session_expired` → `session_ended` + redirect called; other `401` → `failed`; never rejects |
| AC-1..4 | unit | `lib/api/get-goal-archive-impact.spec.ts`, `get-goal-completion-impact.spec.ts`, `affected-weeks.spec.ts` | URL, Bearer, `no-store`, timeout; `200` mapped; each expected code; unreadable `200` → unexpected; token failure passed on; `parseAffectedWeeks` bad shapes |
| AC-1..4 | route handler | `app/api/focus/impact/goal-archive/[goalId]/route.spec.ts`, `goal-completion/[goalId]/route.spec.ts` | `200` body + `no-store`; failures via `bffErrorResponse`, no session ended, no cookie; throw → `500 unexpected` |
| AC-5 | component | both dialog specs | Cancel, Escape, outside click × loading, failed: closes, no POST, focus on opening button (through `goal-state-actions.spec.tsx`) |
| AC-6 | component | `goal-details-gate/goal-state-actions.spec.tsx` (**update** setup; new cases) | after the read: one POST, no second GET; success no toast; `500`/network with action offered → `hasDialogError` Banner, dialog open, no toast |
| AC-6 | unit (existing, unchanged) | `features/goals/hooks/use-goal-state.spec.tsx` | the four refusal tests named in spec Tests; must stay green, hash not changed |
| AC-3, AC-4 | manual, deferred | `tests.md` → Deferred manual checks | keyboard pass: Tab reaches Try again, ring visible, Enter retries, focus to Cancel after success |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm format:check` on changed files; `node scripts/pattern-check.mjs --gate`.
- Web `test:int` not needed: the new routes have no DB path (unit `route.spec.ts`).
