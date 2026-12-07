---
artifact_type: review
story: US-03-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T12:38:33Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-02-web — Review

## Verdict

PASS. All checks pass and all 33 test hashes match `tests.md`. Every AC has a passing test. Blocking findings R1 to R3 of version 1 are resolved. The AC-5 manual check is left for the human (R7).

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| R1 | resolved | `GoalDetailsFallback` draws mockup 09 Loading: `w-16` back link, `w-72` title, a card with 4 bars, and a card with an `h-2` bar. The shared frame is in `components/ui/details-skeleton.tsx`. `ProjectDetailsFallback` passes its old sizes, so its markup is unchanged and its spec passes unedited |
| R2 | resolved | The description paragraph is in `components/ui/description-text.tsx`, used by both details pages |
| R3 | resolved | `BannerKind` is in `features/goals/types.ts`; `goal-view-state.ts` imports it with `import type` |
| R4 | resolved | `projects.list.filters` and `columns` are no longer in the `en.json` / `uk.json` diff |
| R5 | still open (minor, declined) | `GoalStatusBadge` is still a client component. This is harmless |
| R6, R7 | unchanged | See Findings |

## Checks

Base `a651728`. The diff has 42 tracked files plus untracked files: `features/goals`, the `goals/` routes, and the shared `components/ui`, `hooks`, `lib` and `types` files.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | services up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api: 88 files, 1686 tests. web: 298 files, 4432 tests. Web build compiled (69 pages). Web lint: 0 errors and 2 warnings, both on lines the story did not touch (`edit-project.spec.tsx:36`, `priority-field.tsx:37`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files, 260 tests |
| plan § Checks greps | — | Outside specs, nothing matches `project-title`, `PROJECT_TITLE_ID`, `ProjectPageHeader`, `useRetryProjectLoad` or `form.priorityOptions`; the only hit is the function name `focusProjectTitle`. No `style={{` |
| Test hashes vs `tests.md` | — | 33 of 33 match. No test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-details.spec.tsx`, `goal-progress.spec.tsx`, `progress-bar.spec.tsx`, `get-goal.spec.ts` | yes |
| AC-2 | `goal-view-state.spec.ts`, `goal-progress.spec.tsx`, `goal-status-badge.spec.tsx`, `goal-details.spec.tsx` | yes |
| AC-3 | `goal-view-state.spec.ts`, `goal-banner.spec.tsx`, `goal-details.spec.tsx`, `banner.spec.tsx` | yes |
| AC-4 | `get-goal.spec.ts`, `require-goal.spec.ts`, `goal-details-gate.spec.tsx`, `goal-load-error.spec.tsx`, `goal-not-found.spec.tsx`, `goal-details-fallback.spec.tsx`, `goals/[id]/page.spec.tsx`, `not-found.spec.tsx` | yes |
| AC-5 | `format-date.spec.ts`, `format-number.spec.ts`, `messages.spec.ts` parity, `goal-details.spec.tsx` (en/uk, long names) | automated: yes; manual: not made (R7) |
| AC-6 | `intl-scan.spec.ts` | yes |
| AC-7 | moved `page-header`, `use-retry-load` and `priority-badge-class` specs; Projects specs with only the edits the spec allows; `project-details(-fallback)` specs unedited | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| R5 | minor | Readability | `features/goals/components/goal-status-badge.tsx:1` | A client component (`useI18n`), while its siblings take `locale` and render on the server | Optional; may be revisited when US-03-04-web reuses the badge in the list |
| R6 | minor | Framework | `implementation.md` § Deviations | The implementor did not re-read the Next.js guides. The reviewer confirmed in round 1 that `forbidden.md`, `not-found.md` and `generate-metadata.md` exist and that no API the diff uses is deprecated | None |
| R7 | minor | Correctness | `tests.md` § Manual check | The AC-5 manual check has no evidence. Automated tests cover the formatting and `wrap-anywhere` | The human makes it before accepting (below) |
| R8 | minor | Scope | `components/ui/details-skeleton.tsx`, `description-text.tsx` | These two shared pieces are not in the plan's Changes. They were added to fix R1 and R2, as `implementation.md` § Deviations records, and the Projects output is unchanged | None |

Security: OK. `get-goal.ts` is `server-only`. It encodes the ID, sends a bearer token, uses `no-store` and a timeout, never throws or logs, shape-checks the body and returns only UI fields. There is no BFF route, and no token reaches a client component. `403` maps to `forbidden()`, and session codes go through `redirectIfSessionEnded`. The web computes no status (AGENTS.md §3.2).

## Promote

- **P1** — `apps/web/docs/patterns/10-localization.md`, "Messages". Replace "Not built yet: the first story that needs it adds the functions and writes the rule here." with:
  > Dates and numbers are formatted with `formatCalendarDate(locale, 'YYYY-MM-DD')` (`medium`, read as UTC) and `formatPercent(locale, 0-100)` from `@/features/i18n`; `LOCALE_TAGS` maps `en` → `en-US`, `uk` → `uk-UA`. A new style is a new function there, with its `en` / `uk` expectation in its spec. `features/i18n/utils/intl-scan.spec.ts` fails on an `Intl.*` or `toLocale*String(` call in non-spec `src` files outside `features/i18n`; its one exception is `features/auth/utils/browser-time-zone.ts` (time-zone detection). (US-03-02-web)
- **P2** — `09-styles.md`, the `Banner` bullet. Append:
  > An optional `action` (one link, e.g. "Go to the project") sits under the description; title and description wrap with `wrap-anywhere`. (US-03-02-web)

  Add after the `.skeleton` line:
  > A progress value is the text plus a decorative `ProgressBar` (`components/ui/progress-bar.tsx`: native `<progress max=100>`, `aria-hidden`, class `.progress-bar` in `components.css`); no inline width. A details page's Loading state is `DetailsSkeleton` (`components/ui/details-skeleton.tsx`) with its own bar sizes. (US-03-02-web, D-03-18)
- **P3** — `09-styles.md`, after the `PageStateBlock` bullet:
  > A page header is `PageHeader` (`components/ui/page-header.tsx`: back link, `h1` `id={PAGE_TITLE_ID}` with `tabIndex={-1}`, badges, actions). A Details row is `DetailRow`, a stored description `DescriptionText`, a Priority badge `PriorityBadge`; Priority labels and hints are the top-level `priorityOptions` messages. (US-03-02-web)

  In `09a-interactive-elements.md`, Keyboard: change "focus moves to the page title (`h1` with `tabIndex={-1}`)" to "focus moves to the page title (`PAGE_TITLE_ID`, `h1` with `tabIndex={-1}`)".
- **Module map** — `docs/architecture/module-map.md`, web features table. Replace the `goals` row with:
  ``| `goals` | Goal Details page (read on the server); later Goals pages and forms, Update Progress, Progress History | delivered | EPIC-03, 05 |``

No new index rows: no new topic.

## For the human

**Before accepting** (R7, the AC-5 manual check in `tests.md`). Use a Goal and a Project whose names are 120 characters with no spaces.

1. Open `/en/goals/{id}` and `/uk/goals/{id}` in each mockup 09 state: Active, Active at 100%, Completed, Archived, Project archived, Goal and Project archived, Loading, Error.
2. Check each state at 320, 360, 640, 1024 and 1440 px. There must be no horizontal scroll.
3. Compare the `<progress>` bar with mockup 09 in Chrome and Safari.
4. Evidence: one screenshot per state at 320 px and one at 1440 px.

What to look at in the diff:

- In Projects, the `h1` id changes from `project-title` to `page-title` (AC-7).
- `Banner` now applies `wrap-anywhere` to every existing banner.
- Projects now uses the new shared `DetailsSkeleton` and `DescriptionText`.

Residual risks:

- The ADR-020 expectations depend on Node 24's ICU data (`.nvmrc`).
- `/<locale>/goals` shows Not Found until US-03-04-web (C5).
