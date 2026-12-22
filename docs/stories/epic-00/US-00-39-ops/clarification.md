---
artifact_type: clarification
story: US-00-39-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-22T15:00:41Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-39-ops/story.md, version: 2 }
---

# US-00-39-ops — Clarification

## Questions

### Q1 [verification] — Evidence for AC-1

- **Status:** answered
- **Question:** Is the `.last-run.json` that an earlier `test:browser` run left enough for AC-1, or
  must a new browser run be made for the evidence?
- **Why it matters:** a new run needs the database, the api, the web server and the browsers, and
  creates test users; the ignore rule does not depend on which run wrote the file.
- **Recommended:** the existing file is enough; a new run only if the file is gone by then
  (context R1 already shows that a real run's file fails the check).
- **Answer:** "Наявний файл (рекомендую)"
- **Decision:** AC-1 is checked against the `.last-run.json` already in `apps/web/test-results/`;
  `test:browser` is run again only if the file is gone when the check is made.

### Q2 [process] — Commit trailers

- **Status:** answered
- **Question:** Does the story commit carry `Story: US-00-38-ops` and `Defect: escaped`, with no
  `Missed-by`?
- **Why it matters:** the story leaves the confirmation to the backlog gate, and the gate comment
  did not mention it (context R7); the trailers decide whether `harness-report` counts this as an
  escaped defect of US-00-38-ops.
- **Recommended:** yes: AGENTS.md §8 asks for them when a commit fixes a defect of an accepted
  story, and US-00-38-ops added the tool that writes the files.
- **Answer:** "Так (рекомендую)"
- **Decision:** the story commit carries `Story: US-00-38-ops` and `Defect: escaped`, no
  `Missed-by`.

## Decisions

- C1 (Q1): the existing `apps/web/test-results/.last-run.json` is the evidence of AC-1; a new
  browser run only if the file is gone.
- C2 (Q2): commit trailers `Story: US-00-38-ops`, `Defect: escaped`; no `Missed-by`.

## Assumptions

- None.

## Out of scope

- The globs of `format` and `format:check` in the root `package.json`, `apps/web/.gitignore`,
  `apps/web/playwright.config.ts` and `.github/workflows/ci.yml`: unchanged.
- An automated test of `.prettierignore` (context R4).

## Needs an ADR

- None.

## Spec checklist

- The one file changed, root `.prettierignore`: the two patterns `apps/web/test-results/` and
  `apps/web/playwright-report/`, with a `#` reason line as the file's other entries have.
- Verification as command checks, exit code and named file as evidence: AC-1 on the existing
  `.last-run.json` (C1), with the red run before the change; AC-2 and AC-3 with planted files.
- Planted files removed before the stage ends, the git-ignored `playwright-report/` folder too
  (context R5).
- No environment, CI or deployment effect; rollback is reverting the two lines.
- Commit trailers (C2).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 Given changed to: "Given `apps/web/test-results/.last-run.json` left by a `test:browser`
  run (the existing file; a new run only if it is gone)".
- Notes, "A fix of an accepted story": the last sentence changed to "The owner confirmed them at
  CLARIFICATION (Q2)."
