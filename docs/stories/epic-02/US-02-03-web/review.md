---
artifact_type: review
story: US-02-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T21:07:56Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-03-web — Review

## Verdict

PASS. Every check passes, every AC has a passing test, and the blocking findings F1–F3 of version 1 are resolved. Three manual checks and the spec-deviation decisions (F5, F7) are left for HUMAN_ACCEPTANCE.

## Previous findings

| #   | Status     | Evidence                                                                                                                                                                                   |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | resolved   | `components/detail-row.tsx` holds `DetailRow` and `DetailRowProps`. `project-details.tsx` now declares only `ProjectDetails` (pattern 08).                                                 |
| F2  | resolved   | The column set appears only in `projects/[id]/layout.tsx:3` (grep `max-w-6xl` in `src`: one hit). Per `03-file-conventions/layout.md`, the layout wraps both `page.js` and `not-found.js`. |
| F3  | resolved   | The muted text set and the `size-7` icon appear only in `state-block.tsx`. The Goals block is `<StateBlock inline>`, with no surface and a `p` title, as the spec "Design" section asks.   |
| F4  | resolved   | `isProjectBody` checks `priority` and `status` against `lib/api`-local unions (`get-project.ts:15-26`). It does not import the feature (pattern 08).                                       |
| F5  | still open | `.skeleton` is unchanged. The human decides it at HUMAN_ACCEPTANCE (see F5 below).                                                                                                         |

## Checks

| Command                                          | Exit | Result                                                                                                                                                                        |
| ------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                                                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                     |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                     |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                                                                                                  |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks. api: 78 files, 1418 tests. web: 198 files, 2936 tests. web lint: 1 existing warning (`priority-field.tsx`). Build: `◐ /[locale]/projects/[id]`, `/en/…`, `/uk/…` |
| `pnpm --filter @archipelago/web test:int`        | 0    | 11 files, 252 tests                                                                                                                                                           |

Test repairs: 11 of 12 spec hashes match `tests.md`. `project-details.spec.tsx` differs only by the listed round-1 repair (`normalizeWhitespace: false`, lines 75-76). The expected value is unchanged and the match is stricter, so the repair is technical. None of the new spec files has a `skip`, `only`, `todo` or `fails`.

## AC coverage

| AC   | Test                                                                                                                                   | Passing              |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| AC-1 | `project-details.spec.tsx`, `priority-badge-class.spec.ts`, `get-project.spec.ts`; manual 2 (Create landing)                           | yes; manual not made |
| AC-2 | `project-details.spec.tsx` (Archived), `banner.spec.tsx`                                                                               | yes                  |
| AC-3 | `require-project.spec.ts`, `get-project.spec.ts`, `project-not-found.spec.tsx`, `state-block.spec.tsx`; manual 3                       | yes; manual not made |
| AC-4 | `project-details-fallback.spec.tsx`, `project-load-error.spec.tsx`, `use-retry-project-load.spec.tsx`, `project-details-gate.spec.tsx` | yes                  |
| AC-5 | `messages.spec.ts` parity, en/uk cases in the component specs; manual 1 (360 px, tab title)                                            | yes; manual not made |
| AC-6 | `redirect-if-session-ended.spec.ts`, `require-account.spec.ts`, `require-project.spec.ts`, gate spec; build prerender `◐`              | yes                  |

## Findings

| #   | Severity     | Part        | File:line                                           | Finding                                                                                                                                                                                                                                   | Fix                                                                                |
| --- | ------------ | ----------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| F5  | non-blocking | Scope       | `styles/components.css:55-58`                       | `.skeleton` contradicts the APPROVED spec ("New tokens or classes: none"); plan Decisions F8 overrode it. Sound under pattern 09 (one set used seven times).                                                                              | Human decides. If rejected: a module constant in `project-details-fallback.tsx`.   |
| F6  | non-blocking | Correctness | `lib/api/get-project.ts:15-26`                      | No test covers the tighter enum guard (`priority: 'P4'`, `status: 'deleted'` → `unexpected`).                                                                                                                                             | A later story touching `get-project.spec.ts` adds two bad-body vectors.            |
| F7  | non-blocking | Correctness | `projects/[id]/layout.tsx`, `state-block.tsx:12-27` | Two APPROVED-spec deviations made for v1 F2/F3: (a) the column is in an unplanned segment layout, not `page.tsx`/`ProjectNotFound`; (b) `StateBlock` got an `inline` prop and a third use. Same DOM; no spec asserts the `inline` branch. | Human accepts both. A later story adds an `inline` case to `state-block.spec.tsx`. |

Boundaries and security: no finding. The read is server-only (`import 'server-only'` in `get-project.ts` and `require-project.ts`). The token comes from `getLiveAccessToken()` and is never in props. No Project data goes into a Provider or the query cache. Nothing is logged. 403, 404 and 400 render the same not-found page (NFR-002, C1). The session redirect is the same code, only extracted. The cross-feature import goes through `@/features/auth` `index.ts`. Framework: `LayoutProps` and the segment `layout.tsx` / `not-found.tsx` follow `03-file-conventions/layout.md` and `not-found.md`. No deprecated API is used.

## Promote

- P1 — `apps/web/docs/patterns/06-suspense.md`, under the `(protected)` bullet: "A page under a dynamic segment without `generateStaticParams` (e.g. `projects/[id]`) is not `async` and reads no `params`. It passes the unawaited promise to its gate inside `<Suspense>`, which resolves locale and ID there; the fallback reads the locale from `useI18n()`. `generateMetadata` may await `params`. (US-02-03-web)"
- P2 — the same topic, replacing "a `session_*` failure takes `requireAccount`'s redirect" with: "a `session_*` failure calls `redirectIfSessionEnded(locale, code)` (`@/features/auth`), the redirect `requireAccount` uses".
- P3 — `06-suspense.md`, last bullet: "A missing or foreign resource read in a gate calls `notFound()` from its `require<Resource>` helper (403, 404 and 400 alike). The segment's `not-found.tsx` renders a localized client component inside the shell, and the status stays `200` + `noindex` after streaming. A page column shared by the page and its `not-found.tsx` lives in the segment `layout.tsx`. (US-02-03-web)"
- P4 — `apps/web/docs/patterns/09-styles.md`, new bullet: "A lasting info notice on a page uses `Banner` (`components/ui/banner.tsx`, `role="status"`). A loading placeholder uses `.skeleton` (`components.css`) and the caller sets its size. (US-02-03-web)" Apply the `.skeleton` half only if F5 is approved.

## For the human

**Before accepting.** Make these manual checks from `tests.md`. None has evidence yet:

1. At 360 px, open Active, Archived, load error (API stopped) and not found. There is no horizontal page scroll. The tab title is "Project · Archipelago" in `en` and «Проєкт · Archipelago» in `uk`.
2. Create a Project in the browser. It lands on `/<locale>/projects/<id>` with its details (D-02-13, FR-012).
3. In `en` and `uk`, open an unknown UUID, another Workspace's Project ID and `not-a-uuid`. Each shows the same not-found page in the shell, with no Project data.

**Decide the spec deviations.** A plan or a rework cannot amend an approved spec, so three decisions are yours:

- F5: approve `.skeleton` as a shared class, or reject it and use a local constant. The APPROVED spec says "no new classes".
- F7 (a): accept the page column in the segment `projects/[id]/layout.tsx`.
- F7 (b): accept the `StateBlock` `inline` prop for the Goals block.

Residual risks:

- The back link 404s until US-02-02-web (C4).
- After `notFound()` the page answers HTTP `200` + `noindex` (C1).
