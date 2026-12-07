---
artifact_type: clarification
story: US-03-15-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-07T10:15:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
---

# US-03-15-ops — Clarification

## Questions

### Q1 [verification] — Do GF-7 and GL-4 carry the US-00-21-web manual steps

- **Status:** answered
- **Question:** US-00-21-web's manual check ("re-run by US-03-15-ops GF-7, GL-4") has three
  steps: (1) Enter, Shift+Enter, Alt+Enter and a held Enter; (2) choosing an option with Enter in
  the open list does not reopen it; (3) Ctrl/Cmd+Enter on the Create Goal select submits. Do GF-7
  and GL-4 carry all of these, or only the plain Enter the story ACs name?
- **Why it matters:** That check stayed `not met` (no instrumented evidence); this pass is the only
  real-browser evidence for D-03-37 / D-03-40, and the open point on step 2 (Firefox unproven) is
  decided only here. It changes the GF-7 / GL-4 action and expected text and the observations asked.
- **Recommended:** Yes, all three. GF-7 gets steps 1–3, GL-4 steps 1 and 2. Each records in words,
  per browser, whether the list opened. A reopen in step 2 is `not met`, layer `web` (R9).
- **Answer:** "All steps (Recommended)"
- **Decision:** C1: GF-7 carries US-00-21-web manual steps 1–3 (Enter / Shift+Enter / Alt+Enter / held Enter; Enter choosing in the open list does not reopen it; Ctrl/Cmd+Enter on the select submits); GL-4 carries steps 1–2. Each column records in words whether the list opened; a submit on Enter or a reopen is `not met`, layer `web`.

### Q2 [environments] — Reuse the 2026-12-04 data or re-seed

- **Status:** answered
- **Question:** Does the pass reuse the local data of the 2026-12-04 pass, or re-run S-1 and
  P-1…P-7 on fresh data?
- **Why it matters:** GP-2 needs Delta with no Goals; a Ctrl/Cmd+Enter submit creates a Goal, and
  Goal names are unique per Project, so a reused `Run-<browser>-<n>` name answers "name taken".
- **Recommended:** Reuse if a quick check shows the P-row states still hold, otherwise re-run S-1
  and P-1…P-7. Submits use a new pattern `Rerun-<browser>-<n>` in Alpha, never in Delta or Gamma.
- **Answer:** "Reuse if still valid (Recommended)"
- **Decision:** C2: Reuse the 2026-12-04 local data after a quick check that the P-row states hold; otherwise re-run S-1 and P-1…P-7. Submits of this pass are named `Rerun-<browser>-<n>`, in Alpha only.

### Q3 [scope] — Re-run any row beyond the seven

- **Status:** answered
- **Question:** Beyond GF-1, GF-2, GF-3, GF-7, GF-11, GP-2, GL-4, should any other row be re-run
  (GF-13, GF-6 / GF-10 from a Project — expected text unchanged)?
- **Why it matters:** infra/AGENTS.md re-runs every row a fix _changed_; an unchanged row keeps its
  result (AC-3).
- **Recommended:** No. Exactly the seven rows plus GF-1 in Safari-default.
- **Answer:** "Only the seven (Recommended)"
- **Decision:** C3: Re-run exactly GF-1, GF-2, GF-3, GF-7, GF-11, GP-2, GL-4 plus GF-1 in default Safari; every other row keeps its earlier result, named in the results.

### Q4 [manual] — A row for the D-03-38 select after `409 project_archived`

- **Status:** answered
- **Question:** After `409 project_archived` the locked text becomes a focused Project select. Does
  this pass add a row for it?
- **Why it matters:** Producing it means archiving Delta in a second tab mid-form, then restoring
  Delta for GP-2. No story AC names it.
- **Recommended:** No new row: same `Select` primitive GF-7 checks; focus landing is covered by
  US-03-14-web specs (AC-4).
- **Answer:** "No new row (Recommended)"
- **Decision:** C4: No runbook row for the D-03-38 select after `409 project_archived`.

