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

`story`, `specification`, `implementation_plan`, `test_report`, `dependency_spec` (the `spec.md` of the story in `depends_on`; for an api story: calls,
errors, shared vector sets), `rules`. `context` (the design corrections and rules behind the
spec) and the module map are **reference** paths: open the quote of a rule ID or a feature's row
when the spec or the plan leaves a question, not the whole file. Open the mockup panels the spec's Design row names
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
8. Remove every stub listed in `tests.md`. Tests are the contract: `stage-contract.md` → Test
   repairs says what you may repair (recorded under **Test repairs**) and what is `test_gap`.
9. `tests.md` → Deferred manual checks are not yours to make: leave them
   (`stage-contract.md` → Manual checks).
10. **Pattern self-check** before you finish: read your own diff (`git diff` plus the new files)
    against every pattern topic in `rules`, the way REVIEW will (`plan.md` → Patterns names what
    this story must meet). `grep` each class set you wrote for a second copy elsewhere (§9), and
    look for a type outside `types.ts`, logic in a UI file or page and an import past a feature's
    `index.ts` (§8). Then run `node scripts/pattern-check.mjs` from the repository root: it
    checks the lines you added against the mechanical part of §8 and §9, your comment lines
    against the print width, and the lint findings on the lines you added or changed. Fix every line it prints; a §8 or §9 line that a topic's own
    exception covers stays only when **Notes for review** names its file and that exception: the
    harness runs the same check after you and sends the stage back for any other §8 or §9 line,
    and REVIEW judges the exception you named. Fix what you find; what the plan or spec makes unavoidable is
    `plan_gap`.
11. Finish with `pnpm turbo run lint typecheck test --filter=@archipelago/web` (through
    Turborepo, so REVIEW replays an unchanged result from the cache) and
    `pnpm --filter @archipelago/web test:int` (REVIEW runs it; it takes seconds), after your
    last edit.

A web story never changes NestJS code or the api contract; a contract gap → `BLOCKED`.

## Code bar

`apps/web/AGENTS.md` → "Web code principles" and "Styling", `web-patterns.md` §8 (file roles) and
§9 (styles): they are in your `rules`, and REVIEW blocks on a line that breaks them. No
abstraction without a second use, no guard for a state that cannot occur (AGENTS.md §5.2);
"Rendering and data flow" in the web code principles is what REVIEW checks under Data access.

## `implementation.md`

Same sections as `nest-implementor`: Changes (file, change, AC), Deviations from the plan, Green
run (commands, exit codes, passed / failed counts), Test repairs (file, what changed, why it is
technical; "None" if none), Notes for review.

## Result

`PASS` when all story tests and the package checks pass. `CHANGES_REQUIRED` + `partial` when work
remains; + `test_gap` when a test expects the wrong behavior (a test that disagrees with `spec.md` is one: never `PASS` with the conflict as a note) or an AC has no test; + `plan_gap` when the plan cannot be followed; + `specification_gap` when the spec itself is wrong and the test and plan only repeat it (name the spec line). `BLOCKED` for an environment failure, a
missing decision or an api contract gap.
