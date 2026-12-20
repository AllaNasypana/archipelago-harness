---
artifact_type: review
story: US-06-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T12:51:33Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-21-web — Review

## Verdict

PASS — all checks pass, every AC has a passing test, the diff matches spec v2 and plan v1 (two
justified deviations), no blocking finding.

## Checks

Base `5d671e2`; diff = 12 modified + 21 untracked files, all under `apps/web/src`.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 from cache, inputs unchanged since IMPLEMENTATION); web 702 files / 13170 tests passed, api 166 / 3718; web lint 3 warnings, none in a diff file (`priority-field`, `edit-goal.spec`, `edit-project.spec`); api lint 0 |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files / 379 tests passed |
| `node scripts/pattern-check.mjs 5d671e2` | 0 | nothing found (17 files, 31 checked for comment width) |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0 | nothing found (31 files, 0 lines to fix) |
| Test hashes vs `tests.md` | — | all 14 SHA-256 match; `implementation.md` → Test repairs: none |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `archive-goal-dialog.spec.tsx` "content (AC-1)" (1/2/5 weeks, `[]`, en/uk, cross-year); `goal-impact-lines.spec.ts`; `format-list.spec.ts`; `messages.spec.ts` (keys, narrowed plural check) | yes |
| AC-2 | `complete-goal-dialog.spec.tsx` "content" (stays × weeks, en/uk, plain stays bullet); `goal-impact-lines.spec.ts`; `use-goal-impact.spec.tsx` completion read | yes |
| AC-3 | both dialog specs "loading" (focus on Cancel, `role="status"`, `aria-disabled`, click/Enter no `onConfirm`, reopen reads again); `use-goal-impact.spec.tsx` read cases; `goal-state-actions.spec.tsx` "reads again on a second opening" | yes |
| AC-4 | both dialog specs "read failure" (500/403/404/unreadable 200/network, retry focus rules); `use-goal-impact.spec.tsx` failure, offline, retry, session end; `get-goal-impact.spec.ts`; adapter and route specs | yes |
| AC-5 | `goal-state-actions.spec.tsx` Cancel / Esc / outside click × loading / failed × both kinds: no POST, focus on opener | yes |
| AC-6 | `goal-state-actions.spec.tsx`: new "one POST and no second read" (both kinds, no toast) and network-error POST (Archive); `500` with the action still offered, both kinds, en/uk, now after `ready()`: "keeps the dialog open with the %s alert and a usable confirm after a failure…" (AC-2 Archive, AC-6 Complete); refusals: unchanged `use-goal-state.spec.tsx` (green) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Readability | `features/goals/requests/get-goal-impact.ts:4-16` | `toImpact` re-implements the per-week shape loop of `lib/api/affected-weeks.ts` `parseAffectedWeeks`, which the client cannot import (`server-only`). Client-side re-checks are the established pattern (`get-goal-list-page.ts`, `get-expected-attention.ts`). | Options: keep as is; or move `parseAffectedWeeks` to a directive-free `lib/utils/` file used by both sides (a spec change: the spec places it in `lib/api`). Decide before US-06-22-web adds the Project read. |
| N2 | non-blocking | Readability | `lib/api/get-goal-archive-impact.ts`, `get-goal-completion-impact.ts`; both `route.ts` | The two adapters and two routes differ only in path and `staysInCurrentWeek`. This follows pattern 07 (one `lib/api` file per NestJS call) and the spec. | None now; if US-06-22-web adds a third copy, consider a shared fetch helper. |

