---
artifact_type: test_report
story: US-03-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T15:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-03-web/plan.md, version: 2 }
feedback:
  - { at: 2026-12-03T14:59:10Z, from: HUMAN_ACCEPTANCE, comment: 'AC-5 failed at 320 px (uk): header overflow; AC-7 added.' }
---

# US-03-03-web — Tests

Paths under `apps/web/src/`; `F` = `features/goals/`. Version 2 adds AC-7 (rows below, new rows marked AC-7); AC-1..AC-6 tests are unchanged in intent and were green when this version was written. Level: U unit, C component, R route.

## Tests

| AC      | Test file                                         | Test name (summary)                                                                                                                                                  | Level |
| ------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1,2,6   | `F/schemas/create-goal-query-schema.spec.ts` (new) | absent/undefined → undefined; UUID, `x`, `''`, uppercase kept; array, `[]`, number, null → `''`; other keys ignored                                                  | U     |
| 1,2,6   | `F/utils/create-goal-origin.spec.ts` (new)         | absent → goals; usable → project (id, name, href from list, en/uk); `''`, non-UUID, unknown, uppercase, spaces, array → unavailable + Goals href; empty list         | U     |
| 1,2,3,6 | `F/components/create-goal-gate.spec.tsx` (rewritten) | header + form props + no banner (no projectId); Project-name back link and preselection; one banner for 5 unusable values (en/uk), above the card, outside form; no projects ± projectId → block only; load error ± projectId | C     |
| 3,5     | `F/components/create-goal-no-projects.spec.tsx` (new) | en/uk title, text, one Create Project link to `/<locale>/projects/create`, no controls                                                                          | C     |
| 1,4,6   | `F/hooks/use-create-goal-form.spec.tsx` (changed)  | preselection sent; no arm for preselection, arm/leave on change; Cancel target with `returnHref` en/uk; create from Project opens the Goal; `project_archived` → Project error en/uk + focus + no toast; refused Project dropped; cleared → required error; kept values resent; empty list | U     |
| 1,2,4,6 | `F/components/create-goal-form.spec.tsx` (changed) | preselected and changeable; Cancel href/push to return target; preselected sent; `project_archived` en/uk → alert under Project, focus, option gone, values kept, no toast; resubmit in another Project; preselected refused; empty select then required error; leave guard silent for preselection only | C     |
| 5       | `F/components/create-goal-fallback.spec.tsx` (changed) | en/uk header: one h1, subtitle, Goals back link; skeleton, `aria-busy`, `role="status"` kept                                                                       | C     |
| 1,2,3,6 | `app/[locale]/(protected)/goals/create/page.spec.tsx` (rewritten) | sync page; only Suspense + fallback + gate; `params` and unawaited `searchParams` passed by identity; metadata en/uk                                          | R     |
| 5       | `features/i18n/utils/messages.spec.ts` (existing)  | en/uk parity of the five new keys: run only; no new red test (AC-5 strings half is also asserted by the uk gate and no-projects tests)                               | U     |
| 7       | `components/layout/brand-link.spec.tsx` (changed) | name span has `sr-only xs:not-sr-only` en/uk, inside the link, mark visible; href and accessible name unchanged in uk (green on entry, regression guard)            | C     |
| 7       | `components/layout/logo-mark.spec.tsx` (changed)  | `isCompactBelowXs`: name span `sr-only xs:not-sr-only`, text in DOM; no prop and `false`: no `sr-only`, no `xs:` class; mark stays `aria-hidden`                     | C     |
| 5,7     | Manual (below)                                    | 320 px, four new states, en and uk; header logo at 320 and 360 px                                                                                                    | —     |

Existing tests changed on purpose (spec Form, last bullet): `project_archived` toast/Name-focus cases removed from the hook and form specs (replaced by the AC-4 cases); gate, fallback and page specs rewritten (header moved, `searchParams`, empty list → block). Rows that passed before and still describe unchanged behavior were left as they are.

### Manual check (AC-5, AC-7)

| Check | Steps | Evidence | Status |
| ----- | ----- | -------- | ------ |
| No horizontal scroll at 320 px, four states, en and uk | `pnpm dev`, width 320 px, repeat in `/en/` and `/uk/`. (1) `/<locale>/goals/create?projectId=<id>` of a Project with a long unbroken name; (2) `?projectId=abc`; (3) a Workspace without Active Projects; (4) submit with a Project archived meanwhile. Header, banner, block, back link and error text wrap or fit. | Screenshot or `document.documentElement.scrollWidth <= 320` per state and locale | not met |
| Header logo (AC-7) | Same session: at 320 px the header logo shows only the mark; at 359 px still only the mark; at 360 px the mark and "Archipelago". The link is still named "Archipelago, Dashboard" (uk: "Archipelago, Дашборд") and opens the Dashboard. Auth and error pages keep the full logo. | Screenshots at 320 and 360 px, en and uk | not met |

