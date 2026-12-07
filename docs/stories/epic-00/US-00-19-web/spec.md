---
artifact_type: specification
story: US-00-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T10:05:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/clarification.md, version: 1 }
---

# US-00-19-web — Soften the focus ring of buttons and links

## Summary

`--ring` becomes `#cf6a36` (no longer `--primary`) and the `focus-ring` utility and the Priority
option card take a 1px ring offset instead of 2px. Keyboard users get a calmer ring on every
button, link and option card; inputs, `--primary` and every string stay as they are. The pattern
docs and the `--ring` comment describe the new ring.

## Acceptance criteria

- **AC-1** Given any button or link using `focus-ring` (directly, via `buttonVariants`, or via the
  `link` utility), when it gets keyboard focus, then the utility's body gives a 2px ring in
  `--ring` with a 1px offset and keeps `outline-hidden` (forced colors still draw the focus); a
  mouse click shows no ring because the classes sit on `focus-visible:`. _(NFR-005, D-03-11)_
- **AC-1b** Given the Priority option card, when one of its options gets keyboard focus, then the
  label shows `ring-2 ring-ring` with `ring-offset-1` from its own `has-focus-visible:` classes,
  not the `focus-ring` utility. _(D-03-12)_
- **AC-2** Given the theme tokens, then `--ring` is `#cf6a36` and `--primary` stays `#c2410c`;
  fills, link text, active nav item and required asterisk do not change. _(D-03-11; D-01-19, D-01-22)_
- **AC-3** Given every surface a button or link sits on — `card`, `popover`, `background`,
  `primary-soft`, `accent`, `muted`, `secondary`, `success-soft`, `info-soft`, `warning-soft` —
  then `--ring` reaches 3:1 against it, one asserted pair each in `theme.spec.ts`. _(NFR-005,
  WCAG 1.4.11; 09a Contrast)_
- **AC-4** Given a text field, textarea or field with an inner button, when it gets keyboard
  focus, then it still shows the 2px `accent-bright` border of `field-focus`, no ring;
  `field-focus` and its specs are not edited. _(D-03-11; D-01-22)_
- **AC-5** Given the web patterns, then `09a-interactive-elements.md` (Focus row),
  `09-styles.md` ("Two oranges" bullet and the `focus-ring` example) and the `--ring` comment in
  `theme.css` describe the new ring: `#cf6a36`, not `--primary`, 1px offset. _(D-03-11)_

## Out of scope

- `docs/design/` (`_shared/mockup.js` `focus-ring` copy and `--ring` value, Priority card strings
  in `epic-02-projects/projects.js`, `epic-03-goals/goals.js`): Promote at HUMAN_ACCEPTANCE
  (D-03-11, D-03-12); stories never write `docs/design/`.
- `field-focus`, inputs, `--primary` and what it draws (AC-2, AC-4).
- `globals.css` `outline-ring/50`: follows the token, not edited.
- Proving the visible ring, the absence of a ring on mouse click and Safari behavior in a
  browser: the keyboard pass of US-00-18-ops (D-03-09, 12-tests "Keyboard rules"; D-03-01 item 6).
  jsdom does not compute Tailwind, so AC-1 and AC-1b are proved by class assertions only.
- `--pressed` / `--border` (2.94:1): a control's own fill or a line, not a surface it sits on.
- BRD NFR-007 (light theme, orange never an error color): no change; the ring is a focus
  indicator, not a state color.

## Design — web

| Section       | Content                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | None. No Next.js API, file convention or config flag is used, so no Next docs are cited.                                                                                                                                        |
| Components    | No new file. Changed: `src/styles/theme.css` (token value + comment), `src/styles/utilities.css` (`focus-ring` body), `src/features/projects/components/priority-field.tsx` (one class). Users of `focus-ring` are not edited.  |
| Form          | None.                                                                                                                                                                                                                           |
| UI states     | Only the keyboard-focus state of buttons, links, pills, menu items, checkbox and option card changes: same 2px ring, color `#cf6a36`, white 1px offset gap (Tailwind `--tw-ring-offset-color` default). No other state changes. |
| Design        | No mockup panel; mockups draw the ring from the shared copy, synced at acceptance (D-03-11). No design correction applies. Tokens: `--ring` changes value; no new token or class.                                               |
| Strings       | None (no en/uk keys).                                                                                                                                                                                                           |
| BFF and data  | None.                                                                                                                                                                                                                           |
| Accessibility | Ring 3:1 on listed surfaces (WCAG 1.4.11); forced-colors focus kept by `outline-hidden`; ring is shape, not color alone (NFR-005). Keyboard path unchanged.                                                                     |

### Exact changes