## Decisions

- C1 (Q1): GF-7 carries US-00-21-web manual steps 1–3, GL-4 steps 1–2; the list opening is recorded in words per column; a submit on Enter or a reopen is `not met`, layer `web`.
- C2 (Q2): Reuse the 2026-12-04 data if its P-row states hold, else S-1 and P-1…P-7; submits named `Rerun-<browser>-<n>` in Alpha.
- C3 (Q3): Re-run only GF-1, GF-2, GF-3, GF-7, GF-11, GP-2, GL-4 (+ GF-1 in default Safari).
- C4 (Q4): No row for the D-03-38 select after `409 project_archived`.
- D-03-40 (context Drift): in Safari Enter on a closed select keeps the list closed — `met`; only Chrome and Firefox open it. Applied to AC-1 and AC-2.

## Assumptions

- A1: Repository answers R1–R15 in context.md stand; the owner did not veto any.

## Out of scope

- Fixing any `not met` (becomes a web story by backlog amend, AC-4).
- A row for the D-03-38 select after `409 project_archived` (C4).
- Re-running GF-6, GF-10, GF-13 or any row whose expected text is unchanged (C3).
- Load More rows (US-03-16-web / US-03-17-web acceptance) and the future non-native `Select` (R14).
- `docs/design/README.md` drift (D-03-36, D-03-37/40 promotes): orchestrator / owner before EPIC_REVIEW; stories never write `docs/design/`.

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` only (Rules line + D-03-36/37/40; §1 scope paragraph; rows GF-1, GF-2, GF-3, GF-7, GF-11, GL-4, GP-2; new "Re-run (US-03-15-ops)" section after the US-03-13-ops one; §6 template group lines), plus the results in this story's `implementation.md`.
- New expected text per row (R1, R3–R9, R12) with marks kept; GF-3 cites `create-goal-form.spec.tsx`.
- GF-7 / GL-4 steps from C1, with per-browser expectations: Chrome / Firefox open on Enter, Safari stays closed (Space / arrows open it); reopen / submit on Enter → `not met`, `web`.
- Columns: Chrome, Firefox, Safari-on run the changed rows; Safari-default runs GF-1 only, the rest `n/a` (R10).
- Data and names (C2); environment (R15): dev server over HTTPS, macOS, `en`, 100%.
- Results header and recording by exception (D-03-09 (3), (4)); kept rows named with "US-03-13-ops, 2026-12-04" (EPIC-02 rows "US-00-18-ops, 2026-12-02"); F-6 and GL-5 Windows `not run` stay.
- `not met` handling (AC-4, R13). Rollback: revert the runbook edit.

## Story changes

- Front matter: `epic_refs` adds D-03-40; `version: 2`.
- AC-1 changed to: Given `docs/runbooks/keyboard-verification.md`, then GF-1 expects, from a Project, the Project as text with no Tab stop; GP-2 expects Create Goal opened with Delta locked as text; GF-7 (Create from the Goals List) expects Enter, Shift+Enter, Alt+Enter and a held Enter on the closed Project select not to submit the form and to keep the focus — the list opens in Chrome and Firefox and stays closed in Safari, where Space and Arrow keys open it — Enter choosing an option in the open list closes it without reopening it, and Ctrl/Cmd+Enter on the select submits; a submit on Enter or a reopen is `not met`, layer `web`. _(D-03-36, D-03-37, D-03-40, NFR-005, FR-051)_
- AC-2: GL-4's parenthesis changed to: (Enter, Shift+Enter, Alt+Enter and a held Enter on a closed filter select open its list in Chrome and Firefox and keep it closed in Safari, nothing changes; Enter choosing an option in the open list changes the filter, closes the list and does not reopen it). Refs add D-03-40.
- Notes: the last sentence ("If US-00-21-web ends with a non-native listbox…") changed to: US-00-21-web kept a native select (D-03-40), so GL-5 keeps its result.
