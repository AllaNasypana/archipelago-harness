---
artifact_type: specification_review
story: US-04-24-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T16:03:51Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
verdict: PASS
---

# US-04-24-web — Spec review

## Verdict

PASS. Spec v2 fixes both blocking findings of v1, and every claim it makes about the code matches
the files.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | AC-1 and AC-2 now give the exact key sets. Tests → New cases add, for both dialogs, a sorted-key `toEqual` check and a check that the body does not contain "Health Plan". These follow US-04-23-web `index.spec.tsx` l. 787, which I checked. Edit uses `patchBody` (harness l. 155). The Edit body is `{ date, durationMinutes, note, version }` (`use-edit-contribution-form.ts` l. 79). |
| F2 | resolved | AC-4 now gives each dialog its own evidence. Edit cites l. 79 "starts the focus on the Date field" and l. 320 "wraps Tab and Shift+Tab", where Shift+Tab from Date reaches Close. "tabs Close, Date, Hours…" (l. 82) is now cited for Goal Details only. All of these cases exist at the cited lines. |
| F3 | resolved | The `it.each` does start at l. 52 of `contribution-form-fixed.spec.tsx` and the case ends at l. 66. My v1 citation of l. 51 was wrong. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | No findings. | — |

## Checked

- Coverage: OK. The three story ACs map to spec AC-1 to AC-5. C1–C3 and every Spec-checklist item
  are covered: R9 says nothing is extracted and gives the reason, R7 appears in both UI states and
  Out of scope, and the manual checks are in Tests.
- Testability: OK. Each AC can be observed by role and name, or by the sent body. The changed
  expectations sit at the cited lines: fixed l. 52, Edit l. 66 and hook l. 92–104. So do the
  stay-green cases: fixed l. 75/82/101/112, Edit l. 79/320, hook l. 44 and
  `use-edit-contribution-form.spec.tsx` l. 530.
- Context: OK. I checked these quotes against their sources: D-04-32 (`decisions.md`
  l. 476–490), epic §2 (l. 38), CON-AC-23/24 (l. 234–235) and BRD NFR-006 (l. 700–702). Each
  quote matches, and nothing next to them binds the story beyond the packet.
- Faithfulness: OK. Nothing is added beyond D-04-32 items 4–5 and C1–C3. Removing the muted line
  follows C1, and the spec states it as an override of mockups 07 and 10.
- Boundaries: OK. The only code change is in `contribution-form-view/index.tsx` (pattern 08).
  There is no BFF, api, Zod or vector change. The Project box goes before the fixed Goal (l. 105),
  outside the locked `fieldset` (l. 160), as the UI states table says.
- Security: OK. The work is display only: no new read, no cookie or CSRF effect, and nothing is
  logged.
- Contract: OK. The save bodies match US-04-23-web spec v3. The label key
  `contributions.form.project` is reused.
- Design (web): OK. The spec cites the mockups and the D-04-32 override, and covers every UI
  state. `en`/`uk` use the reused key, with no new key (C3). The `.readonly-field` usage follows
  pattern 9. The new group named "Project" does not collide with the harness queries for the
  "Goal" group.
- Conventions: OK. No convention is invented.
- Size and quality: OK. The story is small: one code file plus the test harness helpers.
- Risk: OK. `normal` matches the story.
