---
artifact_type: specification_review
story: US-00-27-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T12:35:15Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-27-web — Specification review

## Verdict

PASS. The spec covers all four story ACs, D-04-35/D-04-37 and C1–C4. I checked its move table and
import list against the code at 50121c0 and found them accurate. The three findings are
non-blocking.

## Findings

| #   | Severity     | Area        | Spec location                                                 | Finding                                                                                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                                                                    |
| --- | ------------ | ----------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Testability | AC-1, Open points                                             | No single check proves AC-1's layout. The AC-2 guard only shows that no flat `.tsx` is left. The `./index` self-imports of the 26 moved specs prove that those folders exist. Typecheck proves that the imports resolve. Nothing shows that the 8 spec-less mains, or the hooks and helpers moved from `src/hooks` and `lib/utils`, landed in the folder the Move table names. A misplaced file that still resolves would pass. | Planning maps AC-1 to an explicit row: a reviewer check of `git diff -M --name-status` against the Move table, or an owner question if a test is wanted. The spec already leaves the extra check open. |
| F2  | non-blocking | Conventions | Design → Import rules after the move                          | The spec writer chose the import forms inside `components/ui`: `@/components/ui/<name>` across folders and `./index` for a folder's own main. D-04-35, D-04-37 and C1–C4 do not decide these forms. They are fine for this story, which no ADR governs. Later area stories will copy them, though, and the Promote list offers them as "optionally".                                                                            | Keep them for this story. At HUMAN_ACCEPTANCE, promote them only with the owner's explicit yes, not as an optional extra of the pattern 08 rule.                                                       |
| F3  | non-blocking | Testability | Design → Tests and literal paths, `component-folders.spec.ts` | Violations are reported "by path relative to `src/`". The fixture cases scan a `mkdtempSync` root, which has no `src/`. The expected names (`a.tsx`, `a.spec.tsx`) imply paths relative to the scanned base instead.                                                                                                                                                                                                            | Planning states one base for the reported path, for example relative to the base passed to the scanner, so that the real root and the fixture root report the same way.                                |

## Checked

- Coverage: OK. AC-1…AC-4 match the story. D-04-37 (Q1), C1 (Q2), C2 (Q3), C3 (Q4) and C4 (Q5, as Open points → Promote) are all present. Each clarification Spec-checklist item is in the spec: move table, five flat files, guard, literal paths, import rewrites, no UI/strings/BFF, Promote list.
- Testability: OK apart from F1 and F3. AC-2 has a failing fixture case and a passing fixture case. AC-3 names the commands. In AC-4, "byte-for-byte" can be checked against the diff.
- Context: OK. I opened `decisions.md` D-04-35, D-04-36 (all three items) and D-04-37, and ADR-001 Decision 1. The quotes match their sources. D-04-36 items 2–3 bind US-04-22-web and US-04-26-ops, not this story. NFR-005/006/007 bind only as "unchanged" (AC-3).
- Faithfulness: OK. Every count checks out at 50121c0:
  - 46 non-spec files = 34 mains (32 single-file + `date-picker` + `select`) + 7 parts + 5 flat `.ts`.
  - 28 specs.
  - 8 hooks, 6 of them with specs.
  - 3 `lib/utils` helpers, each with a spec.

  Each moved hook or helper has exactly one non-spec user, as grep confirms. `toast-pause-context` is shared by `toaster` and `use-toast-lifetime`, so it stays flat (D-04-37). The `date-picker-trigger` and `select-trigger` exclusions match the clarification's Out of scope.

- Boundaries: OK. No `app/`, BFF, session or schema change. Moved hooks keep the `components/ui` import limits of pattern 08 (no feature imports except `@/features/i18n`). The `components/layout` hooks rule stays in force (Out of scope).
- Security: OK. Nothing changes the BFF, cookies or logging.
- Contract: OK. No API call, field or mirrored validation.
- Design (web): OK. No visible change, no mockup, no `en`/`uk` key. Accessibility is carried by the moved specs.
- Tests and literal paths: OK. A grep of `src` finds only three literal references to moved files: `theme.spec.ts:236`, the `date-picker.spec.tsx` guard (lines 614–615) and the `use-date-picker.spec.tsx:6` comment. The spec covers all three. The directory scanners (`theme`, `intl-scan`, `server-only`, `session-gating`) recurse or are rooted elsewhere, so they are unaffected. Vitest `include` and `resolve.tsconfigPaths` already pick up the subfolders. `vi.mock` targets no moved part, hook or helper. `use-guarded-navigate` (→ `@/hooks/use-leave-guard`) and `use-form-dialog-content` (→ `@/hooks/use-form-dialog-value`) are rewritten as listed.
- Next.js citation: OK. `02-project-structure.md` "Store project files outside of `app`" exists. `tsconfig.json` has `moduleResolution: "bundler"` and `@/*` → `./src/*`.
- Conventions: OK apart from F2. No new project-wide convention: folder layout is the owner's decision (D-04-35/D-04-37), to be promoted to pattern 08.
- Size and quality: OK. The size exception is justified in story Notes. There are no speculative options, and the unsettled "every subfolder has `index.tsx`" check is left open, not invented.
- Risk: OK. `normal` in the spec, the story and the backlog row.
