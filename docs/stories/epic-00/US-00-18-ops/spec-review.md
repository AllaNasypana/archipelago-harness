---
artifact_type: specification_review
story: US-00-18-ops
layer: ops
version: 6
status: APPROVED
updated_at: 2026-12-02T08:43:26Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/clarification.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
verdict: PASS
---

# US-00-18-ops — Specification review

## Verdict

PASS. Spec v6 marks every row by the D-03-09 (6) criterion and covers story v4 AC-1…AC-5,
D-03-09 (1)–(7) and D-03-10. No blocking finding remains.

## Previous findings (v5)

- F1 (blocking): resolved. Marks now states the D-03-09 (6) criterion first and lists every row's
  mark. F-10, T-4, V-2, M-13, M-7, M-12 and T-5 are now `B`.
- F2: resolved. D-7c expects the focus on the EN / УКР toggle (D-03-10).
- F3: resolved. Steps 1 says the implementor enters no result.
- F4: resolved. N-6 is `B`, the same as D-2.
- F5: resolved. S-4 has a note on Firefox and macOS Keyboard navigation, and the state is not
  recorded.
- F6: resolved. `met except <IDs>` is allowed only when each listed ID is on an exception list.

## Findings

| #   | Severity     | Area        | Spec location        | Finding                                                                                                                         | Fix                                                                                                                          |
| --- | ------------ | ----------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Marks; Smoke rows    | D-3 is a smoke row but is marked `C`. A reader could take the `C` rule ("may be `n/a`") to cover Safari-default as well.        | One clause: a smoke row runs in Safari-default whatever its mark.                                                            |
| F2  | non-blocking | Testability | Open points O1; D-6b | "a landing elsewhere is `not met`, judged by the web owner" leaves the owner unsure whether to enter `not met` during the pass. | The owner records `not met` (layer `web`) when the focus is not on the page title. The web story judges the fix (AC-5 path). |

## Checked

- **Coverage:** OK. The spec covers:
  - story v4 AC-1…AC-5;
  - every line of the Q10 Spec checklist: the smoke rows, the header, results by exception,
    `n/a`, the marks, and the three added rows F-10/F-11, F-12/T-6/V-3;
  - C1–C3 and A1;
  - R5 (T-1 order as built), R7 ("visual order") and F-7 `n/a`.

  The checklist lines that Q10 superseded are dropped, as Q10 says.

- **Testability:** F1, F2. The six smoke rows match D-03-09 (2) one to one: T-1, V-1, M-10, F-1,
  D-2, D-3. M-4, M-5, M-9 and D-7c now state the D-03-10 landing as an expected result.
- **Context:** OK. I re-opened BRD NFR-005 "Keyboard operation (D38, D39)", FR-045 (D38) and FR-050
  "closes or reloads the tab", plus decisions.md D-03-09 (1)–(7) and D-03-10. Each matches the
  packet word for word. The adjacent Promote blocks act at HUMAN_ACCEPTANCE and do not bind the
  spec. No context gap.
- **Faithfulness:** OK.
  - The marks follow D-03-09 (6). F-8 (key repeat), T-2 and N-3 (accessibility panel) and D-7b
    (Back) are `B`.
  - Nothing is added beyond D-03-09 and the story.
  - O3 names the drift from the infra/AGENTS.md vocabulary.
- **Boundaries:** OK. Nothing under `apps/`, `packages/`, Prisma or `.env` changes, and a
  `git diff --name-only` check proves it.
- **Security:** OK. Only the role is recorded: no credential, email, session value or hostname
  (root §7, infra Runbooks).
- **Contract:** OK.
  - US-00-16-web hands Safari and Firefox to this story; C1 keeps the pass keyboard only.
  - All 16 cited covering specs exist under `apps/web/src`.
- **Ops:** OK.
  - No secret and no permission.
  - Exact browser versions are recorded (D-03-09 (3)).
  - Failure path: S-1 or P-1 fails → dependent rows are `not run`; a browser that is wholly
    `not run` blocks acceptance.
  - Rollback is a Git revert.
  - Every AC has a proof row.
  - Nothing that root §7 or §9 reserves for a separate review is done.
- **Conventions:** OK. `n/a` and the group-line evidence are owner decisions (D-03-09), promoted
  at HUMAN_ACCEPTANCE (O3, R10).
- **Size and quality:** OK. One runbook and one empty template, with no code. The draft rows are
  changed by delta, not copied.
- **Risk:** OK. `normal`, the same as the story.