## Stubs

Only so the specs compile; IMPLEMENTATION fills or replaces them.

- `F/types.ts`: adds `CreateGoalOrigin` (final shape from the spec).
- `F/schemas/create-goal-query-schema.ts`: `createGoalQuerySchema`, `parse` throws `not implemented`.
- `F/utils/create-goal-origin.ts`: `resolveCreateGoalOrigin`, throws `not implemented`.
- `F/components/create-goal-no-projects.tsx`: `CreateGoalNoProjects({ locale })`, throws `not implemented`.
- `F/hooks/use-create-goal-form.ts`: object signature `{ projects, initialProjectId?, returnHref?, onCreated? }`; returns pass-through `offeredProjects: projects` and `cancelHref` (`returnHref ?? /<locale>/goals`); no preselection, refusal or `hasChanges` change yet.
- `F/components/create-goal-form.tsx`: optional props `initialProjectId`, `returnHref` in the type (unused); calls the hook with the object.

- AC-7: no stub; `LogoMark` and `BrandLink` exist, the new prop is not yet in the type, so tests run (vitest does not typecheck).

## Red run

AC-1..AC-6 red run (version 1, whole unit suite) is history; implementation exists and those tests pass.

AC-7 (version 2): `pnpm exec vitest run src/components/layout` in `apps/web`: exit 1; 2 files failed, 16 passed; 3 tests failed, 130 passed. Each fails on the missing class, not on import or setup.

- `brand-link.spec.tsx` "hides the app name below 360 px ... in en" and "... in uk": `toHaveClass('sr-only','xs:not-sr-only')` fails; `BrandLink` renders `Logo`, whose name text sits in a span without those classes.
- `logo-mark.spec.tsx` "hides the name below 360 px only when isCompactBelowXs is set": same assertion; the prop does not exist.

Manual checks (320 px states; header logo at 320/360 px): `not met`.

## Green on entry

- `brand-link.spec.tsx` "keeps the link target and accessible name with the compact logo (AC-7)": the name and href are unchanged by design; a regression guard for the swap to `LogoMark`.
- `logo-mark.spec.tsx` "keeps the name visible at every width without the prop", "... with isCompactBelowXs false", "keeps the mark decorative when compact": the current `LogoMark` already has no `sr-only` and a decorative mark; they guard the optional default (spec: other users keep the full logo).

## Test file hashes

Re-recorded: the gate, fallback, form and hook specs differ from version 1 (changed during IMPLEMENTATION and review; not by this stage).

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/goals/schemas/create-goal-query-schema.spec.ts` | ae85f46d9a07f10c8296e675b4f23081dd54c69d6222ef84c8774ea59e2d27de |
| `apps/web/src/features/goals/utils/create-goal-origin.spec.ts` | 833e6df4b8a4bfcc5dd50710ff3b2fee1293b9f76e23f6dbdeeb7a28a598e511 |
| `apps/web/src/features/goals/components/create-goal-gate.spec.tsx` | a990ac2f4c2242d225be53619c07a037e82164e054d57800553a3a231b863690 |
| `apps/web/src/features/goals/components/create-goal-no-projects.spec.tsx` | b7ff3024e12c55304c6de1d8e76dfb586acb4dae6ad57ddb27e0c835141bddce |
| `apps/web/src/features/goals/components/create-goal-fallback.spec.tsx` | d11279a21d7a8590f370450ff39d35f090fbb651948a3be4d679d9948886ae32 |
| `apps/web/src/features/goals/components/create-goal-form.spec.tsx` | 067882b5fac27d463fe793659e448c108f9e9502af127d464161f846299cb787 |
| `apps/web/src/features/goals/hooks/use-create-goal-form.spec.tsx` | 399a20f7e28946236cf89516dd3c376fdf35707b0962864c69717c4bc6ab8201 |
| `apps/web/src/app/[locale]/(protected)/goals/create/page.spec.tsx` | 6784d9a23791cafd964684ee78ab8dbd816d82a4aa567008465670ba42506c6c |
| `apps/web/src/components/layout/brand-link.spec.tsx` | 865318e5e8b34c57a1024f35012664c369f89f43d0ce9c2ef78aa50f74a8bb5f |
| `apps/web/src/components/layout/logo-mark.spec.tsx` | da65e4102e6801d3e5a4ba74cfab3a29462f5e672f3ccaf4cfe876333ee76945 |

## Feedback addressed

- HUMAN_ACCEPTANCE (AC-5 failed at 320 px, uk header): AC-7 tests in `brand-link.spec.tsx` and `logo-mark.spec.tsx`; manual rows extended (en and uk, logo at 320/360 px); hashes updated.
