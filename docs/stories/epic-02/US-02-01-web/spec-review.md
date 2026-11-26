---
artifact_type: specification_review
story: US-02-01-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-26T17:05:46Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-01-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-02-01-web — Specification review

## Verdict

PASS: spec v4 applies the HUMAN_ACCEPTANCE comment H2 (one column, no illustration, form in `.card`, `max-w-3xl`, `numeric` counter, M1 rewritten) everywhere it matters. It uses only existing classes and tokens and keeps every earlier decision and contract. Two non-blocking points remain.

## Previous findings (v3)

| #   | Status     | Note                                                                                                                                                                                           |
| --- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F12 | resolved   | H2 removes the illustration, so the spec again agrees with story AC-1 and clarification C3 / Out of scope.                                                                                     |
| F13 | still open | The Textarea line still lists `w-full px-3 text-sm` (already in `fieldSurface`) and leaves out the focus top-padding give-back. The built `textarea.tsx` has it. Non-blocking; carried as F14. |

## Findings

| #   | Severity     | Area         | Spec location                             | Finding                                                                                                                                                                                                                                            | Fix                                                                                                                                                                         |
| --- | ------------ | ------------ | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F14 | non-blocking | Design (§9a) | Components → `components/ui/textarea.tsx` | Same as F13: the spec repeats classes that `fieldSurface` already holds and does not name the `focus-visible` top-padding give-back that keeps text still on focus (§9a no layout shift).                                                          | Next revision, or let the plan/tests carry it: own classes `min-h-24 resize-y py-2` plus the focus give-back, asserted in `textarea.spec`.                                  |
| F15 | non-blocking | Design (§9)  | Design → `theme.spec.ts` rows             | After H2 every error text and the counter sit on `card`, not on the canvas. The `destructive`/`background` row now asserts a pair this page no longer uses. The spec says "H2 adds or removes none". The row is harmless but no longer has a user. | The plan may drop the `destructive`/`background` row, or the spec can say why it stays. `muted-foreground`/`background` stays, because the subtitle is still on the canvas. |

## Checked

- **Coverage:** OK.
  - Story AC-1…5 map to spec AC-1…5. AC-6 comes from R3/R4 and AC-7 from R17/A1.
  - C1–C6, A1, D-02-13 and every Spec-checklist item are present.
  - All six H2 parts are traced in Feedback addressed and in the body: AC-1, Route, Components (deleted files), Design → Layout, Counter, and M1.
- **Testability:** OK.
  - Every AC can be tested alone.
  - The things jsdom cannot see are in M1, which has steps and evidence: one column at every width, a card at most 48rem wide and centred, and `scrollWidth` at 360 px.
  - The counter's `numeric text-right` is asserted in the form tests.
- **Context:** OK. I opened these sources:
  - D-02-13 (`decisions.md`) matches the packet.
  - Epic §10 row 02 matches. The corrections line continues with "light Grafana-inspired system", which agrees with NFR-007, so there is no context_gap.
  - NFR-006 matches, and D9 adds only "no horizontal page scroll", which the spec meets.
  - ADR-016 §6 matches.
- **Faithfulness:** OK. H2 is a human comment and removes, rather than adds, scope. No new requirement.
- **Boundaries:** OK.
  - The page only composes static markup and `CreateProjectForm` (§8).
  - `.card` lives in the page, so the reusable form stays surface-free (C2, D-01-09).
  - The illustration export is removed from `index.ts`.
  - The BFF, adapter, `lib` and import rules are unchanged from v3.
- **Security:** OK, unchanged. The route is `withSameOrigin`, the body is rebuilt from parsed fields, `workspaceId` is stripped, the token stays server-side, nothing is logged, and `session_*` triggers a full-page redirect (§13).
- **Contract:** OK. It matches the US-02-01-api spec: the endpoint, fields, `400` codes, `401 session_*`, `409 project_name_taken` and the `201` body. `storedNameVectors` and `descriptionVectors` are used with `stored`.
- **Design (web):** OK apart from F14 and F15.
  - `.card` (`components.css`, `p-5`) exists, and a utility `p-6 sm:p-8` overrides it.
  - `.numeric` exists.
  - The shell `<main>` has no width cap, so `max-w-3xl` is the only one.
  - Form text and the `field-focus` border now sit on white `card` (`accent-bright`/`card` is asserted).
  - Every state of epic §10 row 02 and Success are specified. Content area only (D17). No new string, and `en`/`uk` stay paired.
  - The cited Next docs paths exist.
- **Conventions:** OK. No new token, class or convention, and the counter stays ungrouped (C5, §10).
- **Size and quality:** OK. H2 removes one component and adds none.
- **Risk:** `normal` matches the story.
