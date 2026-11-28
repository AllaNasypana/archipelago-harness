---
artifact_type: test_report
story: US-00-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T16:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-09-web/plan.md, version: 1 }
---

# US-00-09-web — Tests

Earlier-round specs already exist in the tree (plan "Working tree"); this round added only the cases
missing against spec v4 (marked **new**). Paths under `apps/web/src/`.

## Tests

| AC | Test file | Test name | Level |
|---|---|---|---|
| 1, 4 | `components/layout/not-found-page.spec.tsx` | existing: h1, `404`, sentence, link en/uk | component |
| 1 | `lib/utils/active-path.spec.ts` | existing: unknown URL none active, `/goals` Goals | unit |
| 1 | `app/[locale]/(protected)/[...rest]/page.spec.tsx` | **new** "opts out of dev instant validation" (`instant === false`); existing throw, not-found.tsx, metadata | unit |
| 1 | `app/[locale]/session-gating.spec.ts` | **new** allow-list of two files; "keeps instant = false on %s" for both | unit (fs) |
| 1 | `styles/theme.spec.ts` | **new** `.page-column` defined; both layouts use it, no copied `max-w-6xl` | unit (fs) |
| 2 | `proxy.spec.ts` | **new** vectors `/en/unknown-page`, `/uk/unknown-page` no cookie → 307 login | unit |
| 3 | `app/global-not-found.spec.tsx`, `components/layout/auth-frame.spec.tsx`, `logo-mark.spec.tsx` | existing | component |
| 4 | `features/i18n/messages/messages.spec.ts` | existing parity | unit |
| 5 | `components/ui/page-state-block.spec.tsx` | **new** `state-block` root class (+`card`/bare), sentence `page-subtitle max-w-sm`; existing tabindex, bare, wrapper classes | component |
| 5, 6 | `styles/theme.spec.ts` | **new** `.state-block` flex-col centered, no padding; `.status-icon > svg` size-7 | unit (fs) |
| 6 | `styles/theme.spec.ts` | **new** both blocks use `state-block`, no `size-7` on the icon | unit (fs) |
| 6 | `components/ui/state-block.spec.tsx` + projects specs | existing, moved unchanged | component |

Manual checks (not met; steps and evidence per spec "Manual checks", no hash):

| # | AC | Steps | Evidence | Status |
|---|---|---|---|---|
| M1 | 1, 4, 5, 6 | Signed in: `/en/unknown-page`, `/uk/unknown-page` at 360 px and desktop: shell stays, no item active, no horizontal scroll, Tab reaches Go to Dashboard, tab title per AC-4; `/en/goals` highlights Goals; look at a Projects empty/error block | screenshots, tab title | not met |
| M2 | 3, 5 | Open `/en.x/y` at 360 px: no shell, no toggle, link to `/en`, tab title | screenshot, tab title | not met |
| M3 | 2 | Signed out: `/en/unknown-page`, `/en/foo.bar` end on Login, no user data | screenshot | not met |
| M4 | 1 | `next dev`, signed in, `/en/unknown-page`: no dev overlay error or issue badge | screenshot | not met |

## Stubs

None. `page.tsx` has no `instant` export yet, so its test fails on a value, not on import.

## Red run

`pnpm exec vitest run` over the touched dirs (apps/web): exit 1, 11 failed, 1065 passed.

- `[...rest]/page.spec` "opts out of dev instant validation": `instant` undefined.
- `session-gating.spec` "keeps instant = false on (protected)/[...rest]/page.tsx": no `instant` export.
- `page-state-block.spec` (2 tests): root lacks `state-block`; sentence lacks `page-subtitle`.
- `theme.spec` (8 tests): `.state-block`, `.status-icon > svg`, `.page-column` absent in `components.css`; layouts still hold the copied string; both blocks still use `flex flex-col` and `size-7`.

## Green on entry

Earlier-round specs (not-found-page, auth-frame, logo-mark, global-not-found, active-path, moved
state-block, page `generateMetadata`/`notFound`, `theme.spec` logo path) pass: the code exists in
the tree. The two `proxy.spec.ts` vectors pass: no proxy change is planned (plan row 2).

## Test file hashes

| Test file | SHA-256 |
|---|---|
| `apps/web/src/app/[locale]/(protected)/[...rest]/page.spec.tsx` | d4309a04b435ccc555669cbf814ef886104ad80cc2b5a906d3e6854863e7b243 |
| `apps/web/src/app/[locale]/session-gating.spec.ts` | 4864c55889bbcfd2fd1b24b6fa976444e328c3799e8db99ed56186f0e11664b5 |
| `apps/web/src/components/ui/page-state-block.spec.tsx` | 97bc0ba13297fdd17dbb37ef86a626d674c826673de32be8c5d94f1f3d25200a |
| `apps/web/src/components/ui/state-block.spec.tsx` | dc8cfa01d3aa573fa6aa635bb187401567f1c9d376c85892bea88559a49543d9 |
| `apps/web/src/components/layout/not-found-page.spec.tsx` | 0f393f130d2ec5184773d49f309cf8043ab1553ddc355ed6f3b0eea0a4eeaf33 |
| `apps/web/src/components/layout/auth-frame.spec.tsx` | dc094401d8f89665f40e856128802c6feb5c56969f6e693c4391c2debe0aa06d |
| `apps/web/src/components/layout/logo-mark.spec.tsx` | 502721db3dd681376a208191c56fcaa493a3494cad7366410c87cf70006f4764 |
| `apps/web/src/app/global-not-found.spec.tsx` | 07fe27005ba115f24df15552325ca0e8dcc19dad6dbc77009895e7f2b39b8c9b |
| `apps/web/src/proxy.spec.ts` | 34f84587309dbe1175e1db4e9e586af4d020147f2a562bfc7e6705533ffb488d |
| `apps/web/src/styles/theme.spec.ts` | 7537e912c29fa33ff84dbd39cc06af2655e2c475e742a912c6e6836efd72fb2b |
| `apps/web/src/lib/utils/active-path.spec.ts` | 954062f1109b920b714ef3c700481a7a7b445bb6ce972ae0196e3e775d8eba36 |
