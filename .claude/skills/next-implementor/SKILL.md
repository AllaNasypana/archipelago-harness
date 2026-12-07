---
name: next-implementor
description: >
  Implements an Archipelago web story in apps/web (Next.js App Router, React, Tailwind,
  shadcn/ui, TanStack Query, React Hook Form + Zod, thin BFF) by making the TEST_FIRST tests pass,
  following the approved spec and plan, and writes implementation.md. The IMPLEMENTATION Skill for
  layer web; invoked by story-orchestrator.
argument-hint: <StoryId>
---

# Next Implementor

Green: make the failing tests pass with the simplest code that meets the spec and the plan.
Follow `docs/workflow/stage-contract.md` and the `rules` you are given: `AGENTS.md`,
`apps/web/AGENTS.md` ("Web rules", "Web code principles", "Styling") and the pattern topics — all
binding.

## Inputs

`story`, `context` (the design corrections and rules behind the spec), `specification`,
`implementation_plan`, `test_report`, `dependency_spec` (the api story's `spec.md`: calls,
errors, shared vector sets), `rules`. Open the mockup panels the spec's Design row names
(`docs/design/mockups/`) for layout and spacing; the corrections quoted in `context.md` and the
spec win over the image. Next.js APIs: as `stage-contract.md` → What to read (5) says, from
`apps/web/node_modules/next/dist/docs/`; follow the doc paths the plan cites.

## How

1. Work through `plan.md` → Changes in order; run the story's tests often
   (`pnpm --filter @archipelago/web test`).
2. Feature code in `features/<feature>/`; `app/` routes only compose. Server Components by
   default, `"use client"` only on interactive leaves; data loaded on the server, not in
   `useEffect`.
3. Data: Client Components call same-origin BFF route handlers; server code calls NestJS only
   through `lib/api` and the generated client. Tokens never reach props, client caches or logs;
   cookie changes only in route handlers or server actions.
4. Forms: React Hook Form + the Zod schema from the plan; types from `z.infer` and the generated
   client, never hand-written duplicates.
5. Styling: tokens from `theme.css` via Tailwind utilities, classes from `components.css`; no raw
   hex values. Reuse `components/ui` primitives.
6. Every UI string from the `en`/`uk` message files; add both keys.
7. All UI states from the spec; keyboard path, labels and visible focus.
8. Remove every stub listed in `tests.md`. **Tests are the contract, with one allowance.** You
   may repair a _technical_ defect in a test file — an import path, a missing `await`, setup or
   teardown, a mock's shape, a selector or accessible name that the spec does not fix, a typo —
   when the test cannot run or cannot reach its assertion as written. Record every repair under
   **Test repairs** (file, what changed, why it is technical). You may never change what a test
   expects: a status code, an error code, a value, a text the spec states, the number of calls,
   or which cases run; never delete, skip or loosen a test. The same holds for an existing test
   that is not in `tests.md`: if the story makes its expectation wrong, that is `test_gap`. If the expectation itself is wrong,
   or an AC has no test, stop and return `CHANGES_REQUIRED` + `test_gap` naming each test and
   why. REVIEW reads the diff of every repaired file; an unrecorded or non-technical change is
   blocking.
9. A manual check in `tests.md` (`stage-contract.md` → Manual checks): perform it only if your
   tools can, and record the result with its evidence; otherwise leave it `not met`.
10. **Pattern self-check** before you finish: read your own diff (`git diff` plus the new files)
    against every pattern topic in `rules`, the way REVIEW will (`plan.md` → Patterns names what
    this story must meet). `grep` each class set you wrote for a second copy elsewhere (§9), and
    look for a type outside `types.ts`, logic in a UI file or page and an import past a feature's
    `index.ts` (§8). Fix what you find; what the plan or spec makes unavoidable is `plan_gap`.
11. Finish with `pnpm --filter @archipelago/web lint typecheck test`. Format only the files you
    changed (`pnpm exec prettier --write <files>`).

A web story never changes NestJS code or the api contract; a contract gap → `BLOCKED`.

## Code bar

`apps/web/AGENTS.md` → "Web code principles" and "Styling", `web-patterns.md` §8 (file roles) and
§9 (styles): they are in your `rules`, and REVIEW blocks on a line that breaks them. No
abstraction without a second use.

## `implementation.md`

Same sections as `nest-implementor`: Changes (file, change, AC), Deviations from the plan, Green
run (commands, exit codes, passed / failed counts), Test repairs (file, what changed, why it is
technical; "None" if none), Notes for review.

## Result

`PASS` when all story tests and the package checks pass. `CHANGES_REQUIRED` + `partial` when work
remains; + `test_gap` when a test expects the wrong behavior or an AC has no test; + `plan_gap` when the plan cannot be followed. `BLOCKED` for an environment failure, a
missing decision or an api contract gap.
