---
artifact_type: specification_review
story: US-02-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T21:30:49Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/spec.md, version: 2 }
verdict: PASS
---

# US-02-06-web — Spec review

## Verdict

PASS. Spec v2 fixes both blocking findings of the previous review. No new blocking issue was
found.

## Previous findings

| #   | Severity     | Status   | Evidence in spec v2                                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | ------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | Components → `project-page-header.tsx`: one `div.min-w-0` wraps the `h1` and the optional `p.page-subtitle`. This matches `ui.pageHeader` in `_shared/mockup.js` (lines 171–176) and today's Create page, giving a 4px gap (`.page-subtitle` `mt-1`, `styles/components.css`). With no subtitle, no `p` renders. Details, NotFound and LoadError get a block wrapper only, and none of their specs depend on the `h1`'s parent.  |
| F2  | blocking     | resolved | Verification AC-2 adds `create/page.spec.tsx`. Like `dashboard/page.spec.tsx`, it awaits the Server Component and walks the element tree without rendering it. In `en` and `uk` it checks `backLabel`, `backHref`, `title` and `subtitle`, that the card wraps `CreateProjectForm` after the header, and that no element has the column class. The header spec keeps DOM order and the subtitle slot. The Open point is removed. |
| F3  | non-blocking | resolved | The pattern 06 wording change is listed under Open points. The layout comment is kept. The page returns a fragment, so the layout's `gap-6` spaces its children.                                                                                                                                                                                                                                                                 |
| F4  | non-blocking | resolved | The column's home is still flagged for approval at the spec gate. Verification AC-4 adds a manual check that NotFound keeps the column for a missing ID.                                                                                                                                                                                                                                                                         |

## Findings

| #   | Severity     | Area        | Spec location               | Finding                                                                                                                                                                                                                                                                              | Fix                                                                                                                                           |
| --- | ------------ | ----------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| F5  | non-blocking | Testability | Verification AC-2 page spec | If `@/features/projects` is mocked, the tree walk must compare element types with the mocked exports imported in the spec. Otherwise "one `ProjectPageHeader` element" cannot match. This also holds when the module is not mocked, as long as both sides import from the same path. | PLANNING/TEST_FIRST: import `ProjectPageHeader` and `CreateProjectForm` from `@/features/projects` in the spec and match on those references. |

## Checked

- **Coverage:** OK. Story AC-1…5, C1 and every Spec-checklist item are covered (column, card, back link, subtitle, divider, tests, manual checks).
- **Testability:** OK. AC-2 and AC-3 are automated, AC-1 and AC-5 are manual per C1, and AC-4 uses the existing specs plus the NotFound column check. See F5.
- **Context:** OK. I re-opened design README Foundations (Page column, Page header, Templates → Form), README EPIC-02 "Create and Edit" and BRD NFR-006. The quotes are verbatim, and no neighbouring line binds the story.
- **Faithfulness:** OK. The column's home is decided ahead of PLANNING and flagged for approval (F4, resolved). Nothing contradicts a quoted rule.
- **Boundaries:** OK. Pattern 08: the layout and page only compose, `ProjectPageHeader` is exported for the page, the form renders no surface, and the specs sit next to their files. Pattern 09: the column has one home. Pattern 06: no read, static frame, and `not-found.tsx` still sits under the column. `LayoutProps` comes from `next typegen`, which `typecheck` runs.
- **Security:** OK. No BFF, cookie, session or data effect.
- **Contract:** OK. No api call or mirrored field.
- **Design:** OK. Mockup 02 Default, Foundations and Details are cited. The subtitle spacing now matches (F1). The D17 shell is untouched, the states are unchanged, and no new key is added (R1).
- **Conventions:** OK. None invented.
- **Size and quality:** OK. Still small, with no speculative options.
- **Risk:** OK. `normal` matches the story.
