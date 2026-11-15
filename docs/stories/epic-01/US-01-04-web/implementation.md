---
artifact_type: implementation
story: US-01-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-15T22:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-web/tests.md, version: 2 }
---

# US-01-04-web — Implementation

Result: PASS. After the `test_gap` fix in tests.md v2 (async `act` render), all tests pass against the unchanged implementation.

## Changes

Paths under `apps/web/src/`. All stubs from `tests.md` are replaced.

| File                                                    | Change                                                                                   | AC         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------- |
| `features/auth/constants.ts`                            | `/session-expired` added to `PUBLIC_PATHS` and `AUTH_PATHS`                              | AC-6       |
| `features/auth/schemas/session-expired-query-schema.ts` | `.catch` fallbacks for `reason` and `returnTo`                                           | AC-1       |
| `features/auth/utils/recovery-destination.ts`           | raw `\` reject (option A), `internalReturnPath`, redirect-chain check, swap              | AC-3, AC-4 |
| `features/auth/hooks/use-session-recovery.ts`           | `use(query)` + schema parse, `isFormOpen`, `openForm`                                    | AC-1, AC-2 |
| `features/auth/hooks/use-sign-in-form.ts`               | `recovery`: destination via `recoveryDestination`, mount focus on Email                  | AC-2, AC-3 |
| `features/auth/components/sign-in-form.tsx`             | `SignInFormProps`; register line hidden in recovery                                      | AC-2       |
| `features/auth/components/session-recovery.tsx`         | reason paragraph, Log in with Email button, then `SignInForm`                            | AC-1, AC-2 |
| `features/auth/index.ts`, `features/i18n/index.ts`      | export `SessionRecovery`, `swapLocale`                                                   | AC-1, AC-3 |
| `features/i18n/messages/{en,uk}.json`                   | `auth.sessionExpired.*`                                                                  | AC-1, AC-2 |
| `app/[locale]/(auth)/session-expired/page.tsx`          | metadata, static Lock tile + h1, `<Suspense fallback={null}>` + unawaited `searchParams` | AC-1, AC-2 |

## Deviations from the plan

None. The mount-focus effect in `use-sign-in-form.ts` carries one `eslint-disable-next-line
react-hooks/exhaustive-deps` (runs once on mount, as plan row 7 says).

## Green run

- `pnpm --filter @archipelago/web lint`: exit 0. `typecheck`: exit 0.
- `pnpm --filter @archipelago/web test`: exit 0; 80 files, 895 tests passed.
- `pnpm --filter @archipelago/web build`: compiled; `/[locale]/session-expired` is Partial
  Prerender (`◐`) for en and uk, so the Suspense / prerender check passes.

## Notes for review

- Test files untouched by this stage; no implementation code changed in this re-run (v1 code verified as is).
- No files formatted (nothing changed besides this document).
