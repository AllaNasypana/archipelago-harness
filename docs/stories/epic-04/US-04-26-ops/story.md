---
id: US-04-26-ops
epic: EPIC-04
layer: ops
title: Re-run the keyboard rows of the new Project fields
risk: normal
depends_on: US-04-25-web
brd_refs: [NFR-005, NFR-006, FR-050, FR-051]
epic_refs: [D-04-11, D-04-32, D-04-34, D-04-36]
version: 1
---

# US-04-26-ops — Re-run the keyboard rows of the new Project fields

**As** the owner **I want** the keyboard rows that the Project fields change re-run in real
browsers **so that** NFR-005 still holds for Add, Edit and the filters from Goal Details.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then the rows of Add Contribution (CA),
  Edit Contribution (CE), the Goal Details section (CG) and the Contributions List filters (CL)
  that the Project fields change expect the new order and focus: the Project select of Add, the
  read-only Project of Edit and of Add from Goal Details, the preset Project filter. _(NFR-005,
  FR-050, FR-051, D-04-32, D-04-34)_
- **AC-2** Given those rows, then they are run in Chrome, Firefox and Safari and each result is
  recorded with its evidence under a "Re-run (US-04-26-ops)" section; a row not met names the
  defect. _(NFR-005, D-04-11)_
- **AC-3** Given Add Contribution with the Project select at 320 px, then the dialog has no
  horizontal page scroll and every field is reachable by keyboard; the result is recorded.
  _(NFR-006)_
- **AC-4** Given a defect found, then it is reported as a web story to add by a backlog amend, not
  fixed here; row CA-6 stays with EPIC-11 (D-04-11). _(D-04-11)_

Notes: ops area: the keyboard runbook and a recorded manual pass, as US-04-15-ops (D-04-11
precedent; placement D-04-36, to be confirmed). Runs after the last web story of the amend, so the
folder moves (no visible change) are covered by the same pass.
