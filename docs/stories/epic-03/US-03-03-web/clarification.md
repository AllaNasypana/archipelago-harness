---
artifact_type: clarification
story: US-03-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T14:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
---

# US-03-03-web — Clarification

## Questions

### Q1 [states] — `projectId` given and no Active Project at all

- **Status:** answered
- **Question:** AC-2 (banner + form) and AC-3 (block instead of form) both apply. What shows?
- **Why it matters:** the banner says "Choose one below" with nothing below; one test and one render branch.
- **Recommended:** the AC-3 block only, no banner: the block already explains why no Goal can be created.
- **Answer:** "Block only (Recommended)"
- **Decision:** With no Active Project the AC-3 block shows and no AC-2 banner, whatever `projectId` is.

### Q2 [states] — AC-4 when the refused Project was the last Active one

- **Status:** answered
- **Question:** after removing the archived Project from the list, none is left. Keep the form with an empty select and the error, or swap in the AC-3 block?
- **Why it matters:** AC-3 ("no Active Project → block") and AC-4 ("values are kept") conflict here; swapping loses the typed values.
- **Recommended:** keep the form with the error under Project and the empty select; the values stay (AC-4). The block appears on the next load of the page. No re-read after the refusal.
- **Answer:** "Keep the form (Recommended)"
- **Decision:** After a `project_archived` refusal the form stays, even if no Project is left in the select; no re-read; AC-3 applies only to a page load.

### Q3 [states] — Does the AC-2 banner stay after a Project is chosen?

- **Status:** answered
- **Question:** the user reads the banner and picks a Project from the list. Does the banner disappear?
- **Why it matters:** one more piece of client state and a test, or none.
- **Recommended:** it stays until the page is left: a banner reports a lasting state of the page (Foundations Messages), it comes from the server read, and it does not block the form.
- **Answer:** "Banner stays (Recommended)"
- **Decision:** The AC-2 banner is rendered from the server read and stays while the page is open; choosing a Project does not hide it.

## Decisions

- C1 (Q1): no Active Project → the AC-3 block only; the AC-2 banner is not shown, whatever `projectId` is.
- C2 (Q2): a `project_archived` refusal keeps the form (error under Project, the refused Project removed from the select, other values kept) even when the select is left empty; no re-read; the AC-3 block is decided only when the page loads.
- C3 (Q3): the AC-2 banner stays until the page is left; picking a Project does not hide it (no client state for it).

## Assumptions

- None beyond the repository answers R1–R15 in `context.md`, which the human did not veto.

## Out of scope

- The Create Goal button on Project Details (US-03-10-web).
- Re-reading the Project list after a `project_archived` refusal (C2).

## Needs an ADR

- None.

## Spec checklist

- Route `/<locale>/goals/create` with `searchParams.projectId`: read in a Suspense-wrapped part, not awaited in the page (pattern 06); a repeated or empty key handled (R4).
- Eligibility of `projectId` = `id` of one of the Active Projects already read by the gate; no `GET /projects/:id`; not-a-UUID, unknown, archived and foreign give the same banner (R1, GOAL-AC-44, NFR-002).
- Render branches in order: load error (as today) → no Active Project → AC-3 block (C1) → usable `projectId` → preselected form with back link (Project name) and Cancel to `/<locale>/projects/<id>` (R2) → unusable `projectId` → banner (R9, C3) + form with Goals origin (R3) → absent → today's form.
- `CreateGoalForm` / `useCreateGoalForm`: optional new inputs (preselected Project, return target) keeping D-01-09 reuse (R13); unsaved-changes compared with opening values, so a preselected Project is not a change (R8, FR-050).
- AC-4: `project_archived` → error `errors.project_archived` under Project, Project removed from the select and cleared, other values kept, focus on Project, no toast (R7, FR-049, C2); where `fieldErrors.projectId` is built (adapter vs hook) decided in the spec; the US-03-01-web toast test changes on purpose.
- Header and fallback skeleton after the move of the back link (pattern 06).
- New `en` + `uk` keys for banner, block and its action (R9–R11); parity test.
- 320 px: no horizontal scroll for banner, block, long Project name in the back link (R12).
- Tests per ADR-001: queried by role and name; vectors for each `projectId` case.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 appended: "The banner stays while the page is open, also after a Project is chosen." (C3)
- AC-3 appended: "whatever the `projectId`; no banner is shown." (C1)
- AC-4 changed to: "Given a Project archived while the form was open, when I submit, then an error is shown under the Project field, that Project is no longer offered, and my other values are kept — also when no Project is left to choose." (C2, R7)
