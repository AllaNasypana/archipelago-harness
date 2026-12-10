---
artifact_type: test_report
story: US-04-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T12:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-06-web — Tests

AC are the spec's (spec / story: 1→1; 2→2; 3→2; 4→3; 5, 6, 7→4). Paths under `apps/web/src/`.

## Tests

| AC (spec)  | Test file                                                       | Test name (summary)                                                                                                                                                  | Level     |
| ---------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 7          | `features/i18n/utils/format-date.spec.ts`                       | `formatCalendarRange`: 5 vectors in `en` and `uk`; unchanged under 3 process time zones                                                                              | unit, upd |
| 1, 2, 3    | `features/contributions/utils/contribution-range.spec.ts`       | week, Project/Goal only, `to` alone, `from` alone, both, equal, reversed → null                                                                                      | unit      |
| 3          | `features/contributions/utils/date-range-order-response.spec.ts` | 400 `validation_failed`, `date_range_order` under `from` and `to`                                                                                                    | unit      |
| 1, 3, 4, 5 | `features/contributions/utils/contribution-total-query.spec.ts`  | key under `['contributions']`, not `'list'`, holds filters; `enabled` per range order; total and failed as data; `session_ended` throws (D1)                         | unit      |
| 1, 2, 5    | `features/contributions/requests/get-contribution-total.spec.ts` | query string of present filters only; 200 → total; 6 bad 200 bodies, unreadable 200 → failed; 401 + handler → `session_ended`; 400/500/network → failed, no retry     | unit      |
| 1, 2, 5    | `lib/api/get-contribution-total.spec.ts`                        | path, 4 keys only, Bearer, no-store, signal; token failure; echoed range dropped; bad 200 → unexpected; 400 fields; 401 codes; 500/403/reject/timeout; no logging    | unit      |
| 1, 2, 3, 5 | `app/api/contributions/total/route.spec.ts`                     | forwards 4 parsed filters; drops malformed/repeated; never `limit`/`cursor`/`excludeId`; reversed → 400, no NestJS; no-store; 401 mapping; 500; no cookie, no log      | route     |
| 1, 2, 3    | `features/contributions/components/contribution-range-total.spec.tsx` | week + total above rows, `en`/`uk`; Project/Goal keep week; `to`/`from`/both/equal; count 0 → range alone; exact request params; reversed URL → no line, no fetch | component |
| 4          | same file                                                       | invalidating `CONTRIBUTIONS_QUERY_KEY` refetches and shows the new total (also → count 0)                                                                            | component |
| 5          | same file                                                       | 500, network, unreadable 200, bad 200 → range + "Total unavailable"/"Загальний час недоступний", no control, no retry; refetch after error; failed refetch; 401 `session_*` → redirect; `session_ended` refetch keeps old total (F1) | component |
| 6          | same file                                                       | first read → range alone; refetch → dimmed (`text-muted-foreground`) + `aria-busy`; filter change keeps previous total busy; idle → no `aria-busy`; no live region, no role, no focusable | component |
| 1          | `features/contributions/components/contribution-range-total-gate.spec.tsx` | `requireTodayWeek(locale)` → `ContributionRangeTotal` with `week`; `null` → nothing; redirect propagates                                          | component |
| 1          | `app/[locale]/(protected)/contributions/(list)/layout.spec.tsx` | gate in `<Suspense fallback={null}>`, after the page child, before the list boundary, `en` and `uk`                                                                  | layout, upd |
| 7          | `messages.spec.ts`, `intl-scan.spec.ts`, list `route.spec.ts`   | run only (no edit): key parity, no `Intl` outside i18n, list reversed 400 unchanged. Still green; the new keys are not asserted here                                 | existing  |
| 1–6        | manual (below)                                                  | 320 px, filter change, api stopped                                                                                                                                   | manual    |

Manual check, `not met` (no hash). Steps: open `/en/contributions` and `/uk/contributions` at 320 px, Default and `?goalId=<id>&to=<date>`; (a) the line wraps, no horizontal scroll; (b) change a filter, the previous total stays dimmed until the new one arrives; (c) stop the api, reload: range plus "Total unavailable", rows area per its own states. Evidence: one screenshot per case.

## Stubs

Each throws `not implemented` unless noted; IMPLEMENTATION fills or replaces them (their unused-parameter lint warnings go with that).

