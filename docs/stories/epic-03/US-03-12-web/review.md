---
artifact_type: review
story: US-03-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T14:08:36Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-12-web — Review

## Verdict

PASS — every check passes, AC-1…AC-5 are covered by passing tests, the diff matches spec v3 and
plan v1; the only open item is the 320 px manual check (non-blocking, see "For the human").

## Checks

| Command                                          | Exit | Result                                                              |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                         |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                           |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                           |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                           |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks successful (4 cached); web test 388 files, 6643 passed  |
| `pnpm --filter @archipelago/web test:int`        | 0    | 13 files, 275 passed (incl. `app/api/goals/[id]/route.int-spec.ts`) |

## AC coverage

| AC   | Test                                                                                                                                                                              | Passing              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| AC-1 | `goal-overdue-badge.spec.tsx` (3); `goal-details.spec.tsx` "shows the Overdue badge … next to the Deadline date" (en, uk), "shows the badge once and not among the title badges"  | yes                  |
| AC-2 | `goal-details.spec.tsx` "shows no Overdue badge when the api reports false …" (past date, Completed, archived, archived Project), "No deadline and no badge"                      | yes                  |
| AC-3 | `goal-details.spec.tsx` en/uk text + `inline-row` parent, Project/Status rows; `messages.spec.ts` `overdue` key; 320 px: manual, not made (see "For the human")                   | yes (automated part) |
| AC-4 | `get-goal.spec.ts` flag as sent (3), unexpected for missing/null/"true"/1/true+null deadline (5), `isGoalReadBody` table (5); `list-goals.spec.ts` unchanged; `route.int-spec.ts` | yes                  |
| AC-5 | `theme.spec.ts` pair `warning-text`/`warning-soft` at 4.5, `--warning` still `#d97706`, `.badge-warning` uses `text-warning-text`                                                 | yes                  |

## Findings

Test repairs: all eight `tests.md` hashes match the working tree. The one unlisted test file,
`edit-goal-gate.spec.tsx`, is declared under `implementation.md` → Test repairs: fixture type
`Goal` → `GoalRead` plus `overdue: false`; no expectation changed — technical.

Boundaries and security: the read stays in `server-only` `lib/api/get-goal.ts`; no BFF route,
token, cookie or browser-visible field added; nothing logged. Contract: `GoalReadResponseDto.overdue:
boolean` exists in the generated client (`packages/api-client` not touched); `getGoal` returns
`unexpectedFailure` instead of defaulting (pattern 07; api spec AC-2). Overdue is never derived
from the date in the web (ADR-014, ADR-020). Framework: no Next.js API, file convention or flag
added. Patterns 01, 08, 09, 09a, 10, 12: each row of `plan.md` → Patterns holds in the diff.

| #   | Severity     | Part        | File:line                               | Finding                                                                                                                         | Fix                                                                             |
| --- | ------------ | ----------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `apps/web/src/styles/theme.css:6-7, 44` | The `--warning-text` fact is stated twice: in the header clause and in the inline comment of the token (spec asked for both).   | Optional: keep only the inline comment's contrast ratio, or leave as specified. |
| F2  | non-blocking | Manual      | `tests.md` → Manual check               | The 320–1440 px en/uk check and the P2 color check have no evidence (`not met`); automated tests cover the wrapping class only. | Human makes it at HUMAN_ACCEPTANCE (steps below).                               |

## Promote

- `P1` — `apps/web/docs/patterns/09-styles.md`, the "Three oranges" bullet — append:
  "Warning badge text uses `--warning-text` `#b45309` (4.67:1 on `--warning-soft`, asserted in
  `theme.spec.ts`); `--warning` stays the fill and icon orange of banners, toasts and state icons
  and is never badge text. (D-03-35, US-03-12-web)"
- `P2` — `apps/web/docs/patterns/09-styles.md`, after the `.status-icon` bullet — insert:
  "- A value shown with its badges on one row (a Details value plus status or Overdue badges) uses
  `.inline-row` (`components.css`: `flex flex-wrap items-center gap-2`), so it wraps at 320 px
  instead of overflowing. (US-03-12-web)"

No new index line: both extend topic 09, already in `web-patterns.md`. No module-map change (spec
F4: the `goals` web feature gains no new contract).

## For the human

**Before accepting** (manual check, `tests.md`, no evidence yet):

1. Create an Active Goal with a past Deadline in the UI (GOAL-AC-06); open Goal Details.
2. At 320, 360, 640, 1024 and 1440 px, in `en` and `uk`: the "Overdue" / "Прострочено" badge sits
   next to the date, wraps under it when narrow, no horizontal page scroll, text legible.
3. Complete or archive the Goal and reload: the badge is gone, status unchanged (GOAL-AC-38).
4. Open a P2 Goal / Project on the Projects and Goals pages: the P2 badge text is the darker
   orange `#b45309`.

Look at in the diff: `lib/api/get-goal.ts` (`isGoalReadBody`, the only logic), `goal-details.tsx`
Deadline row, `components.css` `.badge-warning` / `.inline-row`.

Residual risks: the P2 Priority badge changes color on every page that shows it (intended,
D-03-35); the mockup copies stay on the old color until the next mockup sync. `.badge-success`
stays at 2.99:1 until the EPIC-11 accessibility gate.
