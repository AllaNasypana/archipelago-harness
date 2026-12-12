---
artifact_type: review
story: US-05-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T20:09:27Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/tests.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-03-web — Review

## Verdict

PASS: every check passes, each AC has a passing test, and both blocking findings of v1 are
resolved. No new blocking finding.

## Previous findings (v1)

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `use-update-progress-form.spec.tsx:696-705` asserts both `invalidateQueries` calls after the stale answer. Its other expectations are kept |
| F2 | resolved | `use-update-progress-form.ts:72-82`: `onSettled` now invalidates for every outcome except `session_ended`. It refreshes only for `updated`; `stale` re-reads through `save()` |
| F3, F4 | non-blocking, carried | see Findings |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached). Web: 585 files, 10593 tests. Api: 131 files, 3053 tests. Lint: 0 errors and 3 warnings, all outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 20 files, 340 tests |
| `node scripts/pattern-check.mjs 0051452` | 0 | nothing found (12 files; 25 checked for comment width) |

Test hashes: all 14 files match `tests.md` v2. The one recorded repair is in
`update-progress-states.spec.tsx` and touches teardown only (held re-reads resolved in
`afterEach`). Its hash in `tests.md` already includes the repair.

Framework and patterns: the cited guide
`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` exists. The
diff uses only `useRouter().refresh()` inside a transition. The Next internals behind the Back
design hold in the installed version, which I checked because `implementation.md` says the
implementor did not:

- `app-router-instance.js:151-154`: an `ACTION_RESTORE` marks the pending action `discarded`.
- `app-router-state.js:326,438`: these actions set `preserveCustomHistoryState: false`.
- `app-router.js:96`: so the history state is replaced without custom keys.

Each row of `plan.md` → Patterns holds in the diff:

- 01: no manual memo; refs are read in effects only.
- 03: local `FormDialog`.
- 07: codes are mapped in the adapter, and the outcome is chosen by `code`.
- 08: types live in `types.ts`; the re-read logic sits in `use-progress-reread.ts`.
- 09 / 09a: existing classes `badge-warning`, `inline-row` and `form-actions`; no raw color.
- 10 / 10a: `formatPercent` and `formatMessage`, both locales; `DescriptionField` is extended.
- 13: `router.refresh()` runs in a transition.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `update-goal-progress.spec` / route spec / route int-spec: 409 rows; mapper and request specs → `stale`; hook "stale answer" (busy, one PATCH, invalidations, already re-read page); states "stale" (Banner + percent, Outdated, struck-through, disabled controls, Note editable, Save `aria-disabled`) | yes |
| 2 | hook Reload (only Reload pending, Cancel closes, adopts value + `version`, Note kept, next save sends it, same value blocked); states Reload (label kept, status text, slider focus) | yes |
| 3 | mapper/request → `locked`; hook locked (3 codes, `forgetOpener`, leave then refresh, by re-read); states locked (one Banner, read-only Note, Close only, Close before re-read → title); `goal-details-can-update.spec`; `description-field` readOnly | yes |
| 4 | states: focus on Reload, Close and slider; `uk` cases; `progress-dialog-strings.spec` | yes; browser rows deferred |
| 5 | states: closers ask or skip, Cancel never asks, Back during re-read and Reload, one entry after a stripped marker; hook baseline after Reload; `remarkSentinel` and `markSentinel` specs | yes |
| 6 | hook and states: same `version` after re-read → `errors.unexpected`, guard armed | yes |
| 7 | states: `week_finalized`, unknown 409, 500, network and timeout → `saveFailed`, one call; adapter and route rows map `409 week_finalized` → 500 | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Readability (§8) | `update-progress-form.tsx:54,146,185-189` | The view derives a few small values itself: `percentOf`, `isSameValue && !isStale && !isLocked`, and the choice of the failure Banner's title. Each is one expression. The §8 table moves only "derived values beyond one expression" to the hook. `LOCKED_CODES` in the mapper util follows the precedent `REFUSAL_CODES` in `contributions/utils/to-update-contribution-outcome.ts` | Optional: the hook returns `isSameValueHint` and `failureTitle`, and the view calls `formatPercent(locale, …)` directly, as it does at l. 124 |
| F4 | non-blocking | a11y | `update-progress-form.tsx:96-100` | The reloaded `role="status"` element mounts together with its text. Some screen readers announce only a change to a live region that already exists | The deferred browser pass listens for the announcement. If it is silent, keep the element mounted and change only its text |

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md`, `409 stale_write` bullet (l. 21), at
  its end, insert: "A form dialog whose resource is a server-rendered prop (no BFF `GET`)
  re-reads with `router.refresh()` in its own transition and judges the fresh prop where the
  transition stops pending. A prop that is no longer editable locks the dialog (Close only).
  (US-05-03-web)"
- **P2** — `apps/web/docs/patterns/08-file-roles.md`, leave-guard paragraph (l. 51), after
  "…arms again if the re-read brings no new version.", insert: "A dialog whose re-read is
  `router.refresh()` keeps the sentinel instead and calls `remarkSentinel()` when the re-read
  ends, because the refresh strips the marker from the history entry. (US-05-03-web)"
- **P3** — `docs/architecture/module-map.md`, web `goals` row (l. 67), after "then
  `router.refresh()` and the history invalidated;", insert: "a `409 stale_write` re-reads the
  page (`router.refresh()`) and offers Reload Current Progress; `goal_completed` /
  `goal_archived` / `project_archived`, or a re-read that finds the Goal not updatable, locks
  the dialog (Close only);". The rest of the row is unchanged, and its status stays `delivered`.

## For the human

- Deferred to the epic's verification pass: 4 check(s), `tests.md` → Deferred manual checks.
- The Back design depends on Next internals: a restore discards a pending refresh, and a refresh
  strips custom history keys. Both hold in the installed Next (see Checks), but a Next upgrade
  can change them. The deferred Back rows prove the behavior in real browsers.
- Owner 4: the read-only locked Note overrides "the fields disabled" in README → EPIC-05
  Conflict and EPIC-04 Edit. The README wording needs your edit; it is a design doc, not a
  pattern.
- Known edge, accepted in the spec: if the gate read fails during a re-read, `GoalLoadError`
  unmounts the dialog. The input is lost; nothing was saved.
