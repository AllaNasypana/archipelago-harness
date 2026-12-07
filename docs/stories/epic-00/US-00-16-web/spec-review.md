---
artifact_type: specification_review
story: US-00-16-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-30T14:17:36Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-16-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
verdict: PASS
---

# US-00-16-web — Spec review

## Verdict

PASS. v3 adds AC-8 exactly as the human asked: only the logo link padding changes and the font
size is kept. The rest of the header stays with AC-7. There is no blocking finding. F7 is a rule
to promote at `HUMAN_ACCEPTANCE`, and the human must act on it.

## Previous findings

- F5 still open (non-blocking): the key is `projects.details.archiveDialog.intro`, not `archive.intro`.
- F6 still open (non-blocking): the Accessibility bullet 1 parenthetical is unchanged.

## Findings

- **F7 — non-blocking (promote at HUMAN_ACCEPTANCE) — Faithfulness — AC-8, Components `brand-link.tsx` row, Design.**
  `px-1` → `px-0` contradicts two written rules. The first is quoted in context.md → "App shell —
  header below 360 px": "the logo link `px-1`" (verified in `docs/design/README.md` § "Header below
  360 px"). The second is the last bullet of `09-styles.md` ("logo `px-1`", US-00-13-web). The
  human's decision outranks both, but the spec names neither one. Design even says "No token, class
  or component is added". If neither rule is updated, a later header story or a reviewer will find
  code that breaks a pattern and may revert it. The owner made this decision at acceptance, and
  AC-8 and `feedback` trace it, so no code, test or AC changes. **Fix:** at `HUMAN_ACCEPTANCE`,
  update the last bullet of `09-styles.md` and the sentence under README "Header below 360 px"
  (its owner updates it) from logo `px-1` to `px-0 sm:px-2`. The spec or plan may name both lines
  as superseded.
- **F8 — non-blocking — Testability — AC-8.** "(B-4, B-6)" points to checklist rows that are
  defined in no input. **Fix:** name the page and state, or cite the `tests.md` version.
- **F9 — non-blocking — Testability — AC-6.** "4 px narrower padding" is ambiguous. `px-1` is 4 px
  on each side, so the link is 8 px narrower in total. **Fix:** say "4 px less on each side".
- **F10 — non-blocking — Testability — `brand-link.spec.tsx` bullet.** The `buttonVariants` size
  `default` adds `px-4`, and `tailwind-merge` drops it only because `px-0` is present. **Fix:** the
  plan also asserts that `px-4` is absent.

## Checked

- **Coverage:** OK. Story AC-1…AC-5 map to spec AC-1…AC-6, AC-7 is the report path (R3, C3), and AC-8 is the human comment. C1–C5 and every Spec-checklist item are still present.
- **Testability:** F8, F9, F10. AC-8 has a class assertion (the updated `brand-link.spec.tsx` case) and procedure step 1 at 320 px. AC-7 handles the case where `px-0` alone does not remove the scroll.
- **Context:** OK. I verified three quotes against their sources: BRD NFR-006 (line 701, match), FR-045 below 360 px (line 637, match), and design README "Header below 360 px" (match). The README's "Known gap of the built header, 360–374 px", next to it, belongs to US-00-13-web (DONE) and does not bind this story.
- **Faithfulness:** F7. The header change is limited to the logo link's padding, as the human asked: the font size is kept, and the bar, language control and profile menu still go to AC-7. Updating the existing US-00-13-web AC-5 test is explained as following the human decision, not hiding a defect (AGENTS.md §6).
- **Boundaries:** OK. The changes are Tailwind classes only, with no BFF, session, Zod or schema effect.
- **Security:** OK. No route, cookie, token or logging change.
- **Contract:** OK. No api call or vector set is involved.
- **Design (web):** OK apart from F7. The AC-6 exception covers the visible change at 360–639 px against `foundations/app-shell.html` and the base build. No strings change.
- **Conventions:** OK. No new breakpoint or token. `px-0` / `sm:px-2` is a component-local class (09-styles).
- **Size and quality:** OK. One extra one-line fix, still a small story, no code in the spec.
- **Risk:** OK. `normal` matches the story.
