---
artifact_type: review
story: US-06-20-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T11:53:35Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
verdict: PASS
---

# US-06-20-web — Review

## Verdict

PASS — checks pass, every AC is covered by a passing test, and F1 (the `theme.css` comment past
100) is resolved; F2 stays non-blocking.

Rerun for `implementation.md` v3: the only code change since v1 of this review is the
`--warning-text` comment in `theme.css`, moved above the declaration (88 chars, value unchanged).

## Checks

Base `d9a4b40`; diff: 23 tracked files + 2 untracked, all in `apps/web/src`.

| Command | Exit | Result |
| - | - | - |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated (7.10.1) |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 3718, web 12926 tests passed; 3 lint warnings, all in files outside the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `node scripts/pattern-check.mjs d9a4b40` | 1 | one §9 line, `plan-review-lines.tsx:14` (F2, covered by the topic) |
| `grep -rn "inactiveHint\|isSnapshot" apps/web/src` (plan Checks) | 1 | no match |
| SHA-256 of the 13 files in `tests.md` | — | all 13 equal |
| `awk 'length>100' theme.css` | — | lines 23, 34 only, both outside the story's hunks |

## AC coverage

| AC | Test | Passing |
| - | - | - |
| AC-1 | `plan-table.spec` "one inactive line…" and "highlights the row…" (en/uk); `index.spec` gate AC-1; `plan-goal-cell.spec` (icon, `sr-only` label, order); `weekly-plan-view.spec` (AC-1, AC-4) | yes |
| AC-2 | `plan-table.spec` "unallocated line first…" and "no line … for unallocated alone" (en/uk) | yes |
| AC-3 | `plan-table.spec` Completed Goal (en/uk); `index.spec` "no warning line for a Goal the api does not mark"; `plan-goal-cell.spec` without the prop | yes |
| AC-4 | `weekly-plan-view.spec` (en/uk); `plan-table.spec` Not allocated follows `unallocated` (5% with needsReview false; none at 0 with needsReview true), unmarked archived Goal | yes |
| AC-5 | `version-history.spec` "Needs Review reasons" (two cases) | yes |
| AC-6 | `get-weekly-plan.spec` (5 bad-body cases + `toReasons` table), `list-weekly-plan-versions.spec` (5 cases + `toHistory`), `get-carry-forward.spec`, `confirm-weekly-plan.spec`, `save-weekly-plan.spec` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | - | - | - | - | - |
| F1 | blocking — **resolved** | Patterns (comment width) | `apps/web/src/styles/theme.css:44` | Changed `--warning-text` comment was 114 characters. | Done in `implementation.md` v3: comment on its own line above the declaration, 88 chars. |
| F2 | non-blocking | Patterns §9 | `week-tab-gate/plan-review-lines.tsx:14` | `pattern-check` prints the class set `mt-0.5 size-4 shrink-0 text-warning` as repeated. Covered: §9 "`.hint-line` … the icon keeps `mt-0.5 size-4 shrink-0`" prescribes it on a hint-line icon; the line is moved from the deleted hint in `weekly-plan-view.tsx`, so the number of copies did not grow. | None in this story; see For the human. |

Reviewed with no finding: readers stay `server-only` and validate both new fields strictly (AC-6,
`NeedsReviewReason` from the generated client); no BFF route, cookie, token or logging change;
`en` + `uk` for the three keys, `inactiveHint` gone from both; tokens only (`bg-warning-soft`,
`text-warning-text`, asserted 4.67:1 pair); `cn()` for the row class; no memoisation (§1);
`plan-review-lines.tsx` flat with one importer (§8); no Next.js API added. Test repair
`route.spec.ts` (both fields added to `nestPlan`) is setup only and listed in `implementation.md`
and `tests.md`.

## Promote

- `P1` — `apps/web/docs/patterns/09-styles.md`, the "Three oranges" bullet, after
  "…and is never badge text. (D-03-35, US-03-12-web)": "A non-decorative warning icon on
  `--warning-soft` (a row cue) uses `--warning-text` too (4.67:1, WCAG 1.4.11). (US-06-20-web)"
- `P2` — `09-styles.md`, the "A data table uses the shared classes" list, a new sub-bullet:
  "A row the api marks for attention takes `cn('group data-table-row', 'bg-warning-soft
  hover:bg-warning-soft')` and, in its row header after the state badge, an `aria-hidden`
  `TriangleAlert` (`size-4 shrink-0 text-warning-text`) with an `sr-only` label; colour is never
  the only cue (NFR-005). (US-06-20-web)" No new index line (existing §9).
- Module map, row `focus` (web, status `delivered`), two edits in place:
  - "…a Project archived / Archived / Completed badge and one warning line, Total and Not
    allocated from the response)" → "…a Project archived / Archived / Completed badge, Needs
    Review reason lines under the table and highlighted causing rows from the api's
    `needsReviewReasons` / `causesNeedsReview` (the web derives no reason), Total, and Not
    allocated on `unallocated > 0` (US-06-20-web, BR-019, WF-AC-41))".
  - "…read-only `PlanTable` (`isSnapshot`: Not allocated on `unallocated > 0`)" → "…read-only
    `PlanTable` with the item's own reasons and causes (US-06-20-web)".

## For the human

- Deferred manual checks: none (`tests.md` → Deferred manual checks: None).
- F2: `implementation.md` reports `pattern-check --gate` as clean, while the run against the base
  prints the §9 line. It is the moved hint icon; a later story could give hint-line icons one home
  (a `.hint-line-icon` like `.notice-line-icon`), which would also cover
  `day-total-warning.tsx:15` and `plan-form-row.tsx:97`. Not in this story's scope.
- F1 (resolved) was outside `pattern-check`'s reach (CSS); a later harness change could add CSS
  comments to its width check.
- Readers are stricter for five routes (AC-6): a body from an api without US-06-20-api now shows
  the Load error. US-06-20-api must ship first (it is `depends_on`).
- Behaviour change on all plans: "Not allocated" now follows `unallocated > 0`, not `needsReview`
  (AC-4, closes US-06-20-api F5).
