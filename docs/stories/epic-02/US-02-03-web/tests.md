---
artifact_type: test_report
story: US-02-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T20:55:54Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
---

# US-02-03-web — Tests

Paths under `apps/web/src/`. Every file is new.

## Tests

| AC         | Test file                                                        | Test names (summary)                                                                                            | Level     |
| ---------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------- |
| 1, 3, 4, 6 | `lib/api/get-project.spec.ts`                                    | request shape, id encoding, field mapping, null description, bad bodies, 401/403/404/400, 5xx, timeout, no logs | unit      |
| 3, 4, 6    | `features/projects/utils/require-project.spec.ts`                | ok, session redirect propagates, 403/404/400 → notFound, 500/401/429 → null, branches on code                   | unit      |
| 6          | `features/auth/utils/redirect-if-session-ended.spec.ts`          | three session codes, with and without `x-return-to`, other codes return                                         | unit      |
| 6          | `features/auth/utils/require-account.spec.ts` (existing)         | unchanged, stays green                                                                                          | unit      |
| 1          | `features/projects/utils/priority-badge-class.spec.ts`           | P1, P2, P3                                                                                                      | unit      |
| 1, 2, 5    | `features/projects/components/project-details.spec.tsx`          | Active, Archived, null description, priority row, Goals block, no action/tab/date, en and uk                    | component |
| 4, 6       | `features/projects/components/project-details-gate.spec.tsx`     | params promise, null → error, redirect propagates                                                               | component |
| 4          | `features/projects/components/project-load-error.spec.tsx`       | copy en/uk, retry click, pending busy and disabled                                                              | component |
| 4          | `features/projects/hooks/use-retry-project-load.spec.tsx`        | idle, `router.refresh()` once                                                                                   | hook      |
| 3, 5       | `features/projects/components/project-not-found.spec.tsx`        | copy and back link en/uk                                                                                        | component |
| 4, 5       | `features/projects/components/project-details-fallback.spec.tsx` | status "Loading…" en/uk, aria-busy                                                                              | component |
| 3, 4       | `features/projects/components/state-block.spec.tsx`              | title, text, optional action, decorative icon, tone                                                             | component |
| 2          | `components/ui/banner.spec.tsx`                                  | status role, h2 title, description, icon hidden                                                                 | component |
| 5          | `features/i18n/utils/messages.spec.ts` (existing)                | en/uk parity covers `projects.details` once added; green on entry, no new test                                  | unit      |
| 6          | `pnpm --filter @archipelago/web build`                           | prerender validation of `projects/[id]`: not run (needs the implementation)                                     | build     |

Manual checks (plan matrix), `not met` until made at HUMAN_ACCEPTANCE:

| AC  | Steps                                                                                                                                                | Evidence    | Result  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------- |
| 5   | 360 px on Active, Archived, load error and not found: no horizontal page scroll; tab title "Project · Archipelago" (en), «Проєкт · Archipelago» (uk) | screenshots | not met |
| 1   | Create a Project in the browser: it lands on `/<locale>/projects/<id>` with its details                                                              | screenshot  | not met |
| 3   | Open an unknown UUID, another Workspace's Project ID and `not-a-uuid` in en and uk: same not-found page in the shell, no Project data                | screenshots | not met |

Assumptions the tests fix (the plan leaves them open): `StateBlock` takes `icon` as a `LucideIcon` component and `tone` as a class string (`bg-muted text-destructive`), per mockup `stateBlock`; `ProjectLoadError` reads `useRetryProjectLoad` from `../hooks/use-retry-project-load`; `requireProject` imports `redirectIfSessionEnded` from `@/features/auth`; `ProjectDetails` and `Banner` render without an I18n Provider; `validation_failed` fieldErrors use any string codes for `id`.

## Stubs

Each throws `not implemented`; IMPLEMENTATION fills them.

- `lib/api/get-project.ts` (also exports `Project`)
- `features/auth/utils/redirect-if-session-ended.ts`; one export line added to `features/auth/index.ts`
- `features/projects/utils/require-project.ts`, `utils/priority-badge-class.ts`
- `features/projects/hooks/use-retry-project-load.ts`
- `features/projects/components/`: `state-block.tsx`, `project-details.tsx`, `project-details-fallback.tsx`, `project-load-error.tsx`, `project-not-found.tsx`, `project-details-gate.tsx`
- `components/ui/banner.tsx`

## Red run

`pnpm exec vitest run <12 new spec files>` in `apps/web`: exit 1, 12 files failed, 99 of 99 tests failed, each by the stub's `not implemented` (or the assertion on it: "expected to throw X but got not implemented"). `pnpm exec tsc --noEmit` clean; eslint 0 errors (11 unused-parameter warnings on stubs); Prettier clean. Existing `require-account.spec.ts`, `server-only.spec.ts` and i18n specs: 115 passed.

## Green on entry

None (first entry).

## Test file hashes

| Test file                                                            | SHA-256                                                            |
| -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `src/lib/api/get-project.spec.ts`                                    | `4e5e2d2c4d34d1dad637a94320fc3bf7b494e00d1e748a88dc503acc5aafb838` |
| `src/features/auth/utils/redirect-if-session-ended.spec.ts`          | `b2d088d015a770fe07164c481c8e3a57595c6517d86afa717b3b06b8f87ec39d` |
| `src/features/projects/utils/require-project.spec.ts`                | `5835b7bf2f1c7d4dc2ce6230e80bb174efe2270a27d05bd948ef0ff0f98bab65` |
| `src/features/projects/utils/priority-badge-class.spec.ts`           | `1741f57dc6de67879bbed1df61b28a08b9090bb0d46aec89223a0f8d03449c89` |
| `src/features/projects/hooks/use-retry-project-load.spec.tsx`        | `133d992a5064bbef86325bf2196b9b586ca96a138711d71994a45f31349ba787` |
| `src/components/ui/banner.spec.tsx`                                  | `c072ab692c6474c18e4c13c3b052731fa8a32cdae2e42b558f5bf9721655308e` |
| `src/features/projects/components/state-block.spec.tsx`              | `dc8cfa01d3aa573fa6aa635bb187401567f1c9d376c85892bea88559a49543d9` |
| `src/features/projects/components/project-details-fallback.spec.tsx` | `030bf9178062f2f07572bff1ce0dbedb96e94d186afbd96b5433a8b30f2d948c` |
| `src/features/projects/components/project-not-found.spec.tsx`        | `037ec4c5fd24ee1489dcfd1711de952cdf3ddd6c9b121075c83b14de25afe7d4` |
| `src/features/projects/components/project-load-error.spec.tsx`       | `d4f103fc7a6c13410622c937be7baa9e80b1749849fb6bc27dbda6d3441e7513` |
| `src/features/projects/components/project-details-gate.spec.tsx`     | `d6fbf158d6ead755727566f2e11d836e42fa1ea5d76155a7782f6030043a6584` |
| `src/features/projects/components/project-details.spec.tsx`          | `4d38b45a0128c7e54c931eed4aa61ecee5e5f173350316cfa4552d2c55549add` |
