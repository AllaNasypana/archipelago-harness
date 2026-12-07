---
id: US-00-19-web
epic: EPIC-00
layer: web
title: Soften the focus ring of buttons and links
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-007]
epic_refs: [D-03-01, D-03-11, D-03-12]
version: 2
---

# US-00-19-web — Soften the focus ring of buttons and links

**As** a keyboard user **I want** a calmer focus ring on buttons and links **so that** I still
see where I am without the ring shouting louder than the content.

- **AC-1** Given any button or link that uses the `focus-ring` utility (directly, through
  `buttonVariants` or through the `link` utility), when it gets keyboard focus, then it shows a
  2px ring in `--ring` with a 1px offset (was 2px); a mouse click shows no ring; forced-colors
  mode still shows the focus. _(NFR-005 visible focus; D-03-11)_ Given the Priority option card,
  when one of its options gets keyboard focus, then the card shows the same 2px ring in `--ring`
  with a 1px offset (was 2px), from its own classes. _(D-03-12)_
- **AC-2** Given the theme tokens, then `--ring` is `#cf6a36` (was `#c2410c`) and `--primary`
  stays `#c2410c`: button fills, link text, the active nav item and the required asterisk do not
  change. _(D-03-11; D-01-19, D-01-22)_
- **AC-3** Given every surface a button or link sits on — `card` / `popover`, `background`,
  `primary-soft` / `accent`, `muted` / `secondary`, `success-soft`, `info-soft`,
  `warning-soft` — then the ring reaches at least 3:1 against it, and `theme.spec.ts` asserts
  each pair. _(NFR-005, WCAG 1.4.11; 09a Contrast)_
- **AC-4** Given a text field, a textarea or a field with an inner button (Show/Hide), when it
  gets keyboard focus, then it still shows the 2px `accent-bright` border of `field-focus`, with
  no ring; `field-focus` and its tests are unchanged. _(D-03-11; D-01-22)_
- **AC-5** Given the web patterns, then `09a-interactive-elements.md` (Focus row) and
  `09-styles.md` (two oranges, `focus-ring` example) describe the new ring — `--ring`
  `#cf6a36`, no longer the same as `--primary`, 1px offset — and the `--ring` comment in
  `theme.css` says the same. _(D-03-11)_

Notes: web foundation, `src/styles/`, `docs/patterns/` and
`features/projects/components/priority-field.tsx` (one class); no new strings. The ring color is
one token, so every `ring-ring` user changes color. The Priority option card
(`features/projects/components/priority-field.tsx`) keeps its own
`has-focus-visible:ring-2 ring-ring` classes and its offset becomes 1px too (D-03-12). Computed with the theme.spec formula:
`#cf6a36` is 3.64:1 on `card`, 3.43 on `background`, 3.30–3.39 on the soft surfaces, 3.31 on
`muted`; 2.94 on `--pressed` and `--border`, which are a control's own fill or a line, not a
surface a control sits on. The mockups' shared copy (`docs/design/mockups/_shared/mockup.js`) is
not a story file: it is a Promote item at this story's HUMAN_ACCEPTANCE (D-03-11), with the
Priority card strings in `epic-02-projects/projects.js` and `epic-03-goals/goals.js` (D-03-12).
US-00-18-ops
depends on this story, so the keyboard pass checks the final ring.

UI: no mockup panel; the mockups draw the ring from the shared copy, synced at acceptance
(D-03-11). Corrections: none. Strings: none.
