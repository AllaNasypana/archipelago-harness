---
artifact_type: test_report
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:25:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/plan.md, version: 1 }
---

## Tests

All in `apps/web/src/features/server-entries.spec.ts` (node env; scanner helpers live in the spec, plan D4/D5).

| AC | Test name | Level |
| --- | --- | --- |
| AC-1 | none: build evidence recorded at IMPLEMENTATION / REVIEW (plan matrix: manual) | build |
| AC-2 | `proxy.ts` and each `app/api/**/route.ts` (one row per file) import features only as `@/features/<x>/server` | unit (scan) |
| AC-2 | scans proxy.ts and a non-empty route list; matcher rejects `@/features/auth`, deep path, `@/features/i18n`; accepts both `/server` | unit |
| AC-3 | discovers the auth and i18n entries | unit (scan) |
| AC-3 | per discovered entry: reaches no client file (`describe.each` over entries; no rows until `server.ts` exist) | unit (scan) |
| AC-3 | follows type-only, side-effect, multi-line `export … from`; bare packages and `en.json` are leaves; unresolvable specifier throws | unit |
| AC-4 | fixture reports `utils/widget.ts` ('use client'), `components/panel.tsx`, `hooks/use-panel.ts` with chains | unit |
| AC-4 | double-quoted `"use client"` after a comment, reached through an intermediate file | unit |
| AC-5 | existing specs and int-specs, unedited (spec "Regression") | existing |

Fixture (new, outside Vitest `include`; typechecked and linted): `apps/web/src/test/fixtures/server-entry/features/demo/{server.ts, utils/widget.ts, components/panel.tsx, hooks/use-panel.ts}`.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/server-entries.spec.ts`: exit 1, 11 failed, 13 passed.

- `discovers the auth and i18n entries (AC-3)`: no `features/*/server.ts` exists yet.
- `proxy.ts`, `google/callback`, `session/clear`, `verification-email`, `google/start`, `password-reset/confirm`, `password-reset`, `register`, `sign-in`, `verify-email` (AC-2, 10 rows): still import `@/features/auth` / `@/features/i18n`.

Green on arrival, by design (plan "Expected TEST_FIRST state"): the AC-4 and scanner-behavior tests, the matcher tests and the non-empty-list test pass because the scanner lives in the spec. The per-entry AC-3 test has no rows until `server.ts` exist; the discovery test is its red guard. `pnpm --filter @archipelago/web typecheck` and eslint on the spec and fixtures are clean.

## Green on entry

Not a re-entry. AC-5 is green before and after by design.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/web/src/features/server-entries.spec.ts | dac3cb4567a9042abc93576db36a226ac12273a6f9b49850b5c4a5c66e423c45 |
| apps/web/src/test/fixtures/server-entry/features/demo/server.ts | 75e30b5f02d31ea74dbcf5910c6e3fb3e9343babef39ad6402061bb8d13bb9f8 |
| apps/web/src/test/fixtures/server-entry/features/demo/utils/widget.ts | 33a87623bf82a2f48c620230fdd62234a52009578420f3fe90139c5061e18d81 |
| apps/web/src/test/fixtures/server-entry/features/demo/components/panel.tsx | 58a6e0d29802890f01740377f94efa560ad78f66bb2036e60dcbbe7d175d69e9 |
| apps/web/src/test/fixtures/server-entry/features/demo/hooks/use-panel.ts | 6c594be765ae5ed1692d7e9034c4eb437911ac83032f7b99741f0125ba2dcfe9 |
