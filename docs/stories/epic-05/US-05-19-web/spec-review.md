---
artifact_type: specification_review
story: US-05-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T22:00:38Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

## Verdict

PASS — spec v2 fixes F1: every exit AC-2 names now has a test, and nothing else changed for the
worse.

## Findings

| #   | Severity     | Area         | Spec location                | Finding                                              | Status                              |
| --- | ------------ | ------------ | ---------------------------- | ---------------------------------------------------- | ----------------------------------- |
| F1  | blocking     | Testability  | AC-2; Design → Tests         | Outside click, close control, page exit had no test  | resolved                            |
| F2  | non-blocking | Size         | Open points 1–2              | Shared row-source type name; five hook inputs        | open, for planning or the owner     |
| F3  | non-blocking | Design       | UI states, mockup column     | Mixed panel number and title                         | resolved                            |
| F4  | non-blocking | Faithfulness | Components → reloaded latest | `left` changes a shared util and its doc comment     | resolved (doc comment named)        |

- **F1, resolved.** Design → Tests now has two parts:
  - The new Goal Details integration spec runs an `it.each` over Esc, an outside click and the
    close control with changed values, and Cancel with changed values.
  - The page exits and Stay/Discard name existing tests. All four titles exist verbatim in
    `use-edit-contribution-form.spec.tsx`, describe "leaving the dialog (US-04-07-web AC-6)":
    - l. 550, the `it.each` over Escape / an outside click / the close control;
    - l. 602, Stay/Discard;
    - l. 634, Back;
    - l. 649, reload/tab close.

  The Enter proofs are also real: l. 170 and l. 658. The fix changes nothing next to it.
- **F2, open (non-blocking).** The options are still those of v1:
  - (a) keep `DeleteRowSource` and the five positional inputs;
  - (b) a neutral `LatestRowSource` and one options object.

  Neither changes behavior. Open points leave the choice to planning.
- **F3, resolved.** Every mockup 10 panel is now named by its title.
- **F4, resolved.** The `to-reloaded-latest-row.ts` row says its doc comment follows. US-05-18
  C2 is still kept through `left` → `failed` in `use-delete-contribution-state.ts`.

Cosmetic, not a finding: under Tests → "Import paths", one path breaks across a line
(`contribution-edit-gate/` + `edit-contribution.spec.tsx`).

## Checked

- **Coverage** — OK.
  - Story AC-1…4 → spec AC-1…6; AC-7 guards the list path and the US-05-18 C2 behavior.
  - C1 → AC-6; C2 → Open points (Promote); A1 → reload table (`left` → `under_date`).
  - Every Spec-checklist item is present.
- **Testability** — OK. Every AC maps to a new or a named existing test, the AC-2 exits included
  (F1 resolved). The error and edge cases have their own ACs: AC-4, AC-5, AC-6.
- **Context** — OK, unchanged since v1. Every Source is met or named Out of scope. The quotes
  were verified against their sources in v1:
  - D-05-17;
  - README → EPIC-04 → Edit and From Goal Details;
  - ADR-012 Refusal and Web;
  - BRD FR-050 (D35 bullet).
- **Faithfulness** — OK. Nothing is added beyond the story and its rules. The code claims were
  verified in v1, and v2 changes none of them.
- **Boundaries** — OK.
  - No business rule in the web, no BFF change.
  - The pattern 08 moves are right.
  - The C1 toast is a direct `showErrorToast` (pattern 07).
  - The owners nest Edit → Delete → view.
- **Security** — OK. No new handler, cookie or token path.
- **Contract** — OK. The PATCH, `goal_completed` (in the D-05-26 order) and `goal.completed` are in
  US-05-14-api AC-1, AC-3 and AC-5. No mirrored field.
- **Design (web)** — OK.
  - Every mockup 10 panel is mapped by title; "Completed goal" is superseded by D-05-16.
  - Every state has its text, and `en`/`uk` are given for the three reused keys.
  - The 320 px check is deferred to US-05-20-ops.
- **Conventions** — OK. Follows ADR-012, ADR-016 and ADR-019; nothing new.
- **Size and quality** — small, single layer. F2 is non-blocking.
- **Risk** — OK. `normal` matches the story.
