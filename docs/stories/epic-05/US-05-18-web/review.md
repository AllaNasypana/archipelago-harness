---
artifact_type: review
story: US-05-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T21:20:40Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-18-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-18-web — Review

## Verdict

PASS. Every check is green and every AC has a passing test. The diff follows the spec and the plan, and there are no blocking findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 replayed from cache). Web: 605 test files passed. Api: 132 passed. Web lint: 0 errors and 3 warnings, all in files outside the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 21 files, 347 tests passed |
| `node scripts/pattern-check.mjs bd15f73` | 1 | 6 lines, all covered by an exception the topic states (below). No comment-width or lint line |
| `grep -rn contribution-list/contribution-delete-action apps/web/src` (plan → Checks) | 1 | no match (expected) |

pattern-check lines and the exception that covers each:

- §8 in `delete-contribution/index.tsx:13`, `contribution-delete-action/index.tsx:13` and `contribution-restriction-badge/index.tsx:8`. The script compares the component name with the basename `index`. §8 says "the component in `index.tsx`" of a folder named after it, and each folder is named after its component.
- §9 in `goal-contribution-table.tsx:24, 56, 59`. These are column width, padding and hide classes, which §9's data-table bullet keeps in the table's JSX. At line 56 the base cell was `numeric px-4 py-3 whitespace-nowrap` (`git show bd15f73`), and the story only added `hidden sm:table-cell`.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-contribution-table.spec.tsx`: the four headers in `en`/`uk`, Actions header classes, Duration hidden below `sm`, the `.data-table-figures` line (also with an empty Note), the Delete name, `aria-haspopup` and icon, Tab order. `goal-contributions-view.spec.tsx`: one Delete per editable row. `contribution-table.spec.tsx`: list line class. `contribution-delete-action/index.spec.tsx`: moved. The 320 px check is deferred | yes |
| AC-2 | `goal-contribution-table.spec.tsx`: each restriction and the combined ones show one badge in the D-05-25 order (`en`/`uk`), no button, no Restore, and the wrapping badge last. `contribution-restriction-badge/index.spec.tsx`. `lock-badge/index.spec.tsx` (`canWrap` and the default) | yes |
| AC-3 | `goal-contributions-delete.spec.tsx`: dialog content, Cancel focus, page `aria-hidden`, Cancel returns focus to the row's Delete, one `DELETE`, busy until the re-read (Esc and a second click ignored), re-read total/count/rows, Empty at 0, focus on the title, no toast. `goal-contributions-gate.spec.tsx`: the owner wraps the view, keyed `{goalId, to}` or `to: ''` | yes |
| AC-4 | `goal-contributions-delete-refused.spec.tsx`: the three locked codes, `goal_completed` (`en`/`uk`), close focus on the row's Delete or the title, `stale_write` → locked / stale / failed (missing, same version), `404` closes, 500/403/network/timeout → failed, three session codes → redirect. `to-reloaded-latest-row.spec.ts`. `latest-contributions-query.spec.ts` | yes |
| AC-5 | `goal-contributions-delete-refused.spec.tsx`: "shows the section inline Error with Try again… when the re-read after a delete fails". The plan's extra hook case was not added; the existing mutation case of `use-goal-contributions.spec.tsx` covers the same path (`tests.md` → Green on entry) | yes |
| AC-6 | `to-latest-contributions.spec.ts`; `latest/route.spec.ts` (eight fields, `no-store`); `get-latest-contributions.spec.ts` (each field missing or of the wrong type → `failed`) | yes |

Test repairs: 15 of the 17 hashed files match `tests.md`. The two that differ are the ones listed under `implementation.md` → Test repairs. Their TEST_FIRST version was never committed, so there was no diff to read. I judged each change from the current file:

- `goal-contribution-table.spec.tsx`: `NAME` is now "30 min" / "30 хв", which matches the fixture `entry(1)` (`30 * n`). This fixes a typo.
- `goal-contributions-delete.spec.tsx`: Cancel is now checked with `aria-disabled="true"`. That is the `keepFocus` state (§9a: `disabled` and `aria-disabled` look the same), and `delete-contribution/index.spec.tsx` accepts it too.

Both changes are technical; neither loosens a test.

Wiring of the stale lookup:

- The gate passes `{ goalId: id, to: today ?? '' }`, which is the key `useGoalContributions` builds (`filters = { goalId, to: today ?? '' }`).
- `latestContributionsQueryKey` is the one key builder for both the read and the lookup.
- The harness renders the real owner with `latest`.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `requests/get-latest-contributions.ts:13`, `requests/get-contribution-list-page.ts:9` | Two browser shape checks for the same `ContributionListItem`. The list's check is looser (no `version`, `archived`, `completed`). Folding them into one would change the list's validation, which is outside this story | Owner's choice: (a) leave as is; (b) a later story moves one strict check to `utils/` and both requests use it |
| F2 | non-blocking | Readability | `requests/get-latest-contributions.ts:3-11` | `isGoal` is `isProject` plus `completed`, so the goal's shared fields are checked by a function named for the project | Optional rename, e.g. `isNamedArchivable`; no behavior change |
| F3 | non-blocking | Readability | `types.ts:217` | `DeleteRowSource` also types the latest query's filters (`latestContributionsQueryOptions`) | Optional rename to `LatestContributionsFilters` |

## Promote

- **P1** `apps/web/docs/patterns/09-styles.md`, data-table bullet. After the `.data-table-meta` sentence, insert: "Figures shown under the name below a breakpoint (a hidden Date or Duration) use `.data-table-figures` (`text-xs text-muted-foreground tabular-nums`; the caller adds the breakpoint). (US-05-18-web)"
- **P2** `apps/web/docs/patterns/09-styles.md`, lock-badge sentence (§9, `.split-row` bullet). Replace "A lock badge is `LockBadge` (`components/ui/lock-badge/`)" with: "A lock badge is `LockBadge` (`components/ui/lock-badge/`; `canWrap` lets its label wrap inside a narrow table cell, US-05-18-web)"
- **P3** `docs/architecture/module-map.md`, web row `contributions`. Replace the closing "the Contributions section of Goal Details with Add (BFF `GET /api/contributions/latest`, D-04-29)" with "the Contributions section of Goal Details with Add and, per row, the list's Delete (the owner's stale lookup reads the section's five newest entries; a read-only row shows its badge only, no Restore; BFF `GET /api/contributions/latest`, D-04-29, D-05-17, D-05-29)". The status stays `delivered` and the epics `EPIC-04, 05`.
- **P4** `docs/design/README.md` → EPIC-04 → From Goal Details (line 475). Replace "the five newest entries (Date, Duration, Note) with no row actions" with "the five newest entries (Date, Duration, Note, Actions: the list's Delete; a read-only row shows the list's one restriction badge, with no Restore, D-05-17, D-05-29)". Owned by this story under D-05-17.
- **P5** `docs/epics/EPIC-04_Contributions_Management.md`, after CON-AC-33, add: "- **CON-AC-33a** (D-05-17): The Contributions section of Goal Details gives each entry the list's Delete, with the list's restrictions; a read-only row shows its badge only (D-05-29)."

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
- The human amended C1 (re-entry 2026-12-14T20:50:03Z): below `sm` a row now shows Date with Duration and Note under it, then Actions. `clarification.md` still records the old layout. Record the amendment with P4 if the clarification should match.
- What to look at in the diff:
  - `use-delete-contribution-state.ts` `handleStale`: the branch on `latest`. On Goal Details a row missing from the five is `unchanged` → `failed`, never `gone` (C2).
  - `goal-contribution-table.tsx`: the new Actions column and the Duration hidden below `sm`.
- `toLatestContributions` now returns `items` unchanged: the spec requires whole rows, and the adapter already strips the extra fields.
- Residual risk: Goal Details still calls `useUrlContributionFilters` (unused there). It is allowed inside the gate's `<Suspense>` (spec → Open points) and the build passed.
