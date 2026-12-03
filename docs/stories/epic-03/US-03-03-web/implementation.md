---
artifact_type: implementation_report
story: US-03-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T15:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-03-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/tests.md, version: 2 }
feedback:
  - { at: 2026-12-03T14:59:10Z, from: HUMAN_ACCEPTANCE, comment: 'AC-5 failed at 320 px (uk): header overflow; AC-7 added.' }
---

# US-03-03-web — Implementation

Paths under `apps/web/src/`; `F` = `features/goals/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `F/schemas/create-goal-query-schema.ts` | stub replaced: `z.object({ projectId: z.string().optional().catch('') })` | 1,2 |
| `F/utils/create-goal-origin.ts` | stub replaced: `resolveCreateGoalOrigin` (goals / project / unavailable, href per kind) | 1,2,6 |
| `F/components/create-goal-no-projects.tsx` | stub replaced: `StateBlock` + primary `ButtonLink` to Create Project | 3,5 |
| `F/components/create-goal-gate.tsx` | takes `searchParams`; owns `PageHeader`; branches load error / no projects / form; warning `Banner` in `.form-column` for an unusable id | 1,2,3,6 |
| `F/components/create-goal-fallback.tsx` | adds `PageHeader` (Goals link) before the skeleton | 5 |
| `F/components/create-goal-form.tsx` | props `initialProjectId`, `returnHref` to the hook; select shows `offeredProjects`; Cancel `href={cancelHref}` | 1,2,4,6 |
| `F/hooks/use-create-goal-form.ts` | opening Project value; `hasChanges` against it; `refusedProjectIds` state and `offeredProjects`; `project_archived` -> field error + cleared value + focus, no toast; Cancel to `cancelHref` | 1,4,6 |
| `app/[locale]/(protected)/goals/create/page.tsx` | non-async, `PageProps<'/[locale]/goals/create'>`, only Suspense + gate (`searchParams` unawaited); no header | 1,2,3,6 |
| `styles/components.css` | `.form-column` | 5 |
| `features/projects/components/edit-project.tsx` | column div uses `form-column` | n/a |
| `features/i18n/messages/en.json`, `uk.json` | `goals.create.unavailable.{title,text}`, `noProjects.{title,text,action}` | 2,3,5 |
| `components/layout/logo-mark.tsx` | optional `isCompactBelowXs` (default false): name in `<span class="sr-only xs:not-sr-only">` | 7 |
| `components/layout/brand-link.tsx` | renders `LogoMark name={messages.common.appName} isCompactBelowXs` instead of `Logo`; link, href, sr-only suffix unchanged | 7 |

`F/types.ts` (`CreateGoalOrigin`) came with the TEST_FIRST stub in its final shape; unchanged.

## Deviations from the plan

None. Next.js `searchParams` / `PageProps` as cited in the plan (`.../03-file-conventions/page.md`). AC-7 uses the existing `xs` breakpoint (360 px) as `profile-menu.tsx` does.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web lint` | exit 0; 0 errors, 2 warnings (pre-existing: `priority-field.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web test` | exit 0; 321 files, 5107 tests passed (AC-7 tests green), 0 failed |
| `pnpm format:check` | exit 0 |
| `pnpm --filter @archipelago/web build` | exit 0 |

Manual 320 px / 360 px check (AC-5, AC-7, tests.md): **not met**; no browser available to this stage. Listed for the human under "Before accepting".

## Test repairs

Round 2 (AC-7): none. Round 1 repairs:

| File | What changed | Why technical |
| --- | --- | --- |
| `F/components/create-goal-form.spec.tsx` | `renderInActivity` rendered `{...origin}` where `origin` resolves to the global `window.origin` (TS2698); removed there. `renderPage` of the leave-guard block accepted `origin` but never passed it to `CreateGoalForm`; now spreads it | typo / missing wiring; no expectation touched |
| `F/components/create-goal-fallback.spec.tsx` | added `vi.mock('next/navigation')` (`useRouter`) | `PageHeader`'s `GuardedLink` needs a router; "app router not mounted" before any assertion |
| `F/components/create-goal-gate.spec.tsx` | same `next/navigation` mock | same |
| `F/hooks/use-create-goal-form.spec.tsx` | Cancel-with-`returnHref` test: `guard.leave.mockClear()` before the cancel | an unarmed guard calls `leave` once on mount (`use-unsaved-changes-guard.ts`); the sibling Cancel test clears it the same way; expected call count unchanged |

## Notes for review

- `refusedProjectIds` keeps the refused id in state for the page's life; the cleared field then fails the required rule on the next submit (spec Form).
- Gate and fallback each build their own `PageHeader`; the fallback's back link is Goals (spec Open points).
- AC-7: other `LogoMark` users (`Logo` in AuthFrame, error pages) keep the full name; jsdom cannot evaluate media queries, so tests assert the classes.
- Pre-existing lint warnings left alone (not in this story).
