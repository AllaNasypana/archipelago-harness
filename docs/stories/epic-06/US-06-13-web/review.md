---
artifact_type: review
story: US-06-13-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-20T18:14:58Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/plan.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-13-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/implementation.md, version: 4 }
verdict: PASS
feedback:
  - { at: 2026-12-20T17:57:42Z, from: RERUN, comment: 'plan v3, tests v2, implementation v2' }
  - { at: 2026-12-20T18:14:58Z, from: RERUN, comment: 'implementation v4' }
---

# US-06-13-web — Review

## Verdict

PASS: every check passes, every AC is covered by a passing test, and the owner's Welcome layout
change (choice A, implementation v4) is a one-line class change with no blocking finding.

## Rerun (implementation v4)

Only `welcome/page.tsx` changed: actions row `mt-8 flex flex-col gap-3` (stacked at every width,
full width, Create First Project on top), replacing the plan #14 / spec Design `xs:flex-row`.
Recorded in implementation.md → Deviations with the HUMAN_INPUT answer "A"; `buttonVariants`
untouched (no other screen changes). No test file changed; `welcome/page.spec.tsx` still asserts
order, hrefs and focus ring, and layout classes are not asserted (§5.2 Tests). See F4.

## Checks

Base `193b4bc`, run from the repo root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 from cache); web lint, typecheck, test (718 files) and build green |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs 193b4bc` | 1 | 6 §8 lines: 5 component lines (F2), 1 import of `projects/client` (F3) |

Lint has 3 warnings, all in files this story does not touch (`priority-field`, `edit-goal.spec`,
`edit-project.spec`).

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `welcome/page.spec.tsx` (two links, order, href, en/uk); `welcome/layout.spec.tsx` | yes |
| AC-2 | `wizard-frame`, `wizard-progress`, `auth-frame`, `onboarding/layout`, `onboarding/project/page` specs; `first-project-step` "the form in the step"; hook focus flag; existing EPIC-02 form specs | yes |
| AC-3 | `first-project-step` "creating" (pending + one POST, one push `/goal?project=p-1`, no replace or toast, failure keeps values) | yes |
| AC-4 | `first-project-step` Skip Setup × leave guard (untouched, Stay, Discard; en/uk) | yes |
| AC-5 | same block for Back; language toggle in the existing `create-project-form` leave-guard spec | yes |
| AC-6 | `proxy.spec.ts` (4 cases); step page renders from `params` only, with no fetch | yes |

## Findings

Previous rounds: F1 (blocking) stays **resolved** (`features/projects/client.ts`, plan #9a); no
blocking finding was open in v2.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | note | Patterns §8 | `auth-frame`, `create-project-form`, `first-project-step`, `wizard-frame`, `wizard-progress` `index.tsx` | pattern-check flags each component declaration because the file is named `index`. §8 requires the component in `<name>/index.tsx`, so the exception in implementation.md → Notes holds | none |
| F3 | note | Patterns §8 | `first-project-step/index.tsx:3` | pattern-check reads `@/features/projects/client` as an import past the index. The topic does not state the `client.ts` entry yet, but the owner chose it (plan → Decisions, F1 (a), 2026-12-20) and implementation.md → Notes names it. It holds once P2 is applied | apply P2 at acceptance; teach `pattern-check.mjs` the `client.ts` entry (For the human) |
| F4 | note | Correctness | `welcome/page.tsx:40` | spec AC-1 ("beside … Below 360 px the two stack") and Design "Welcome actions" (`xs:flex-row`) still describe the old row; the code follows the owner's later choice A (always stacked), which still meets "primary on top" and 320 px with no scroll | none in code; the spec line is superseded by the owner's decision — confirm at acceptance |

Clean: test repairs (all 11 SHA-256 hashes match `tests.md` v2; none claimed); `client.ts` is one
re-export of a client component and reaches no `server-only` code (the build proves it); `projects/index.ts`
unchanged; BFF boundary and security (no route handler, cookie, session or storage change; no
onboarding state, D-06-05 (c)); concurrency (one POST behind the existing submit lock; no retry,
ADR-016 §6); en/uk keys match spec → Strings; §9 tokens only; §13 push. The Next.js doc paths the
plan cites exist (`route-groups.md`, `layout.md`, `use-router.md`, `link.md`,
`05-server-and-client-components.md`). Test design: the step spec drives the real leave guard, and
each assertion fails if its behaviour breaks.

## Promote

- **P1** — `docs/architecture/module-map.md` → Web features, new row (status `delivered`):
  | `onboarding` | Optional onboarding wizard under `(onboarding)/onboarding/`: `WizardFrame` (wide `AuthFrame` with the logo, Skip Setup as a `GuardedLink` to the Dashboard, language toggle), `WizardProgress` (three steps, `aria-current`); step 1 `/onboarding/project` reuses `CreateProjectForm` through `@/features/projects/client` (Back in Cancel's place, Continue) and opens `/onboarding/goal?project=<id>` by push; no onboarding state (D-01-09, D-01-23, D-06-05 (c), US-06-13-web) | delivered | EPIC-06 |
- **P2** — `apps/web/docs/patterns/08-file-roles.md`: in the tree after the `server.ts` line add
  `├── client.ts           # client-safe public API for another feature's 'use client' files (only when index.ts also exports server gates)`;
  after the `server.ts` rule (line 79) add:
  "- A feature whose `index.ts` also exports server-only components (gates) and whose client
  component another feature's `'use client'` file needs adds `client.ts`, re-exporting only client-safe
  components, never a gate; that client file imports the feature through `client.ts`, never
  `index.ts`. `next build` proves it reaches no `server-only` code. (US-06-13-web)"
  Index `web-patterns.md` §8 row: "imports go through `index.ts` (`server.ts` for `proxy.ts` and route handlers, `client.ts` for another feature's client files)".

## For the human

- P2 makes the owner-approved `client.ts` entry a §8 rule. `scripts/pattern-check.mjs:241` still
  flags `@/features/<f>/client` as a deep import; teaching it that entry is a harness follow-up
  (not this story's write path). An optional guard like `server-entries.spec.ts` for `client.ts`
  is not needed while the build proves it.
- F4: Welcome buttons now stack at every width (choice A). Look at it at desktop width; the
  spec AC-1 "beside" wording is stale against that decision.
- Deferred to the epic's verification pass: 3 check(s), `tests.md` → Deferred manual checks.
- `/onboarding/goal` shows Not Found until US-06-14-web (C1). The epic must not merge before it.
