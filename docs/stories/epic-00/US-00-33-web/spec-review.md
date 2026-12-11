---
artifact_type: specification_review
story: US-00-33-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T23:22:28Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-33-web — Specification review

## Verdict

PASS — F1 is resolved: AC-4 now names a runnable check sequence; the fix broke nothing next to
it, and no new blocking finding.

## Previous findings

| #   | Status   | Note                                                                                                                                                                                                                                                                                                                              |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | AC-4: `pnpm --filter @archipelago/web prisma:generate`, then `pnpm turbo run lint typecheck test build --filter=@archipelago/web`. `turbo.json` defines all four tasks (each `dependsOn: ["^build"]`, none on `prisma:generate`), and `apps/web/package.json` has the four scripts plus `prisma:generate`, so it runs as written. |
| F2  | open     | Non-blocking, carried below; the spec-writer routed it to the plan.                                                                                                                                                                                                                                                               |
| F3  | open     | Non-blocking, carried below; the spec keeps option (a) per D-04-46 "as they are".                                                                                                                                                                                                                                                 |

## Findings

| #   | Severity     | Area         | Spec location                              | Finding                                                                                                                                                                                                                                | Fix                                                                                              |
| --- | ------------ | ------------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| F2  | non-blocking | Testability  | Design → Verification (Tailwind)           | The "class only it uses" probe holds only because Tailwind scans from `apps/web` (`next build` cwd). `docs/design/mockups/_shared/mockup.js` holds all three probe classes, so a scan from the repo root would make the check vacuous. | The plan states the scan base (cwd `apps/web`) next to the command. No spec change.              |
| F3  | non-blocking | Faithfulness | Move table (`lib/utils/field-label-id.ts`) | Pattern 08's `util` row says "pure functions, tested without rendering"; `field-label-id.ts` arrives with no spec of its own (as `cn.ts`, `is-hidden.ts`).                                                                             | Owner's choice: (a) keep the move pure (current, follows D-04-46), or (b) a one-line spec later. |
| F4  | non-blocking | Testability  | AC-3 vs Tests (guard `it`)                 | AC-3 says flat files "any extension"; the Tests row ignores names starting with `.` (e.g. `.DS_Store`). Consistent in effect (no tracked dotfile in `components/ui`), but the AC wording is wider than the test.                       | Optional wording: the plan or a later spec revision may say "any extension, dotfiles ignored".   |

## Checked

- Coverage: OK. Story AC-1…AC-4, C1 and every Spec-checklist item (Move table, import rule, guard assertion, AC-4 checks, Tailwind check, promote list) are in the spec.
- Testability: OK (F2, F4 non-blocking). AC-1/AC-2 by `git diff -M` and the "Done when" grep; AC-3 by the new `it`; AC-4 by the named command sequence plus the CSS probe.
- Context: OK. Re-checked D-04-46 (items 1–4, Amends), D-04-37 Amended and D-04-38 against `docs/stories/epic-04/decisions.md` §D-04-46, §D-04-37, §D-04-38: the quotes match, nothing next to them binds the story further. NFR-005 located in the BRD §9.
- Faithfulness: OK (F3 non-blocking). Drift in patterns 08/09/09a/10a and `apps/web/AGENTS.md` is handled by D-04-46 Amends and Open points.
- Boundaries: OK. File roles kept; the moved files carry no `'use client'`; no BFF, session or schema change.
- Security: OK (n/a).
- Contract: OK. US-00-27-web "Stay flat" lists these five files; its import rule is replaced for four of them by `@/styles/<name>` / `@/lib/utils/field-label-id`. No api contract.
- Design (web): OK. No visible change, no strings, no mockup.
- Conventions: OK. No new convention; the `@/*` alias resolves both new paths.
- Size and quality: OK. Size exception justified (renames plus import lines).
- Risk: OK (`normal`).
- Code claims at the working tree (base `eabcdfb`): the four files and `toast-pause-context.ts` are the only flat files in `components/ui`; 39 import lines name the four old paths (24 + 8 + 3 + 4, matching the Import rewrites table); the guard `component-folders.spec.ts` checks flat `.tsx` only today.
