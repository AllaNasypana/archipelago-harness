---
artifact_type: specification_review
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:03:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-32-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-32-web — Spec review

## Verdict

PASS — every story AC, clarification decision (C1–C3) and Spec-checklist item is in the spec. The
move table, import rewrites and the list of outside callers match the import graph at `f3db4d6`.
Three non-blocking findings.

## Findings

| #   | Severity     | Area             | Spec location           | Finding                                                                                                                                                                                                                                                                                                  | Fix                                                                                                                                                         |
| --- | ------------ | ---------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability      | AC-3                    | `pnpm --filter @archipelago/web lint typecheck test build` does not run four scripts. pnpm runs `lint` and passes the other three words to it as arguments. This wording is copied from US-00-27-web AC-3, which was approved. The checks themselves are clear                                           | Optional rewording: `pnpm turbo run lint typecheck test build --filter=@archipelago/web` (stage-contract "While working"), or name the four runs separately |
| F2  | non-blocking | Size and quality | Open points → Promote   | The stale-path list names `apps/web/README.md:34`. That line (`components/layout/  # app shell…`) still holds after the move. The other stale paths are real: pattern 05 `query-provider.tsx`; pattern 09a:11–12 `sidebar-nav.tsx`, `brand-link.tsx`; pattern 13:15 `src/hooks/use-leave-guard-state.ts` | The human can skip README:34 at HUMAN_ACCEPTANCE, or the line can be dropped from the list                                                                  |
| F3  | non-blocking | Testability      | Tests and literal paths | AC-2's case that "names the file" uses a fixture only under `features/contributions/components`. The new roots are covered by `it.each` on the real tree. `flatComponentFiles` does not depend on the root, so the rule is proven. No fixture names a file under `providers`                             | Optional: planning may add `providers/x.tsx` to the naming fixture. Not required                                                                            |

## Checked

- **Coverage:** OK. Story AC-1–AC-4 and C1–C3 are covered, as is every item of the clarification
  Spec checklist: the move table, import rules including the `vi.mock` paths and
  `use-i18n` → `../components/i18n-provider`, the guard roots, the `theme.spec.ts` literal paths
  and the recursive scanners, the AC-4 callers, and the checks.
- **Testability:** OK. Each AC can be observed on its own: AC-1 through the guard, typecheck, build
  and the diff; AC-2 through the guard spec; AC-3 through the existing tests; AC-4 through the
  diff of outside files. F1, F3.
- **Context:** OK. NFR-005, FR-045, FR-050, NFR-006, NFR-007 and ADR-001 D1 are under
  "Accessibility and other context sources". D-04-35–D-04-40 shape the move table. I checked the
  source of D-04-35, D-04-36, D-04-37, D-04-38, D-04-39 and D-04-40
  (`docs/stories/epic-04/decisions.md:519–617`): the packet quotes are verbatim. D-04-41 and D-04-42,
  next to them, cover the Project select and do not bind this story.
- **Faithfulness:** OK. The 13 folders follow C2, and the moved helpers follow C3 and R4. I
  checked the importer graph: every `src/hooks` and `src/lib/utils` file whose only users are in
  the three areas (or in their moved hooks) is exactly the R4 list. `reload-page` is shared
  (`app/[locale]/error.spec.tsx` also mocks it), so it stays. Every layout file with an importer
  outside the area or in two folders gets a folder. `app-header`, `app-sidebar`, `nav-drawer` and
  `logo` each have one owner, so they are parts.
- **Boundaries:** OK. No feature import is added to `components/layout`. `features/i18n/index.ts`
  stays the entry, and the existing deep `locale-toggle` import is out of scope (R7). Pattern 08
  file roles are unchanged. The contexts stay flat as `.ts` (D-04-37, D-04-38).
- **Security:** OK. There is no route handler, cookie, session or token change.
- **Contract:** OK. There is no API call. Import paths match the dependency spec's rules (US-00-27-web
  "Import rules after the move"). `server-entries.spec.ts` resolves `/index.tsx`, so
  `./components/i18n-provider` still resolves.
- **Design (web):** OK. There are no mockups, states or `en`/`uk` keys (R11). The Next.js doc
  citation exists (`02-project-structure.md:323`). The claims about `tsconfig.json`
  (`moduleResolution: bundler`, `paths`) and Vitest `tsconfigPaths` and `include` hold.
- **Conventions:** OK. The spec applies D-04-35, D-04-37 and D-04-38 and invents no new
  convention.
- **Size and quality:** OK. This is a size exception justified in the story Notes: a mass rename.
  The counts are verified: layout 18 files + 18 specs, i18n 3 + 2, providers 2 + 2, `hooks/` 6
  files (4 specs), `lib/utils/` 5 files (4 specs). See F2.
- **Risk:** OK. `normal` in the story and in the spec.
