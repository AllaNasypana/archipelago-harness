---
artifact_type: clarification
story: US-00-32-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T17:05:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
---

# US-00-32-web — Clarification

## Questions

### Q1 [acceptance] — Literal logo-mark paths in `theme.spec.ts`

- **Status:** answered
- **Question:** `styles/theme.spec.ts` names `components/layout/logo-mark.tsx` twice (it reads
  the file at line 131 and expects the path at line 146). After the move both must read
  `components/layout/logo-mark/index.tsx`. May AC-3 also allow the literal paths of
  `theme.spec.ts`, as US-00-27-web's AC-3 did?
- **Why it matters:** As AC-3 is worded the test cannot pass after the move unless its expected
  value changes; REVIEW would block on a changed expectation that no AC allows.
- **Recommended:** Yes. Add to AC-3: "and in the literal paths of `theme.spec.ts`; the assertions
  are unchanged" (precedent: US-00-27-web, C2).
- **Answer:** "Yes, allow (Recommended)"
- **Decision:** AC-3 also allows the two literal paths of `theme.spec.ts` to become
  `components/layout/logo-mark/index.tsx`; its assertions are unchanged (C1).

### Q2 [design] — Parts flat in the owner, or a folder per component

- **Status:** answered
- **Question:** Does `components/layout` follow D-04-40: `app-header`, `app-sidebar` and
  `nav-drawer` flat in `app-shell/`, `logo` in `auth-layout/`, and every component with an
  importer outside its owner in its own folder (13 folders, context R2–R3)? The other choice is a
  folder for each of the 17 components.
- **Why it matters:** Fixes the move table, the import rewrites and where the single-owner hooks
  go (`use-nav-drawer`, `use-sidebar-collapse` to `app-shell/` or to their own folders).
- **Recommended:** D-04-40: parts flat in the owner, 13 folders. Matches US-04-22-web and keeps
  every public path of AC-4.
- **Answer:** "D-04-40: 13 folders (Recommended)"
- **Decision:** `components/layout` follows D-04-40: parts flat in the owner, 13 folders as in
  context R2–R3 (C2).

### Q3 [scope] — Helpers used only through a moved hook

- **Status:** answered
- **Question:** Do helpers that a moved hook uses only through that hook move with it
  (`active-path`, `run-quietly`, `history-sentinel`, `leave-listeners`, context R4)?
- **Why it matters:** Adds 4 files and 3 specs to the move and takes the leave guard's history
  helpers out of `src/lib/utils`, which pattern 13 names through `use-leave-guard-state`.
- **Recommended:** Yes. D-04-37 covers any file "used by one component only"; US-00-27-web moved
  `calendar-date.ts` the same way (A1).
- **Answer:** "Yes, move them (Recommended)"
- **Decision:** `active-path`, `run-quietly`, `history-sentinel` and `leave-listeners` move with
  their hooks and specs into the owning component folder, as context R4 lists (C3).

## Decisions

- C1 (Q1): The literal paths of `styles/theme.spec.ts` (lines 131 and 146) change to
  `components/layout/logo-mark/index.tsx`; no assertion changes. Precedent: US-00-27-web C2.
- C2 (Q2): `components/layout` gets 13 folders (context R2). `app-header`, `app-sidebar` and
  `nav-drawer` with their specs sit flat in `app-shell/`; `logo` with its spec in `auth-layout/`
  (context R3). `brand-link` and `sidebar-nav` keep their own folders (imported by feature
  specs, AC-4).
- C3 (Q3): Single-owner files of `src/hooks` and `src/lib/utils` move into the owner's folder,
  also when used only through a moved hook, exactly as context R4 lists. Shared files stay
  (context R5); the provider contexts stay flat (context R6).

## Assumptions

- A1: The repository answers R1–R11 of `context.md` stand; the human was told of them and vetoed
  none.

## Out of scope

- Splitting `I18nContext` out of `i18n-provider` (context R9).
- Fixing the deep import `@/features/i18n/components/locale-toggle` that bypasses `index.ts`
  (context R7).
- Moving anything in `features/i18n/hooks` or `utils` (D-04-39).
- Editing pattern docs, `apps/web/AGENTS.md` or the module map: promoted at HUMAN_ACCEPTANCE.

## Needs an ADR

- None.

## Spec checklist

- Move table: every file of the three areas and every moved hook/helper (C2, C3, context R2–R6),
  old path → new path, main as `index.tsx`, spec as `index.spec.tsx`; moved with `git mv`.
- Import rules after the move (context R8), including the relative `vi.mock` paths of the i18n
  specs and `hooks/use-i18n.ts` → `../components/i18n-provider`.
- Guard: `GUARDED_ROOTS` gains `'components/layout'`, `'features/i18n/components'`,
  `'providers'` (context R1); how AC-2 is shown to fail and name the file.
- Literal paths of `theme.spec.ts` (C1); confirmation that the recursive scanners need no change.
- AC-4: the list of outside callers and that none of their import lines change (context R7).
- Checks: web `lint typecheck test build`, no new warning; no browser check (no visible change).

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given the app shell, header, sidebar, navigation drawer, auth layout, the
  error and not-found pages, the language toggle and menu, the TanStack Query provider and the
  leave guard provider, then nothing visible changes: every existing test passes with the
  expectations it had (only import paths changed, and the literal paths of `theme.spec.ts`; the
  assertions are unchanged), and the web `lint typecheck test build` pass with no new warning.
