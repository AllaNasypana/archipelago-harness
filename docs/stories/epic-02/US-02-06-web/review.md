---
artifact_type: review
story: US-02-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T21:39:11Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/implementation.md, version: 1 }
verdict: PASS
---

# US-02-06-web — Review

## Verdict

PASS — every check passes, AC-2/3/4 are covered by passing tests, the diff matches spec and plan; AC-1, AC-5 and the NotFound column check are manual and left for the human.

## Checks

Base `d726fa6`; run from the repo root.

| Command                                           | Exit | Result                                                                                                          |
| ------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                      | 0    | postgres, mailpit healthy                                                                                       |
| `pnpm --filter @archipelago/api prisma:generate`  | 0    | generated                                                                                                       |
| `pnpm --filter @archipelago/web prisma:generate`  | 0    | generated                                                                                                       |
| `pnpm format:check`                               | 0    | all files use Prettier style                                                                                    |
| `pnpm turbo run lint typecheck test build`        | 0    | 12/12 tasks; api 1418 tests, web 200 files / 2950 tests; web lint 1 pre-existing warning (`priority-field.tsx`) |
| `pnpm --filter @archipelago/web test:int`         | 0    | 11 files / 252 tests                                                                                            |
| Plan grep `max-w-6xl flex-col gap-6` under `app/` | —    | one hit: `projects/layout.tsx`                                                                                  |

## AC coverage

| AC   | Test                                                                                                                                                                                     | Passing                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| AC-1 | Manual (tests.md); supporting: `create/page.spec.tsx` card `card w-full max-w-3xl p-6 sm:p-8`, no `max-w-6xl` in the page                                                                | supporting yes; manual not made |
| AC-2 | `project-page-header.spec.tsx` (link name + `href` en/uk, link before `h1`, subtitle wrapper, no `p`); `create/page.spec.tsx` (one header, `backLabel`/`backHref` en/uk, no inline `h1`) | yes                             |
| AC-3 | `create-project-form.spec.tsx` "has no divider above the actions and keeps Cancel before Create Project"                                                                                 | yes                             |
| AC-4 | Existing create, Details, NotFound, LoadError specs unchanged and green; page spec metadata + `notFound()`; manual NotFound column                                                       | automated yes; manual not made  |
| AC-5 | Manual (tests.md)                                                                                                                                                                        | not made                        |

## Findings

| #   | Severity     | Part         | File:line                                        | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Fix                                                                        |
| --- | ------------ | ------------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| F1  | non-blocking | Correctness  | tests.md manual rows                             | AC-1, AC-5 and the AC-4 NotFound column check have no evidence (`not met`). Non-blocking because story AC-1/AC-5 say "Checked manually at acceptance" and spec Verification assigns them (and the NotFound check) to HUMAN_ACCEPTANCE; automated tests cover AC-1's classes and AC-4's behavior, nothing automated covers AC-5.                                                                                                                                                                                                                                                                       | Human makes them at acceptance (For the human).                            |
| F2  | non-blocking | Test repairs | `create/page.spec.tsx` (hash differs)            | The file is untracked, so the pre-repair content cannot be diffed (only the tests.md hash survives); implementation.md says "3 places", the current file has two `props.className` uses. Checked the current assertions against the tests.md test names and plan matrix instead: listed repair `element.className` → `element.props.className` is technical, no expectation is loosened, and it makes the "no `max-w-6xl`" check non-vacuous. But the red run's card failure was the broken lookup (and a typecheck error), not the missing class, so TEST_FIRST red was partly for the wrong reason. | None for this story; test-writer runs `typecheck` on new specs before red. |
| F3  | non-blocking | Correctness  | `create/page.spec.tsx` header test               | Title and subtitle are asserted only as `typeof 'string'`, while spec Verification AC-2 names `projects.create.heading` / `subtitle`. The page passes exactly those keys (diff), so the risk is low.                                                                                                                                                                                                                                                                                                                                                                                                  | Optional: assert the en/uk message values.                                 |
| F4  | non-blocking | Readability  | `create/page.spec.tsx` `elements.indexOf(card!)` | Non-null assertion (web code principles) after `toBeDefined()`; harmless in a test.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Optional: `card as ReactElement` or guard.                                 |

Other parts reviewed, no finding:

- Boundaries/Security: no BFF, session, cookie, api or logging change; the page imports through `@/features/projects` `index.ts` (pattern 08).
- Patterns: 06 static frame kept; 08 page composes only and the form renders no surface; 09 one home for the column, no new class or raw color; 09a `link` utility gives `focus-ring`; 10 `appShell.nav.projects` reused, no new key.
- Framework: `LayoutProps` and `layout.tsx` per `next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md` (exists, not deprecated). Deleting `[id]/layout.tsx` keeps Details and its `not-found.tsx` under the parent column.
- Scope: only the six planned files and three specs, all in `apps/web`.

## Promote

- **P1** — `apps/web/docs/patterns/06-suspense.md`, last bullet ("Errors… `not-found.tsx`"). In the sentence "A page column shared by the page and its `not-found.tsx` lives in the segment `layout.tsx`.", replace "in the segment `layout.tsx`" with "in the nearest segment `layout.tsx` that covers them" (spec Open points); change the bullet's trailing citation `(US-02-03-web)` to `(US-02-03-web, US-02-06-web)`. No index change (topic §6 exists).

## For the human

**Before accepting** (F1; `pnpm dev`, signed in):

1. `/en/projects/create` at ≥ 1440 px beside `/en/projects/<id>` and `docs/design/mockups/epic-02-projects/02-create-project.html` Default: same title left edge, back link "Projects" above the title, card at most `max-w-3xl` and left-aligned, no divider above Cancel / Create Project. Screenshot.
2. Tab from the page start: the back link gets a visible ring before the form fields; Enter opens `/en/projects` (list page arrives with US-02-02-web).
3. `/en/projects/<missing id>`: NotFound in the same column as Details. Screenshot.
4. `/en/projects/create` at 360 px: no horizontal page scroll. Screenshot.

Look at: `projects/layout.tsx` (new segment layout, replaces `[id]/layout.tsx`) and the `ProjectPageHeader` wrapper `div.min-w-0`, which Details, NotFound and LoadError now also render (no visual change expected).

Residual risk: the divider removal also reaches Edit (US-02-04-web) and the EPIC-06 onboarding step through the shared form (R5), by design.
