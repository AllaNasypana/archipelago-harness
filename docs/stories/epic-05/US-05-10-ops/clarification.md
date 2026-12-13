---
artifact_type: clarification
story: US-05-10-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-13T17:58:40Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-10-ops/story.md, version: 2 }
---

# US-05-10-ops — Clarification

## Questions

### Q1 [verification] — The moved same-value hint (fix `c0bbf48`)

- **Status:** answered
- **Question:** Should PR-11 (and PR-10, where the hint comes and goes at 70) also expect that the
  form does not shift when the hint appears or goes, and PR-23 that the hint at 320 px, in `uk`
  too, fits its room and covers neither the Note nor any control?
- **Why it matters:** the re-run rule covers every row a fix changed since the last pass; no AC or
  spec states this behavior, so the runbook may add it only with the owner's yes.
- **Recommended:** yes to both, as observations in words; an overlap is `not met`, layer `web`.
- **Answer:** "Так, обидва (Recommended)"
- **Decision:** PR-10 and PR-11 expect that nothing in the form shifts when the same-value hint
  appears or goes; PR-23 expects that the hint at 320 px, in `en` and `uk`, fits its reserved room
  and covers neither the Note nor any control. An overlap or a shift is `not met`, layer `web`.

### Q2 [verification] — How the new comparison row (PR-24) is built

- **Status:** answered
- **Question:** Mark `B`, 1280 px, G-Progress at 70: default as the dialog opens; type 0, 26, 50,
  67, 100 into the field, then Cancel (nothing saved); focused by Shift+Tab back to the slider;
  disabled observed during PR-17 (stale) and PR-19 (locked) and named on this row's line?
- **Why it matters:** the row needs exact steps and must not add Events or a third stale/locked
  setup.
- **Recommended:** as asked; it reuses PR-17 and PR-19 and saves nothing.
- **Answer:** "Так, як описано (Recommended)"
- **Decision:** PR-24 is built as asked; columns Chrome, Firefox, Safari-on; Safari-default `n/a`.

### Q3 [scope] — More rows than the seven of AC-1

- **Status:** answered
- **Question:** Should PR-2, PR-4, PR-12, PR-13, PR-14 or PR-20 (2) also be re-run?
- **Why it matters:** each extra row costs a run in three browsers; PR-4 needs the `-2` G-Empty
  Goals.
- **Recommended:** no; US-05-09-web changed no behavior, and the new row covers 100 and the
  focused look. They keep their US-05-07-ops results.
- **Answer:** "Ні, лише сім + PR-24 (Recommended)"
- **Decision:** the pass re-runs PR-8, PR-9, PR-10, PR-11, PR-17, PR-19, PR-23 and the new PR-24
  only; every other row keeps its earlier result.

## Decisions

- C1 (Q1): the re-run also checks the same-value hint moved by `c0bbf48`: no shift in PR-10 and
  PR-11, and at 320 px in `en` and `uk` (PR-23) it fits its room and covers nothing.
- C2 (Q2): PR-24 — mark `B`, 1280 px, G-Progress at 70. Default as the dialog opens; type 0, 26,
  50, 67, 100 into the field, then Cancel (Discard Changes if asked), nothing saved; focused by
  Shift+Tab back to the slider; disabled observed during PR-17 and PR-19 and named on PR-24's
  line. Expected: the D-05-13 look; each column says in words what it shows and whether it matches
  Chrome. Columns Chrome, Firefox, Safari-on; Safari-default `n/a`.
- C3 (Q3): eight rows only — PR-8, PR-9, PR-10, PR-11, PR-17, PR-19, PR-23, PR-24.

## Assumptions

- A1: the build of the pass is `c0bbf48` or later (context.md → Existing code).

## Out of scope

- Re-running PR-2, PR-4, PR-12, PR-13, PR-14, PR-20 (2): they keep their US-05-07-ops results.
- Fixing a defect found, the hint's layout included: it becomes a story by backlog amend (AC-4).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` (header, §1 scope paragraph, §4, PR rows, the
  new PR-24, Re-run table, §6 paragraph) and `implementation.md`; no app code.
- The restated expected text of PR-8, PR-9, PR-10 (Page Up / Page Down, the fill follows, no shift
  with the hint), PR-11 (no shift), PR-17, PR-19, PR-23 (the bar spans the slider; the hint fits
  at 320 px in `en` and `uk`), and PR-24 with its exact steps (C2).
- Mapping of every deferred check of US-05-09-web and the earlier web stories to a row
  (context.md R1, R8).
- Browsers and columns: Chrome, Firefox, Safari-on; PR-8 and PR-9 also in default Safari with the
  key that reached the slider; evidence in words, no screenshot.
- Recording: "Re-run (US-05-10-ops)" by exception, kept results named, D-2 closed or still
  `not met`; defects as `not met` with a layer; a Firefox Ctrl+Enter miss stays F-6.

## Story changes

- AC-1, after "expect the focus ring on the slider and the D-05-13 look" add: "PR-10 and PR-11
  also expect that the form does not shift when the same-value hint appears or goes (fix
  `c0bbf48`)".
- AC-3 changed to: Given the dialog at 320 px in `en` and `uk` (PR-23), then the restyled slider
  causes no horizontal page scroll, and the same-value hint fits its reserved room and covers
  neither the Note nor any control. _(NFR-006)_
