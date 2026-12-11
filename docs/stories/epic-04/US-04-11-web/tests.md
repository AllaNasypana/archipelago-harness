---
artifact_type: test_report
story: US-04-11-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-10T16:05:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/spec.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-11-web/plan.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-11-web — Tests

Paths are under `apps/web/src/`. `update` marks an existing file whose cases changed.

## Tests

| AC | Test file | Cases (short) | Level |
|---|---|---|---|
| AC-7 | lib/api/list-contributions.spec.ts | limit=5 with goalId and to, no cursor | update (unit) |
| AC-7 | features/contributions/utils/to-latest-contributions.spec.ts | four fields kept, rest dropped; order; empty | unit |
| AC-2 | features/contributions/utils/goal-contributions-href.spec.ts | `/<locale>/contributions?goalId=&to=` en/uk; no from | unit |
| AC-1, 4, 6 | features/contributions/requests/get-latest-contributions.spec.ts | URL and query; items; empty; bad body x3; 401 ended / not ended; 500; network | unit |
| AC-1, 4, 6 | features/contributions/utils/latest-contributions-query.spec.ts | key under `['contributions']`; items; failed is data; session_ended throws | unit |
| AC-1..6 | features/contributions/hooks/use-goal-contributions.spec.tsx | populated (count, plural en/uk, href, one read each); empty; error precedence; Try again; ended session stays loading | hook |
| AC-1..5 | features/contributions/components/goal-contributions-view.spec.tsx | one hook call; heading, line, table, link en/uk; empty; inline error, retry, busy; loading | component |
| AC-1 | features/contributions/components/goal-contribution-table.spec.tsx | headers en/uk; rows; Date `th` without `whitespace-nowrap`, date span `block whitespace-nowrap`; Note clamp, under Date below sm, no nowrap ancestor; empty Note dash; Note untranslated | component |
| AC-5 | features/contributions/components/goal-contributions-skeleton.spec.tsx | heading + polite status en/uk; summary line, three rows, no link; `card section-card` | component |
| AC-2, 4, 6 | features/contributions/components/goal-contributions-gate.spec.tsx | today and Goal id reach the view; null today; redirect propagates | component |
| AC-5 | features/contributions/components/goal-contributions.spec.tsx | Suspense, skeleton fallback, gate with same params | component |
| AC-4 | features/contributions/components/contribution-list-error.spec.tsx | `inline`: title as text, not heading, Try again en/uk | update (component) |
| AC-1, 3 | features/goals/components/goal-details.spec.tsx | no built-in Contributions block; slot after Progress | update (component) |
| AC-1, 4, 5 | features/goals/components/goal-details-gate.spec.tsx | slot reaches GoalDetails; `preloadToday` before `requireGoal`; load error has no slot | update (component) |
| AC-5 | features/goals/components/goal-details-fallback.spec.tsx | three cards, each `card section-card` | update (component) |
| AC-5 | features/goals/utils/require-today.spec.ts | `preloadToday` starts the read; `requireToday` reuses it; no throw | update (unit) |
| AC-1 | app/[locale]/(protected)/goals/[id]/page.spec.tsx | gate gets a `GoalContributions` slot, same params | update (route page) |
| AC-7 | app/api/contributions/latest/route.spec.ts | NestJS once, token, limit=5; only goalId and to; malformed dropped; 200 four fields, no-store; empty; 401; 500 x3 | route handler |
| AC-1, 2 | features/i18n/messages/goal-section-strings.spec.ts | totalTime, viewAll, count plurals en/uk; key parity | unit |
| AC-1, 2, 5 | manual | M1 below | manual, not met |

Unchanged and still to pass: `features/server-entries.spec.ts` (AC-7), the list route spec (limit 25), `lib/api/list-contributions.spec.ts` default cases.

### Manual check M1 (not met)

Goal Details of a Goal with five entries, one with a 300-character Note, in `en` and `uk`.

1. At 320 px: two columns, the Note under the Date, no horizontal scroll (NFR-006).
2. Keyboard only: Tab reaches "View all in Contributions" (and Try again in the Error state), visible focus ring (NFR-005, R11).
3. Click the link: the list opens with `goalId` and `to` in the URL and shows every entry of the Goal.

Evidence: a screenshot per locale at 320 px, the Tab order, the opened URL.

## Stubs

Created only so the tests compile; IMPLEMENTATION fills them (each throws `not implemented` unless noted).

- `features/contributions/utils/`: `to-latest-contributions.ts`, `goal-contributions-href.ts`, `latest-contributions-query.ts`
- `features/contributions/requests/get-latest-contributions.ts`, `hooks/use-goal-contributions.ts`
- `features/contributions/components/`: `goal-contribution-table.tsx`, `goal-contributions-skeleton.tsx`, `goal-contributions-view.tsx`, `goal-contributions-gate.tsx`, `goal-contributions.tsx` (`goal-contributions-frame.tsx` not stubbed: no spec imports it)
- `app/api/contributions/latest/route.ts` (`GET`); `features/goals/utils/require-today.ts`: `preloadToday()`; `features/contributions/index.ts`: `GoalContributions` export
- Written, not throwing: `constants.ts` `CONTRIBUTION_LATEST_QUERY_KEY`; `types.ts` `LatestContribution`, `LatestContributionsOutcome`, `GoalContributionsState`.
  - **`GoalContributionsState` is the contract**: `view: 'loading' | 'error' | 'empty' | 'populated'`; `error` carries `retry: { onRetry; isPending }`; `populated` carries `totalText, countText, entries, href`. The hook and view specs use `view` (as `useContributionList`).

