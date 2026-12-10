---
artifact_type: specification_review
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T19:10:34Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
verdict: PASS
---

# US-04-13-web — Spec review

## Verdict

PASS. Every story AC, clarification decision C1–C7 and Spec-checklist item is in the spec as a testable AC. The design follows patterns 03, 07, 08, 09, 10, 10a and 11. The four findings below do not block.

## Findings

| #   | Severity     | Area         | Spec location                         | Finding                                                                                                                                                                                                                                                                                                                                                      | Fix                                                                                                                                                                         |
| --- | ------------ | ------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Faithfulness | AC-4, Open points (A1)                | After `stale_write`, if another tab moved the entry outside the list's current filters, the toast says "This contribution was deleted somewhere else". That is false. A move out of the shown week is the cross-week edit this story supports, so this case is not rare. The owner approved C2 with A1 and the clarification left it open to challenge here. | Human: confirm A1 at `HUMAN_ACCEPTANCE`, or send it back for new copy or behaviour (`clarification_gap`). The spec needs no change if A1 stands.                            |
| F2  | non-blocking | Faithfulness | AC-3, third bullet                    | "Leaving the page asks no question either" goes past C3, which names only Close, Esc, an outside click and the close control. It follows from the one guard flag (`hasChanges && !isLocked`) and from C3's reason: the changes cannot be saved. FR-050 is not met literally for this exit.                                                                   | Human: confirm along with F1. Otherwise keep it as written.                                                                                                                 |
| F3  | non-blocking | Testability  | AC-6, first clause                    | The day-total warning is not in Edit until US-04-18-web adds it, so this story cannot test where it sits.                                                                                                                                                                                                                                                    | Plan: test the order of the notices that exist (cross-week line, then one banner; locked replaces all), and leave the day-total position to US-04-18-web.                   |
| F4  | non-blocking | Testability  | Components → `useCrossWeekLine`, AC-1 | The `storedDate` input is not tied to the current row. After an AC-2 reload the entry's week is the fresh row's, so comparing against the opening row's date would show or hide the line wrongly.                                                                                                                                                            | Plan: pass the current row's date (the reload hook's row) and add a hook or component case: stale reload with a moved date, then the line is computed against the new week. |

## Checked

- **Coverage:** OK. Story AC-1–4 map to spec AC-1–4. C1 maps to AC-3/AC-5, C2 to AC-2, C3 to AC-3, C4 to AC-4 + Strings, C5 to AC-3/4, C6 to AC-6, C7 to AC-3/4. A1 is in AC-4/AC-5. Every Spec-checklist item is in the spec.
- **Testability:** OK, with F3 and F4. The error and edge paths each have their own AC: unchanged re-read, both C1 branches, filtered-out row.
- **Context:** OK. Each quote under Sources is met or named under Out of scope. I verified these sources and found no adjacent binding rule the packet misses:
  - D-04-30 and D-04-03 (`decisions.md`)
  - design README → EPIC-04 → Edit, and the neighbouring Refused dates / Delete / Restricted rows
  - ADR-012 → Web
  - EPIC-04 CON-AC-32
- **Faithfulness:** OK, with F1 and F2.
  - Same `version` after the re-read: the spec shows the save-failed banner instead of pattern 07's `errors.unexpected` toast. D-04-27 (no toast in an open dialog) and C2's caller hook justify it. `useStaleEdit`'s default stays, so Edit Goal and Edit Project are unchanged.
  - "Every close blocked" while the re-read runs matches `FormDialog isBusy` (pattern 03).
- **Boundaries:**
  - OK. The weeks come from the api (ADR-014, ADR-020). The BFF `GET` uses `bffErrorResponse`, writes no cookie and has no `withSameOrigin` (patterns 07, 11).
  - The week read never redirects (pattern 07, D-04-28 exception). File roles follow pattern 08. The one shared-hook change is in `src/hooks` with unchanged defaults.
  - The re-read source exists: `contributionListQueryKey(filters)` is an `infiniteQueryOptions` key, and the filters are parsed from the URL in the same `(list)` layout.
  - The Next.js route guide path cited in the spec exists.
- **Security:** OK. A read-only GET with no session effect. The `session_*` code reaches the client as `401 { code }`. No tokens, no logging.
- **Contract:** OK.
  - `PATCH` codes match US-04-07-api → Errors. The adapter keeps `code` for date refusals, so the outcome can branch on `week_finalized`.
  - `GET /weeks/of` comes from US-04-02-api, not the dependency spec. It is verified in the generated client (`GetWeekOfDateData`, used by the delivered `lib/api/get-week-of.ts`).
  - No field is newly mirrored, so no new vector set.
- **Design (web):**
  - OK. The en/uk copy matches mockup 10 (Cross-week, Changed elsewhere, No longer editable). `form.close` exists. `errors.contribution_not_found` comes from C4.
  - The deviation from the mockup's close control is stated (C3). Tokens are existing ones. The `.notice-line` move follows pattern 09.
  - `DatePicker` accepts button props, so a native `disabled` needs no new prop.
  - Focus falls back to the page title when the opener is gone (`restoreFocus`), as AC-3 needs.
- **Conventions:** OK. No new convention. ADR-012, 014, 016 and 020 are applied.
- **Size and quality:** OK. One dialog, one read route, one shared-hook option. No code beyond signatures.
- **Risk:** OK. The orchestrator passed `normal` and the spec keeps it with a reason that holds: the only new route is a read that never changes the session.

## For the human

- **F1, F2:** confirm the two edge behaviours at acceptance, or reject with the new rule.
- **Manual check (spec → Accessibility):** a keyboard pass and a 320 px check of the cross-week, stale and locked states. It stays manual (R10).
