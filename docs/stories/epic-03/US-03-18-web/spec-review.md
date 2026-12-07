---
artifact_type: specification_review
story: US-03-18-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-07T18:37:43Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
verdict: PASS
---

# US-03-18-web — Specification review

## Verdict

PASS. Spec v5 covers every point of the owner's H2 comment (2026-12-07T18:32Z) and keeps the v4 behaviour, with no blocking issue.

## Previous findings

- **F14** (non-blocking): still open. H1 is still not an epic decision, and H2 widens it. Carried below.
- **F15** (non-blocking): still open. PLANNING must move the focus to the field before the query hides the focused option. Spec v5 does not mention it, and the plan owns it.

## H2 check

Each point of the owner's comment and where spec v5 meets it:

- **Searchable width** `clamp(20rem, trigger, 25rem)`, capped, never set by content: P-11, Open list (fixed `w-`, no `min-w`), AC-5.
- **Max height** `min(20rem, available)`: P-7.
- **Short lists keep their width:** P-11, with 18rem kept.
- **Search field** keeps `fieldSurface` and `field-focus`: Components. `field-surface.ts` includes `field-focus`.
- **`searchPlaceholder`** sets both the placeholder and the `aria-label`. Both Project selects pass "Search projects…" / "Пошук проєктів…": P-12, API, Form, Filters, Strings, AC-7.
- **Option look:** chosen = `primary-soft` + check (`text-primary shrink-0`); chosen + keyboard adds `focus-ring`; `items-start`. The classes live in `Select`, and `popoverItem` is unchanged: P-13, Item, UI states.
- **Unchanged:** filtering, ARIA, keyboard, focus; no new tokens.

Checked against the installed packages:

- **Radix 2.4.3 popper content** defines `--radix-select-trigger-width`, `--radix-select-content-available-height` and `--radix-select-content-available-width` (= `var(--radix-popper-available-width)`), so the classes resolve. The inline `minWidth` writes are on the item-aligned path only (Open point).
- **`theme.spec.ts`** already asserts `primary` and `foreground` on `primary-soft` (4.5) and `ring` on `primary-soft` (3).
- **`popoverSurface`** is `bg-card` (white), so the `accent-bright` field border stays on white (pattern 09).

## Findings

| #   | Severity     | Area     | Spec location         | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                                                                                    |
| --- | ------------ | -------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F14 | non-blocking | Coverage | P-1 to P-13; AC-5     | H1 and H2 settle the search threshold, the sizing, `searchPlaceholder` and the option look. Every later select inherits them (D-03-46), but none of this is in `decisions.md`. Spec AC-5 also overrides the story AC-5 phrase "at least as wide as the select" above 25rem, and story.md v2 still has it.                                                                                                                                                                                                  | Record H1 and H2, with the AC-5 override, as an epic decision next to D-03-46 at the human gate. Add it to the 10a Promote.                                                                                            |
| F16 | non-blocking | Design   | Item; UI states; MC-1 | After P-13, the `focus-ring` is the only thing that tells a chosen option highlighted by the keyboard from one that is just chosen. The ring is drawn 3 px outside the row. Radix gives `Viewport` an inline `overflow-x: hidden`, the rows are as wide as the Viewport, and the `p-2` is on Content. So the ring's left and right sides are clipped, and a chosen neighbour's fill can cover its top or bottom. D-03-13 expects the full ring on menu items. v4's `bg-muted` highlight had the same flaw. | State how the ring stays whole inside the Viewport, for example inline padding inside the Viewport or an inset ring on options. In MC-1, check that the ring shows on all four sides, also on the first and last rows. |

## Checked

- **Coverage:** story AC-1 to AC-5, C1 to C4, A1, the Spec checklist, H1 (P-1 to P-10, AC-7) and H2 (P-11 to P-13) are all covered. F14.
- **Testability:** each AC has a jsdom row. The H2 classes and the search field's name are asserted in the `select`, `goal-fields` and `goal-filter-bar` specs. MC-1 and MC-2 cover the browsers and touch (D-03-01 item 6). F16.
- **Context:** this round I checked D-03-46, D-03-13 and NFR-006 against `decisions.md` and the BRD. The quotes are faithful, and the text next to them binds nothing new. D-03-13 "menu items" backs F16. No `context_gap`.
- **Faithfulness:** every H2 change traces to the owner's comment, and the AC-5 deviation is stated (F14). OK.
- **Boundaries:** the UI is in `components/ui` and the strings come from the `features/goals` callers. No business rule, BFF or schema change. OK.
- **Security:** no endpoint, cookie, token or log change. OK.
- **Contract:** no api call, and `""` stays internal (D-03-46). OK.
- **Design (web):** the closed look follows the mockups. The open list uses existing tokens only. The UI states are listed. The new keys have `en` and `uk` text with U+2026, under per-screen namespaces (pattern 10). F16.
- **Conventions:** no ADR is needed. The `Select` rules go to the 10a Promote (F14). OK.
- **Size and quality:** one primitive and its two callers. H2 adds classes and one optional prop. OK.
- **Risk:** `normal`, the same as the story. OK.
