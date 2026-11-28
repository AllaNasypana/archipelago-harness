---
artifact_type: specification_review
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T11:06:21Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-11-web — Spec review

## Verdict

PASS. The spec covers every story AC, C1–C4 and every Spec-checklist item, follows D-02-18 and
D-02-19, and its `forbidden()` mechanism matches the installed Next.js docs. Three non-blocking
findings are about how the plan proves AC-1 (re-read), AC-2 and AC-4.

## Findings

| #   | Severity     | Area        | Spec location                                                  | Finding                                                                                                                                                                                                                           | Fix                                                                                                                                                                                                                |
| --- | ------------ | ----------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Testability | AC-2, "the response carries only `{ code }` from the BFF read" | `getProject` is a server-side `lib/api` adapter, not a BFF route. Its `{ code }`-only error is already built and tested (`get-project.spec.ts`). The page cannot observe it.                                                      | In the plan, map this clause to the existing `get-project.spec.ts` rows, or treat it as a design note. The page-level AC-2 test is `access-denied-page.spec.tsx` ("no Project data").                              |
| F2  | non-blocking | Testability | AC-4, "overriding the page's own `generateMetadata` title"     | `generateMetadata` still emits "Project · Archipelago" / "Edit Project · Archipelago". The block adds a React `<title>` (PageErrorPage precedent). jsdom can show that the element renders, but not which title the browser uses. | The plan adds a manual row: `document.title` in a real browser on Details and Edit with a foreign ID. It runs together with the 360 px check the spec already gives to acceptance (stage-contract, Manual checks). |
| F3  | non-blocking | Coverage    | AC-1, last sentence (Archive/Restore re-read)                  | No test is named for the re-read case. The spec relies on `router.refresh()` re-running the gate through `requireProject`, which is the single decision point.                                                                    | The plan's AC → test matrix states that the `require-project.spec.ts` `403` row covers it, or it names a gate-level row.                                                                                           |

## Checked

- Coverage: OK. Every story AC is in the spec (AC-1..AC-5), and so are C1–C4. Every Spec-checklist line maps to Route, Components, Strings, BFF and data, or Accessibility. The Story changes are applied in `story.md` v2.
- Testability: OK, apart from F1–F3. The error and edge cases have their own ACs (AC-3 covers `404` and `400`).
- Context: OK. I checked these quotes against their sources: D-02-18 (`decisions.md` §D-02-18), ADR-011 Decision "A single resource by ID", design README System pages (02, Shell or not, Actions, "changes a built rule"), and mockup 02 (`render()` icon, tone, code, en/uk title and sentence, one `default` action). All match. Nothing next to them binds the story beyond the packet. PRJ-BR-006, epic §4 and the gates, ADR-008 and ADR-001 are each named as met or as not needed (Out of scope).
- Faithfulness: OK. Nothing is added beyond D-02-18, D-02-19 and C1–C4. Out of scope covers the `403` on `PATCH` (R7), api changes (R11), DONE stories superseded for `403` only (R6), and logging (R9).
- Boundaries: OK. The split stays in the existing `requireProject` (`server-only`) and no business rule moves into the web. `AccessDeniedPage` sits in `components/layout` and imports only `@/features/i18n` (§8). `forbidden.tsx` is composition only, `.page-column` is outside `projects/layout.tsx` (as `(protected)/error.tsx`), and there is no `bff` schema or token effect. `requireProjects` (list) has no by-ID read and is correctly untouched.
- Security: OK. A `403` returns nothing of the Project (ADR-011 item 2) and the web logs nothing. The session redirect still runs before the split. No cookie or CSRF effect.
- Contract: OK. There is no new api call. `getProject` already maps `403 forbidden`. No mirrored field, so no vector set.
- Design (web): OK. It follows mockup 02 as drawn (C2), the in-shell `.card` with no page header (D-02-19), and `h1` `tabIndex={-1}` with no focus move. Projects stays active through `isActivePath`. All UI states are listed. Every new key has en and uk. `--color-warning` and `--color-warning-soft` exist in `src/styles/theme.css`, so that Open point is already answered.
- Next.js API: OK. The behavior matches the installed docs: `forbidden.md` (function and file convention: status `403` before streaming, `200` + `noindex` after), `authInterrupts.md`, and propagation to an ancestor boundary (`http-access-fallback/error-boundary.js`: "keep throwing … by rendering the children"). The plan still runs the C1 checks (`cacheComponents`, `<Suspense>`).
- Conventions: OK. No new project-wide convention is introduced. The §6 rewrite is required by D-02-18 and by the story Notes.
- Size and quality: OK. One helper split, one boundary, one component, four keys and one config flag. The spec adds no code and does not repeat rule text.
- Risk: OK. `normal` in the story and in the spec.
