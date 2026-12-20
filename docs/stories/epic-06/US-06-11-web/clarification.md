---
artifact_type: clarification
story: US-06-11-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T10:24:46Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
---

# US-06-11-web — Clarification

## Questions

### Q2 [bff] — Where the Planned total comes from (blocking)

- **Status:** answered
- **Question:** The mockup's Total row shows the Planned total of the compared version, but `VersionAttentionResponseDto` has no `totalPlannedAttention`. How does the web get it?
- **Why it matters:** the web computes no business value; US-06-10-web showed the api's total. Options: (a) the web adds the stored `plannedAttention` of the version's Goals, for display only; (b) a small api story adds `totalPlannedAttention` to the version; (c) no Planned total.
- **Recommended:** (a). It is a sum of stored integers with no rule in it (no rounding, no Needs Review), `planAllocationOf` already sums Planned on the web, and it needs no api change. The Actual Total is "100.0%" whenever time is tracked (BR-024 Unplanned = 100 − Focus), so it is shown as that constant, not summed from rounded rows.
- **Answer:** "Sum on the web (Recommended)"
- **Decision:** The footer's Planned total is the sum of the stored whole-percent `plannedAttention` of the compared version's Goals, added on the web for display only; no api change. The Actual Total is the constant "100.0%" whenever time is tracked, never summed from rounded rows.

### Q1 [a11y] — Version pills as toggle buttons

- **Status:** answered
- **Question:** The version pills are page state, not a URL filter. Are they two `<button type="button" aria-pressed>` in a `role="group"` named "Plan version to compare", styled like the filter pills?
- **Why it matters:** README Foundations says URL filters are pill links with `aria-current`, and `PillLink` is a `Link`; README EPIC-06 Comparison says page state, so a link that does not navigate would be wrong. The choice fixes roles and names in the component tests.
- **Recommended:** toggle buttons with `aria-pressed`, the pill class string moved from `PillLink` to `src/styles/` and shared by both (pattern 09). A radiogroup would need arrow keys, which the README does not ask for.
- **Answer:** "Toggle buttons (Recommended)"
- **Decision:** The version pills are two `<button type="button" aria-pressed>` in a `role="group"` named "Plan version to compare"; the pill class string moves from `PillLink` to `src/styles/` and both share it (pattern 09). No arrow-key navigation.

### Q3 [a11y] — Rounding Tooltip on tap

- **Status:** answered
- **Question:** The shared Tooltip (Radix) opens on hover and keyboard focus, not on a tap. Should the info button also open it on a tap?
- **Why it matters:** the epic must be usable at 320 px (NFR-006), where there is no hover. Without a tap, touch users cannot reach the rounding explanation.
- **Recommended:** keep the shared Tooltip, and let a click or tap on the info button toggle it (controlled `open`). The mockup draws only the open state.
- **Answer:** "Tap toggles it (Recommended)"
- **Decision:** The "About rounding" info button keeps the shared Tooltip and also toggles it on click or tap (controlled `open`); hover, keyboard focus and Esc keep working.

## Decisions

- C1 (Q2): Planned total = sum of the stored `plannedAttention` of the compared version's Goals, on the web, display only; Actual Total is the constant "100.0%" when time is tracked.
- C2 (Q1): version pills are toggle buttons with `aria-pressed` in a named group; pill classes shared with `PillLink` from `src/styles/`.
- C3 (Q3): the rounding Tooltip also toggles on click or tap of the info button.

## Assumptions

- None.

## Out of scope

- An api field `totalPlannedAttention` on the attention read (C1).
- Arrow-key (radiogroup) navigation between the version pills (C2).
- Changing the shared Tooltip for other callers; only this info button gets the tap toggle (C3).
- Drawing `focus` / `focusMinutes`, Needs Review, reasons or highlights on this tab (context R12, R14).

## Needs an ADR

- None.

## Spec checklist

spec.md must cover: the server gate read of `GET /analytics/weeks/{week}/attention` only on `tab=comparison`, through `lib/api` and a `require…` helper, with its load error (R1); state precedence no plan → No Actual Data → table (R4), the no-plan block shared with History (R6) and the Contributions link only on the current week (R5); the pills — shown only when Original and Current differ, labels, default Current, page state reset per week (R7), as toggle buttons with `aria-pressed` in a named group and the shared pill classes (C2); the table as a semantic table with a name, column headers and Goal row headers — planned rows, the always-present Unplanned row with its outside Goals or the all-planned line, the footer (R8); Planned total as the web sum of stored `plannedAttention`, Actual Total "100.0%" (C1); no share computed on the web (R2); the one-decimal named style in `features/i18n` with "<0.1%" and "0.0%" and en/uk expectations (R3); the "About rounding" button and Tooltip on hover, focus and tap, with its own Provider (R10, C3); below `sm` Planned as a line under the Goal, classes asserted in tests, the 320 px no-scroll check deferred to US-06-16-ops (R13); past and finalized weeks (R11); `en` + `uk` strings from the mockup (R9).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a confirmed plan and Contributions, then the Comparison tab shows one table for the compared version — Current by default, Original by a pill, the pills being toggle buttons (`aria-pressed`) in a group named "Plan version to compare" — with each Focus Goal's Planned and Actual, Unplanned Attention always as a row that lists the outside Goals with their share and time, and a Total whose Planned is the sum of the version's stored Planned percents and whose Actual is 100.0%. _(WF-AC-38, 40; FR-033; README → EPIC-06 → Comparison)_
- AC-2: "an info button beside the Total opens the shared Tooltip with the rounding explanation" changed to "an info button beside the Total opens the shared Tooltip with the rounding explanation on hover, keyboard focus and tap".
