---
artifact_type: specification_review
story: US-00-38-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-21T22:03:19Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
verdict: PASS
---

# US-00-38-ops — Specification review

## Verdict

PASS — spec v2 fixes F1–F3 without disturbing the rest; no blocking finding remains.

## Previous findings (v1)

| #   | Status                    | Check in spec v2                                                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved                  | The stray fragment is gone; Helper ends with "`signUp` is a plain exported function, not a Playwright fixture".                                                                                                                                                                                                                                                |
| F2  | resolved                  | Step 3 counts five elements with exact text `ruleMet` inside the list named `checklistLabel`. Verified: `password-checklist/index.tsx` renders `<ul aria-label={checklistLabel}>` with one sr-only span per rule reading `ruleMet` / `ruleNotMet` ("met" / "not met"), so an exact match is 5 only after `useWatch` re-renders the list, i.e. after hydration. |
| F3  | resolved                  | V1 and V8 capture stdout/stderr outside the repository (`tee`, `pipefail`) and grep for `Aa1!` and `__Host-session`, expected count `0`; both rows trace AC-3. `SESSION_COOKIE = '__Host-session'` confirmed in `lib/auth/constants.ts`.                                                                                                                       |
| F4  | still open (non-blocking) | Unchanged by design (`retries: 0`, `reporter: 'list'`); for the owner at `HUMAN_SPEC_APPROVAL`.                                                                                                                                                                                                                                                                |

## Findings

| #   | Severity     | Area   | Spec location                 | Finding                                                                                                     | Fix                                                          |
| --- | ------------ | ------ | ----------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| F4  | non-blocking | Design | Config: `retries`, `reporter` | Not from a decision; both reasonable (no retry hides flakiness; no HTML report written, which supports C1). | None needed; the owner may confirm at `HUMAN_SPEC_APPROVAL`. |

## Checked

- Coverage: OK — story AC-1..4 → spec AC-1..6 (mapping line present); C1–C6 and every Spec-checklist item covered.
- Testability: OK — F2 fixed; the hydration guard is now observable and unambiguous.
- Tests (ops → Verification): OK — F3 fixed; V1–V9 name a command and evidence for each AC.
- Context: OK — unchanged since v1 (ADR-021 Decisions 1–4 and Answers, NFR-004, NFR-005, NFR-006, D-06-39 confirmed against source then).
- Faithfulness: OK — v2 adds only the exact-match guard and the output capture, both serving AC-3 / C1.
- Boundaries: OK — no `app`/`bff` writes, no file under `apps/*/src`.
- Security: OK — no `storageState`, trace/video/screenshot off, terminal output and output folders checked for the password suffix and cookie name; the Open point on `test-results/` error context ends in a config option or `BLOCKED`.
- Contract: n/a.
- Ops: OK — names only, exact pin from the lockfile, Failure table, Rollback, a V row per AC.
- Conventions: OK — promotion left to `HUMAN_ACCEPTANCE`.
- Size and quality: OK — F1 fixed; no copied rule text.
- Risk: OK — `normal` matches `story.md`.