| File                                                                | Change                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/styles/theme.css`                                     | `--ring: #cf6a36;` with a comment: one ring color on every surface, a muted orange, no longer `--primary` (3:1 on every control surface, `theme.spec.ts`). `--color-ring` mapping stays.                                                                                                                   |
| `apps/web/src/styles/utilities.css`                                 | `focus-ring` body: `focus-visible:ring-offset-2` → `focus-visible:ring-offset-1`; other classes and the header comment unchanged. `field-focus`, `link` untouched.                                                                                                                                         |
| `apps/web/src/features/projects/components/priority-field.tsx`      | In the label class string only `has-focus-visible:ring-offset-2` → `has-focus-visible:ring-offset-1`.                                                                                                                                                                                                      |
| `apps/web/src/styles/theme.spec.ts`                                 | See Tests.                                                                                                                                                                                                                                                                                                 |
| `apps/web/src/features/projects/components/priority-field.spec.tsx` | Add one test (see Tests).                                                                                                                                                                                                                                                                                  |
| `apps/web/docs/patterns/09a-interactive-elements.md`                | Focus row: `focus-ring` on `:focus-visible` is a 2px `--ring` (`#cf6a36`, a muted orange, not `--primary`) with a 1px offset; the option card keeps its own `has-focus-visible:` ring with the same 2px / 1px; fields keep `field-focus`.                                                                  |
| `apps/web/docs/patterns/09-styles.md`                               | "Two oranges": `--primary` `#c2410c` only for fills, links, asterisk, active nav item, accents; `--ring` `#cf6a36` is the focus ring of buttons and links (2px, 1px offset); drop `/ --ring` from the `#c2410c` sentence. `focus-ring` example uses `ring-offset-1`. Cite D-03-11, D-03-12 (US-00-19-web). |

Not edited in these docs: any other row. The docs are the only place future work reads the rule
(AGENTS.md "Promoting agreements"); the 9a/9 edits are AC-5, not a separate promotion.

### Tests

`theme.spec.ts` (changed assertions are the decision changing, not hiding a defect, D-03-11):

| Test                                                                                 | Change                                                                                                                                                                            |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "uses the AA-safe orange for --primary and --ring" (l.48–51)                         | Rename to cover `--primary` only, or split: `token('primary')` `#c2410c`; `token('ring')` `#cf6a36` (AC-2).                                                                       |
| "keeps --primary and --ring #c2410c" (l.70–73)                                       | `--primary` stays `#c2410c`; `--ring` is `#cf6a36` and differs from `--primary` (AC-2).                                                                                           |
| `it.each` pairs table                                                                | Keep `ring` on `card`, `background`, `primary-soft`; add `ring` on `popover`, `accent`, `muted`, `secondary`, `success-soft`, `info-soft`, `warning-soft`, threshold 3 (AC-3).    |
| New: `focus-ring` body                                                               | `utilityBody('focus-ring')` contains `focus-visible:ring-2`, `focus-visible:ring-ring`, `focus-visible:ring-offset-1`, `focus-visible:outline-hidden`; no `ring-offset-2` (AC-1). |
| Existing `field-focus` and `link` tests; `input.spec.tsx`, `password-input.spec.tsx` | Unchanged, must still pass (AC-4).                                                                                                                                                |

`priority-field.spec.tsx`: one test — the label of an option (`radio.closest('label')`) has
`has-focus-visible:ring-2`, `has-focus-visible:ring-ring`, `has-focus-visible:ring-offset-1`, not
`ring-offset-2`, and not the `focus-ring` class (AC-1b).

Manual (not automatable here): visible 2px / 1px ring, no ring on mouse click, forced colors and
Safari are recorded by US-00-18-ops, which depends on this story. No manual row is planned in
this story.

### Coverage of context quotes

| Quote                         | Met by                          |
| ----------------------------- | ------------------------------- |
| D-03-11 Decision              | AC-1, AC-2, AC-3, AC-4, AC-5    |
| D-03-11 Open / D-03-12        | AC-1b                           |
| D-03-11 Promote               | Out of scope (HUMAN_ACCEPTANCE) |
| D-03-01 item 6, D-03-09       | Out of scope (US-00-18-ops)     |
| NFR-005                       | AC-1, AC-3                      |
| NFR-007                       | Out of scope note               |
| Design README "shared copies" | Out of scope                    |
| ADR-001 Decision 1            | Tests use Vitest                |

## Open points

- `outline-ring/50` in `globals.css` changes color with the token (a programmatically focused
  heading): left as is; the keyboard pass sees it.
- Promote list for HUMAN_ACCEPTANCE: `_shared/mockup.js` (`focus-ring` copy `ring-offset-1`, `--ring`
  value), Priority card strings in `epic-02-projects/projects.js` and `epic-03-goals/goals.js`.
