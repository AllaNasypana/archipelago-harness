---
artifact_type: specification_review
story: US-03-15-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-06T22:22:34Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
---

# US-03-15-ops — Spec review

## Verdict

PASS. Spec v2 resolves F1: GF-7 and GL-4 now carry US-00-21-web manual steps 1–3 and 1–2 as C1
requires, so each key is pressed on a closed select. What remains is three small wording points
that planning can fix.

## Previous findings (v1)

| #   | Status   | Note                                                                                                                                                                                          |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | Escape after each key, held-Enter "at most once, no reopen", choose "an option other than the shown one", Ctrl+Enter / Cmd+Enter on the focused select in two runs. GL-4 has the same changes |
| F2  | resolved | One rule: re-run only a run whose text changed. GF-1, GF-2 and GF-11 re-run the project run, and the Open point is gone                                                                       |
| F3  | resolved | Runbook edits has a §6 bullet                                                                                                                                                                 |
| F4  | resolved | Failure: a failed data check triggers the re-seed. Only a failed re-seed makes rows `not run`                                                                                                 |

## Findings

| #   | Severity     | Area        | Spec location                         | Finding                                                                                                                                                                                                                               | Fix                                                                                                                                        |
| --- | ------------ | ----------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| F5  | non-blocking | Testability | Verification AC-1                     | The grep checks GF-1 for "no Tab stop", but the GF-1 row text says "not a Tab stop". "The old 'changeable' sentence is gone" also clashes with the new "not changeable" in GF-1 and GP-2, so a plain grep for `changeable` would fail | Make the grep strings match the row texts, and check that "preselected and changeable" is absent, not "changeable"                         |
| F6  | non-blocking | Testability | Row texts → GL-4 (also GF-7 step 1)   | "the URL, the filter and the list do not change" sits next to "Chrome and Firefox open the list", so "list" means both the Goals List and the select's options list                                                                   | Name them differently, for example "the Goals shown" and "the options list"                                                                |
| F7  | non-blocking | Testability | Row texts → GF-7, GL-4 `not met` line | The `not met` cases listed are a submit on Enter, a focus move or a reopen. A list that does not open on Enter in Chrome or Firefox is not named, although US-00-21-web manual step 4 calls any different result a finding            | Add "list not opened on Enter in Chrome / Firefox" as `not met`, layer `web`, or say the list is not exhaustive (vocabulary: "it differs") |

## Checked

- Coverage: OK. Story AC-1…AC-4, C1–C4, the D-03-40 drift and every Spec-checklist item are in the spec (Runbook edits, Row texts, Re-run table, Steps, Results).
- Testability: F5–F7. Every row has an observable expected result per browser. `n/a` reasons are stated (GF-3 is `C`, D-03-09 (6). Safari-default runs smoke rows only, D-03-09 (2)). The manual ACs (AC-3, AC-4) name their steps and evidence.
- Context: I opened `docs/stories/epic-03/decisions.md` D-03-36, D-03-37 (with Promote, Affects, Amended by) and D-03-40, and BRD NFR-005 (forms, browsers) and FR-051 (Ctrl/Cmd+Enter). The packet quotes match their sources. Nothing next to them binds the story beyond the packet: the D-03-37 Promote and the design README drift go to the orchestrator, and the spec lists them Out of scope. FR-016 and GOAL-AC-10 are met by the GF-1 and GP-2 texts.
- Faithfulness: OK. GF-7 goes back to "does not submit" (D-03-37). In Safari the list stays closed and that is `met` (D-03-40). The Project is locked as text (D-03-36). GL-5 is kept (R2). The steps match US-00-21-web "Manual check" 1–3.
- Boundaries: OK. The spec changes only the runbook and this story's files. No `apps/*`, `packages/*`, Prisma, CI or `docs/design/`.
- Security: OK. No secret, credential, hostname or UUID. The P-4 SQL stays local and owner-only.
- Contract: OK. The GF-7 and GL-4 expectations match US-00-21-web AC-1…AC-4 (prevented keys, the `event.repeat` no-reopen, Ctrl/Cmd+Enter falling through to the form handler, F-6 for Firefox).
- Ops: OK. Nothing to pin and no secret values. Rollback is a revert. The Failure path is stated. Each AC has a named check (grep, prettier, the manual evidence in `implementation.md`). Nothing from root §7 or §9 is done.
- Conventions: OK. The spec adds no new convention. `Rerun-<browser>-<n>` follows C2.
- Size and quality: OK. The story is small and docs-only, with no speculative options.
- Risk: `normal` in the spec, the story and the invocation.