- `features/i18n/utils/format-date.ts` — `formatCalendarRange` added; `features/i18n/index.ts` exports it.
- `features/contributions/utils/contribution-range.ts`, `utils/contribution-total-query.ts`, `utils/date-range-order-response.ts`, `requests/get-contribution-total.ts`, `components/contribution-range-total.tsx`, `components/contribution-range-total-gate.tsx`; the gate is exported from `features/contributions/index.ts`, `dateRangeOrderResponse` from `server.ts`.
- `lib/api/get-contribution-total.ts` (with the `ContributionTotal` and `ContributionTotalQuery` types), `app/api/contributions/total/route.ts` (`GET`).
- Real values, not stubs: `CONTRIBUTION_TOTAL_QUERY_KEY` in `features/contributions/constants.ts`; `ContributionTotal` and `ContributionTotalOutcome` in `features/contributions/types.ts`.
- Not created: `hooks/use-contribution-range-total.ts` (reached through the component), `contribution-total-query` error class (D1).

## Red run

`pnpm exec vitest run` over `features/contributions`, `features/i18n`, `lib/api/get-contribution-total.spec.ts`, `app/api/contributions/total`, `app/[locale]/(protected)/contributions` → exit 1; 129 failed, 901 passed (every pass is an existing test). All 129 new or updated cases fail at a stub call (`Error: not implemented`, or "promise rejected … instead of resolving") except:

- `layout.spec.tsx` (2): `expected undefined to be defined` — no Suspense around the gate yet.
- `contribution-range-total-gate.spec.tsx` redirect case: stub throws `not implemented`, not `NEXT_REDIRECT`.

Per file (failed): `format-date.spec.ts` 6; `contribution-range.spec.ts` 7; `date-range-order-response.spec.ts` 1; `contribution-total-query.spec.ts` 7; `get-contribution-total.spec.ts` (requests) 18; `lib/api/get-contribution-total.spec.ts` 27; `total/route.spec.ts` 22; `contribution-range-total.spec.tsx` 36; gate 3; layout 2.

Other runs: `pnpm typecheck` passes; `pnpm exec prettier --check` on `src/features`, `src/lib/api`, `src/app` clean; `pnpm lint` 0 errors, the only warnings in my files are the stubs' unused parameters. `test:int` not run (no test of it changes; the plan lists it for IMPLEMENTATION).

## Green on entry

None (not a re-entry).

## Test file hashes

| Test file                                                                        | SHA-256                                                          |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `features/i18n/utils/format-date.spec.ts`                                        | 3bf173e4d8ae03b2e8aac4c7e402ba4058e6ad5dc5c2fafe1cd147db42c4ee26 |
| `features/contributions/utils/contribution-range.spec.ts`                        | 4ff37fea67e7f4d1c1cd6f1bd3720d5638aa0905d5b08352e6f94193ab950993 |
| `features/contributions/utils/date-range-order-response.spec.ts`                 | 03d5fb22e00e8e7dac955adb03b3a0951e3179c2c552ff4bf3d1ae4acf3fc668 |
| `features/contributions/utils/contribution-total-query.spec.ts`                  | 2803b0407cf68a753fe2693266c8a7cdb8b6e328d8aaddd3bb91d4bfdf9446b3 |
| `features/contributions/requests/get-contribution-total.spec.ts`                 | a56de3567c00937b47110a4bac80ba26326feff52e5d97ffd74a633d68fd791f |
| `lib/api/get-contribution-total.spec.ts`                                         | 4b32aa8666087dad00f1b2b0f8f98a0198647e0e946f0ab47c41ef3a688dd174 |
| `app/api/contributions/total/route.spec.ts`                                      | bffa8723f20eccf7e147d1881d9312668c006f4878e50be979606ba94d22c049 |
| `features/contributions/components/contribution-range-total.spec.tsx`            | 575d41da49cf34d04d5d043a68b8f301fc7b012c9656828ccb0f2b03884f39e3 |
| `features/contributions/components/contribution-range-total-gate.spec.tsx`       | 018ad91030e0b8f0a9306a7452d79136dfb4af1a546d0fbb632a45c66cf42489 |
| `app/[locale]/(protected)/contributions/(list)/layout.spec.tsx`                  | 14b657f716a98baed185376afabb725356f37aea78679578291232fefa381f4f |
