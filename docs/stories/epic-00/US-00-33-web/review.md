---
artifact_type: review
story: US-00-33-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T23:28:32Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-33-web — Review

## Verdict

PASS — four 100% renames plus 39 import-line rewrites and one guard `it`; every check passes,
every AC is covered, no blocking finding.

## Checks

| Command                                                                               | Exit | Result                                                                                                               |
| ------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                          | 0    | up                                                                                                                   |
| `pnpm --filter @archipelago/api prisma:generate` / `@archipelago/web prisma:generate` | 0/0  | generated                                                                                                            |
| `pnpm format:check`                                                                   | 0    | all files use Prettier style                                                                                         |
| `pnpm turbo run lint typecheck test build`                                            | 0    | 12/12 tasks, replayed from cache (FULL TURBO, contract allows); web 560 files / 9818 tests, api 126 / 2865; build ok |
| lint warnings                                                                         | —    | 3, all outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`); api 0           |
| `pnpm --filter @archipelago/web test:int`                                             | 0    | 18 files / 319 tests                                                                                                 |
| `node scripts/pattern-check.mjs eabcdfb`                                              | 0    | nothing found; 0 comment lines                                                                                       |
| `git diff eabcdfb -M --summary -- apps/web/src`                                       | 0    | 4 × `rename … (100%)`                                                                                                |
| old-path grep (plan Check 3); flat files of `components/ui`                           | —    | no match; only `toast-pause-context.ts`                                                                              |
| Tailwind probe, cwd `apps/web`, `.next/static/**/*.css`                               | —    | ok `size-6`; ok `placeholder\:text-muted-foreground`; ok `shadow-md`                                                 |
| SHA-256 `component-folders.spec.ts` vs `tests.md`                                     | —    | equal (`f6c059…7e97`); no test repairs; other changed specs differ by the import line only                           |

## AC coverage

| AC   | Test                                                                                                    | Passing |
| ---- | ------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | rename summary 100% (3 files in `styles/`), old-path grep empty, typecheck                              | yes     |
| AC-2 | rename summary 100% (`lib/utils/field-label-id.ts`), old-path grep empty, typecheck                     | yes     |
| AC-3 | `component-folders.spec.ts` › "leaves only the toast context flat in components/ui (US-00-33-web AC-3)" | yes     |
| AC-4 | full suite unchanged (diff of 36 code/spec files = import lines only), lint/typecheck/build, CSS probe  | yes     |

## Findings

| #   | Severity     | Part        | File:line                                              | Finding                                                                                                                                                                            | Fix                                                                                                                                                                                                                                                       |
| --- | ------------ | ----------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `apps/web/src/components/component-folders.spec.ts:32` | `flatFiles` repeats the `readdirSync → filter → map → sort` shape of `flatComponentFiles` (l.25) with a different filter. The plan chose a separate helper on purpose (Changes #1) | Option: one `flatFiles(root, keep)` helper with a predicate. Rebuilding `flatComponentFiles` on the dotfile-skipping filter would narrow the existing guard slightly, so it is a judgement, not a mechanical fold; keep as is unless the owner prefers it |

Boundaries, security, contract: no runtime, BFF, session or string change; the moved files have
no `'use client'`, `buttonVariants` stays directive-free (pattern 09). Framework: no Next.js API
used; the cited doc `01-app/01-getting-started/02-project-structure.md` exists. Scope: only the
four moves, their importers and the guard; `toast-pause-context.ts` and its importers untouched.
The renames are staged in the index (`git mv`, as the plan said); the story commit takes them.

## Promote

Approving applies these verbatim; they replace the lines that name the old paths (D-04-46
Amends; spec → Open points). Grep of the rule files found no other occurrence (module-map, root
`AGENTS.md`, `infra/AGENTS.md`: none). No module-map row: no feature or module added.

- **P1** — `apps/web/docs/patterns/08-file-roles.md`, the bullet "A non-component file shared by
  several components…" (l.68–70) becomes:
  > - Only `toast-pause-context.ts` stays flat in `components/ui`; a shared class string goes to
  >   `src/styles/<name>.ts` (next to the CSS), a shared helper to `src/lib/utils/`; in
  >   `src/providers` the contexts stay flat (`form-dialog-context.ts`, `leave-guard-context.ts`).
  >   `component-folders.spec.ts` asserts the flat-file list of `components/ui`. (US-00-33-web,
  >   D-04-46)
- **P2** — `apps/web/docs/patterns/09-styles.md` l.11, table cell `src/components/ui/<name>.tsx`
  (variants via `cva`) becomes: `` `src/components/ui/<name>/` (variants via `cva` in `src/styles/<name>-variants.ts`) ``.
- **P3** — same file l.34: ``(`components/ui/popover-surface.ts`)`` → ``(`src/styles/popover-surface.ts`)``.
- **P4** — same file l.37: `` the directive-free `src/components/ui/button-variants.ts` `` → `` the directive-free `src/styles/button-variants.ts` ``.
- **P5** — `apps/web/docs/patterns/09a-interactive-elements.md` l.8 (Button row):
  ``(`components/ui/button-variants.ts`)`` → ``(`src/styles/button-variants.ts`)``.
- **P6** — `apps/web/docs/patterns/10a-form-primitives.md` l.13:
  ``(`components/ui/field-surface.ts`)`` → ``(`src/styles/field-surface.ts`)``.
- **P7** — `apps/web/AGENTS.md` l.37 tree comment becomes
  `# theme.css (tokens), utilities.css (@utility), components.css (shared classes), <name>.ts (shared class strings: buttonVariants, fieldSurface, popoverSurface)`;
  l.73 "interactive elements with variants in `src/components/ui`" becomes "interactive elements
  in `src/components/ui`, their `cva` variants and shared class strings in `src/styles/<name>.ts`".

No index line is new (`web-patterns.md` names no moved path).

## For the human

- No manual check in `tests.md`; nothing to run before accepting.
- Read the diff with `git diff eabcdfb -M --stat`: 4 renames (0 lines), 36 importer files of import-line
  rewrites (date-picker 3, select 2), guard +13 lines.
- F1: decide whether to fold the two guard helpers (non-blocking).
- P2 also fixes the older `<name>.tsx` wording of that cell (folders since US-00-27-web); drop
  that part if you want the change limited to D-04-46.
- `docs/design/mockups/_shared/mockup.js` names the files by file name only; stays true (R8).
