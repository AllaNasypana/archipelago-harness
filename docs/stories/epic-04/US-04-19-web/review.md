---
artifact_type: review
story: US-04-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T13:32:28Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-19-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, the diff follows spec, plan and patterns;
manual checks M1–M3 are left to the human.

## Checks

Base `67143bd`; diff: 16 changed + 24 new files, all under `apps/web/src`.

| Command                                          | Exit | Result                                             |
| ------------------------------------------------ | ---- | -------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                 |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                          |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                          |
| `pnpm format:check`                              | 0    | clean                                              |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12; api 2762, web 8698 tests (496 files) passed |
| web lint warnings                                | —    | 3, none in the diff (pre-existing files)           |
| `pnpm --filter @archipelago/web test:int`        | 0    | 17 files, 303 passed                               |
| `node scripts/pattern-check.mjs 67143bd`         | 0    | 0 lines                                            |
| Test hashes vs `tests.md`                        | —    | 19/19 match; no other test changed; no repairs     |
| Next.js docs cited                               | —    | 5/5 exist (`01-app/…`), none deprecated            |

## AC coverage

`F/` = `apps/web/src/features/contributions/`.

| AC    | Test                                                                                                                                                                                                 | Passing  |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AC-1  | `F/utils/saved-outside-reason.spec.ts`; `F/hooks/use-contribution-saved-line.spec.tsx`; `F/components/contribution-saved-line.spec.tsx`; `contribution-saved-gate.spec.tsx`; `saved-strings.spec.ts` | yes      |
| AC-2  | `saved-outside-reason.spec.ts` (inside → null); hook and line specs (inside save removes)                                                                                                            | yes      |
| AC-3  | `F/utils/saved-week-href.spec.ts`; hook spec (href, no week → no link, `markFilterFocus` plain click only); line spec                                                                                | yes      |
| AC-4  | `contribution-saved-region.spec.tsx`; `(list)/layout.spec.tsx`; Close focus in hook and line specs; `use-contribution-form-saved.spec.tsx`; `theme.spec.ts`                                          | yes      |
| AC-5  | hook spec lifetime cases; `use-saved-contribution-state.spec.tsx`; `saved-contribution-activity.spec.tsx`                                                                                            | yes      |
| AC-6  | `lib/api/get-week-of.spec.ts`; `lib/api/create-contribution.spec.ts`; `app/api/contributions/route.spec.ts`, `route.int-spec.ts`                                                                     | yes      |
| M1–M3 | manual                                                                                                                                                                                               | not made |

## Findings

| #   | Severity     | Part        | File:line                                       | Finding                                                                                                                                                                                                              | Fix                                                               |
| --- | ------------ | ----------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| F1  | non-blocking | Correctness | `tests.md` → Manual checks                      | M1–M3 have no evidence; automated tests cover the same ACs.                                                                                                                                                          | Human makes them (For the human).                                 |
| F2  | non-blocking | Readability | `F/components/contribution-saved-region.tsx:11` | `empty:-mt-6` holds only with no element child; while the gate streams, the pending Suspense `<template>` placeholder sits in the region, so the 24 px gap may show until it resolves.                               | Judge in M1: accept, or a follow-up moving the gap into the line. |
| F3  | non-blocking | Patterns    | `F/components/add-contribution.tsx:15`          | Pattern 05 names Providers for cross-cutting state only; this feature-local Provider (Compound Components owner like `FormDialogContext`, UI status, no server data) is the approved spec's choice but undocumented. | P1.                                                               |
| F4  | non-blocking | Correctness | `app/api/contributions/route.ts:52`             | The week read runs after the committed Create, so the dialog's success waits on a second NestJS call (up to 5 s on a hang). Accepted by spec AC-6 (C1).                                                              | None; watch in M2.                                                |

Security: the answer carries only `id`, `date`, `goalId`, `projectId`, `weekStart`, `weekEnd`;
`getWeekOf` is `server-only`, uses `getLiveAccessToken`, never logs; a failed week read never
reaches `sessionFailureResponse` (unit + int); `withSameOrigin` kept. Boundaries: the web only
compares dates against api-given bounds (ADR-014 → Web); week from `GET /weeks/of` per
US-04-02-api AC-2/3/5.

## Promote

- **P1** — `apps/web/docs/patterns/05-context.md`, after the bullet "A Provider is allowed only
  for cross-cutting client state…", insert:
  `- A feature-local Provider is allowed for the Compound Components owner of parts rendered in different slots (a dialog slot and a page status): transient UI state of the user's own action, never server data; its hook throws without it (FormDialogContext; SavedContributionContext, US-04-19-web).`
  No index change.
- **Module map** — `docs/architecture/module-map.md`, web feature row `contributions` (status
  `delivered`, EPIC-04 unchanged): in the Add Contribution part, after
  `invalidates ['contributions']` insert
  `; answers the saved id/date/goalId/projectId plus the api's weekStart/weekEnd from lib/api/get-week-of.ts, without the week when that read fails`;
  and before `; range and total line` insert
  `; saved-outside status line (ContributionSavedRegion, an always-mounted role="status" under the filters; AddContribution provides SavedContributionContext and the form reports the saved entry stamped with the page URL; "outside the dates/filters shown", "Show that week" focusing From, Close; cleared on any URL change or hide; CON-AC-11, D-04-09)`.

## For the human

**Before accepting** (M1–M3, no evidence yet):

1. **M1** At 320 px on `/en/contributions`, add a Contribution dated in an earlier week: the line
   wraps under the filters, no horizontal scroll; on a hard reload, check for a gap above the
   range line while the page streams (F2). Screenshot.
2. **M2** Keyboard: after the save the focus is on Add Contribution; Tab reaches "Show that
   week", then Close; Enter on the link opens that week with the focus on From; save again,
   Enter on Close focuses Add Contribution.
3. **M3** VoiceOver or NVDA announces the line when it appears after the save.

Look at: `F/hooks/use-contribution-saved-line.ts` (stale-stamp effect),
`F/hooks/use-saved-contribution-state.ts` (`useLayoutEffect` cleanup on hide), `route.ts` POST (F4).

Follow-ups: US-04-13-web may reuse `getWeekOf`; promote the URL-stamped status rule only if a
second user adopts it.