## Red run

Re-entry after spec v4 / plan v2 (F1 date span, F2 `.section-card`); first-pass production code exists. Command (apps/web): `pnpm exec vitest run src/features/contributions src/features/goals/components/goal-details-fallback.spec.tsx`. Exit 1: 882 tests, 877 pass, 5 fail, all new or changed cases:

| Failing test | Why |
|---|---|
| table: Date row header (en, uk) | `th` still has `whitespace-nowrap`; no `block whitespace-nowrap` date span |
| table: no `whitespace-nowrap` ancestor of Note | the `th` ancestor carries it |
| skeleton: region is `card section-card` | class `section-card` missing |
| fallback: three cards each `section-card` | 0 of 3 `.card.section-card` |

`eslint` on the three changed files: no output.

Spec/plan note: spec Design → Cells gives the Note line `wrap-anywhere`; plan #13 drops it (`.data-table-meta` already has it, spec F4). The test asserts `data-table-meta line-clamp-2 sm:hidden` only.

## Green on entry

All other tests pass on entry because the first pass's implementation exists; the guard "no slot on a load error" stays. `goal-contributions-view.spec.tsx` changed in the first pass (the `next/navigation` mock repair, accepted in review); re-recorded below.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| app/api/contributions/latest/route.spec.ts | ec58a81c822da7afdd964cc69b8029431f08f570fc81302d7412bdcd7f76b9ab |
| features/contributions/components/goal-contribution-table.spec.tsx | 8b0bbebdb2d75701ce283935c03e8204241342842c40a737d69da4484a2eaa11 |
| features/contributions/components/goal-contributions-gate.spec.tsx | 5af6bfd7f51cdf0c14e65a228a79b2919a875d55b547e1c817829c3834d51eef |
| features/contributions/components/goal-contributions-skeleton.spec.tsx | 269c9af31727dc20c32db067d02ec5975bb7b7e600441120616b421a88fd84a1 |
| features/contributions/components/goal-contributions-view.spec.tsx | e0c5bf3a1e6bbad0d248c650869d725df9919a34fc0bfcb5eddb08387a582298 |
| features/contributions/components/goal-contributions.spec.tsx | dc3b0f557e81a3d39885cf8530b1025a866e4779687905794964b2bab9172b69 |
| features/contributions/hooks/use-goal-contributions.spec.tsx | 8f57f28dd029acd3c6315325c483619173e2fc075a1d170dcffe49d277d7712e |
| features/contributions/requests/get-latest-contributions.spec.ts | b1873498b6bbd77f1f7e61f6f00c9a0734593a4d30be5c3194cce9da1cf3ed0e |
| features/contributions/utils/goal-contributions-href.spec.ts | 27cefd092a59d4bd626ac11de8d54677e92c45a83c4d5bc4de53fd05df6e0033 |
| features/contributions/utils/latest-contributions-query.spec.ts | 438a8ff1d731581e6cc74e2cb838fefd7f8e25b2c8bc8baf4c5e785a4a5b2804 |
| features/contributions/utils/to-latest-contributions.spec.ts | 57cf5ddbd8646efe6cd047e039f7f279c0cbc56d1c51084701cdd0601e22189d |
| features/i18n/messages/goal-section-strings.spec.ts | 5bb3b61f0e43cee7d5fe9d190de863b25c658dcd2fd2c23bac5748a737cba0ac |
| app/[locale]/(protected)/goals/[id]/page.spec.tsx | 717b4a0c1334800d467f4ab8c0d039bee3b735963fd836618642b8febaab649e |
| features/contributions/components/contribution-list-error.spec.tsx | 5dff2932cb7b7609c471db7ee890ce476860411e17a6936190d74167b106fab1 |
| features/goals/components/goal-details-fallback.spec.tsx | 83ef93d15b77a54e28a9b258e73098bafe78f7eb59c50bf9d527be2e903e66c5 |
| features/goals/components/goal-details-gate.spec.tsx | 9c8626005e21fd39dee5571df69c41ad5a6ba5a85abc029a81a4544b408cc5e0 |
| features/goals/components/goal-details.spec.tsx | 1c0a36c8e4f668ba2c7d6d0eebe6a1bd1f9ed0b5d0d24b59f5f04df786633c24 |
| features/goals/utils/require-today.spec.ts | 2d56b382167a6837d0c09ab3ee6807f606c23b97fb1cfd377a1859c47dbc02df |
| lib/api/list-contributions.spec.ts | dbf6fadb187cda4d14aa2ac5ea307e560d23277a9384067498bdaaf687a84335 |