Reviewed, no finding: BFF boundary (browser calls only same-origin routes; adapters `server-only`,
Bearer from `getLiveAccessToken`, `no-store`, timeout, never log); GET routes without
`withSameOrigin`, no cookie write, `bffErrorResponse` only (patterns 07, 11, D-03-41); client
`401 session_*` → `useSessionClearRedirect`; no token, session ID or user text logged (AGENTS.md §7);
`Intl` only in `features/i18n` (`formatList`, ADR-020, pattern 10); `en` + `uk` for every new
key, `uk` plurals one/few/many/other; confirm and Try again `keepFocus` + `aria-disabled`, the
click ignored unless ready (pattern 9a); no new class or raw colour (pattern 9); file roles: request
in `requests/`, pure lines in `utils/`, query and focus in the hook, flat parts with importers in
`goal-details-gate/`, types in `types.ts` (pattern 08); no manual memo (pattern 01); dialogs stay
local state (pattern 03); the loading line is one muted utility, not a copied class set (pattern 9);
the dialog read is a TanStack query, no page Suspense involved (§6); the session end replaces the
document through `useSessionClearRedirect` (§13). Next.js: `route.md` (Parameters, `params` a Promise) and
`dynamic-routes.md` exist under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/`;
nothing deprecated used. Deviations in `implementation.md` (hook types in `types.ts`, destructured
hook result, retry flag in state) are justified.

## Promote

- **P1** — `apps/web/docs/patterns/10-localization.md`, **Messages**, the plural bullet: replace
  "checks that each locale has exactly its categories, each with `{count}`." with "checks that
  each locale has exactly its categories, whose texts either all hold `{count}` or none does (a
  text filled with another placeholder, such as a joined list `{weeks}`, US-06-21-web)."
- **P2** — same file, the ADR-020 bullet, after the `formatDuration` clause insert: "a list of
  items joined as a sentence with `formatList(locale, items)` (`Intl.ListFormat` conjunction,
  long, plain spaces: "A, B, and C" / "A, B і C") (US-06-21-web);". Index row unchanged.
- **P3** — `docs/architecture/module-map.md`, web `goals` row, replaced by:

| `goals` | Goals List page (BFF `GET /api/goals`, URL filters `view`/`status`/`projectId`/`priority`), Goal Details page (Archive, Mark as Completed, Restore and Reopen via BFF `POST /api/goals/[id]/archive`, `/restore`, `/complete`, `/reopen`; Update Progress is a local `FormDialog` over the Progress section and the empty history, saving through BFF `PATCH /api/goals/[id]/progress`, then `router.refresh()` and the history invalidated; a `409 stale_write` re-reads the page (`router.refresh()`) and offers Reload Current Progress; `goal_completed` / `goal_archived` / `project_archived`, or a re-read that finds the Goal not updatable, locks the dialog (Close only); its Progress History section is a TanStack paged read of BFF `GET /api/goals/[id]/progress-events`, ADR-019; its Contributions section is a slot from `contributions`, D-04-29), Create Goal page (`/goals/create`, also from a Project via `?projectId=`) and its reusable form (D-01-09), Edit Goal page (`/goals/[id]/edit`, BFF `PATCH /api/goals/[id]`); the Deadline `DatePicker` starts at the api's today (D-04-16, D-04-18); the Archive and Mark as Completed confirmations read, on every opening, the weeks whose plans will need a review (`useGoalImpact`, TanStack, `staleTime`/`gcTime` 0, `networkMode: 'always'`) through BFF `GET /api/focus/impact/goal-archive/[goalId]` and `/goal-completion/[goalId]` (no `withSameOrigin`, `no-store`, `bffErrorResponse` only; `lib/api/get-goal-archive-impact.ts`, `get-goal-completion-impact.ts`), name them as `formatCalendarRange` joined by `formatList` and, on completion, the stays line from `staysInCurrentWeek`; confirm `aria-disabled` until the read succeeds, a failed read shows a Banner with Try again, a session end leaves through `useSessionClearRedirect`; the web derives no week (US-06-21-web, D45, D-06-31); later Goals pages | delivered | EPIC-03, 05, 06 |

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
- `messages.spec.ts` narrows the plural check to "all `{count}` or none" (spec F3, approved at
  HUMAN_SPEC_APPROVAL); P1 records it in pattern 10.
- Residual: `staysInCurrentWeek` together with the current week in `weeks` cannot reach this UI
  (spec R5); both lines would show if the api ever answered it.
- N1, N2: options above; both matter mostly for US-06-22-web (the Project archive read).
