---
artifact_type: implementation_report
story: US-06-24-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-21T00:14:37Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-24-ops/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-24-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
feedback:
  - {
      at: 2026-12-21T00:13:34Z,
      from: HUMAN_INPUT,
      comment: 'owner answers to the eight items of the NEEDS_HUMAN envelope, recorded below',
    }
---

# US-06-24-ops — Implementation

## Changes

Runbook `docs/runbooks/keyboard-verification.md` (AC-1 to AC-4): header, §1 scope, §3 notes, P-7, P-9, §5 GD intro, GD-10, CL-8, CL-13 (6), CG-3, CG-7, CG-8, the Re-run table, §6. Unchanged since v1.

## Deviations from the plan

None (manual track; spec v2 followed).

## Green run

- `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`: exit 0 (v1).
- `grep -n "US-06-24-ops" docs/runbooks/keyboard-verification.md`: hits header, §1, Re-run table, §6 (v1).

## Check repairs

None.

## Manual checks

Header: date 2026-12-21; role owner; build `d906d87`; Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2 (proposed by the orchestrator, not objected to); dev-tools Tab stop seen: no (owner, G-Gamma page). Dev-mode localhost. "Owner-confirmed" = owner said "as expected", against the runbook's text. One report covers Chrome, Firefox and Safari-on unless a difference is named; the owner named none.

- **AC-4 Precondition, once: met.** G-Gamma banner as expected ("This goal was archived with it. Restoring the project restores this goal too."), link to the Project, no Restore Goal. G-Both first stood in another, active Project, so the owner rebuilt it in Gamma (Gamma restored, G-Both archived, Gamma archived): banner "This goal and its project are archived. Restore the project “Gamma” first, then restore the goal.", link in the banner, Restore Goal disabled. G-Done: Completed.
- **AC-3 GD (GD-10, GD-11 kept): met.** G-Gamma Tab order: Goals link, Go to the project, Gamma link, View all in Contributions; Enter on Go to the project opens Gamma's Project Details (Archived; G-Both and G-Game Archived). G-Both: Goals, Restore Goal (focus shows; Enter and Space do nothing), Go to the project, Gamma, View all. Rings visible. Owner-confirmed.
- **AC-3 CG (CG-3, CG-8): met except CG-8 Finalized badge (not run).** No Add Contribution on G-Archived, G-Game, G-Done, G-Both; in their Contributions section Tab stops only at View all. Badges: G-Done "Completed" (no row actions), G-Game and G-Both "Goal and project archived", G-Archived "Goal archived". G-Rows: owner-confirmed.
- **AC-3 CG-7, en/uk at 320, 360, 640 px, G-Game and G-Both: met.** No horizontal scroll; badge inside the Date cell.
- **AC-3 CL (CL-13 (6)): met.** uk badge "Ціль і проєкт в архіві" verbatim. Contributions page after Enter on View all (G-Game), uk: Project "Gamma (архівний)", Goal "G-Game (архівна)", one row, that badge, "Відновити проєкт". The owner confirmed the en labels "Gamma (archived)", "G-Game (archived)".
- **AC-2 CL-8 A (before the restores): met.** From Dec 14, 2026 to Dec 20, 2026: G-Archived "Goal archived" with Restore Goal; G-Done "Completed"; G-Game and G-Both "Goal and project archived" with Restore Project; G-Rows rows with Edit and Delete.
- **AC-2 CL-8 B (three restores): met.** Owner-confirmed, no dialog. Focus after each restore: the page title. G-Both after Restore Project: "Goal archived". All states returned.
- **AC-1 P-7 / P-9 through CL-8: met.** Gamma's Archive Project dialog: "1 goal". Everything returned (the two final banners and the Reopen of G-Done are not itemised).
- **AC-4 Safari-default: n/a.** Smoke rows only (D-03-09 (2)); none is a smoke row.

Not met list: none. Not run list: CG-8 Finalized (W5) badge and the badge order, all columns, not stated; the owner can run it. Also not stated: busy button focus and toast in CL-8.

## Left for the human

Optional: CG-8 Finalized (W5) badge.

## Notes for review

Runbook text follows spec "Row texts" literally. On G-Done the owner first wrote the project was archived, then that G-Done is in Alpha; Alpha's state is not stated, the badge "Completed" is. The owner at first reported no badge on G-Done's list, then corrected it with a screenshot (badge "Completed" present).
