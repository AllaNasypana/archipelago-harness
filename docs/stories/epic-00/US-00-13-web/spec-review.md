---
artifact_type: specification_review
story: US-00-13-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-29T20:34:35Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/spec.md, version: 3 }
verdict: PASS
---

# US-00-13-web — Spec review

## Verdict

PASS — F7–F9 are resolved. The modal menu gives AC-1's outside-click behaviour a mechanism that
the Radix 2.2.1 source confirms, and no new blocking issue was found.

## Previous findings (v2)

- **F7** resolved.
  - The primitive is now modal (the default). An outside click reaches no control, because
    DismissableLayer has `disableOutsidePointerEvents`.
  - The dropdown's `onCloseAutoFocus` focuses the trigger. It skips this only on a right click or
    ctrl+click, because `hasInteractedOutsideRef` is set only `!modal || isRightClick`.
  - Rule 3, AC-1, the test (`pointer-events: none` on `body`, `pointerEventsCheck: 0`, focus on
    the trigger) and the manual check all state this behaviour.
  - The modal side effects (`hideOthers`, `RemoveScroll`, the focus trap) are stated.
- **F8** resolved. One `onCloseAutoFocus` handles every close and reads the pending action:
  `choose` focuses the trigger and then runs the choice; `tab` focuses the adjacent tabbable. It
  calls `preventDefault`, so the dropdown's own handler does not run, through
  `composeEventHandlers` with the user's handler first. Without a pending action, Radix's default
  applies.
- **F9** resolved. `useLocaleToggle` additively returns `activeLabel` and `menuName`, so
  `LocaleMenu` derives nothing itself (§8).

## Findings

None.

I checked the spec's source claims against the published `@radix-ui/react-dropdown-menu` and
`@radix-ui/react-menu` 2.2.1 (`dist/index.mjs`), downloaded with `npm pack` into the scratchpad.
They hold:

| Claim | Source | Result |
| ----- | ------ | ------ |
| Dropdown `onCloseAutoFocus` and `onInteractOutside` | dropdown l.114–123 | As stated |
| The modal content sets `hideOthers`, `trapFocus` and `disableOutsidePointerEvents: open`, and turns on the scroll lock (`disableOutsideScroll: true`) | menu l.144–155 | As stated |
| `onMountAutoFocus` is composed with the user's `onOpenAutoFocus` first | menu l.295 | As stated |
| `onEntryFocus` is prevented without the keyboard | menu l.320 | As stated |
| Tab is prevented in the content `onKeyDown`, and the user's `onKeyDown` runs first | menu l.342 | As stated |
| `textValue` is the item's trimmed `textContent` | menu l.463–471 | As stated |
| Typeahead uses `toLowerCase` | menu l.832 | As stated |
| `loop` defaults to `false` (the spec also sets it explicitly) | menu l.186 | As stated |
| Menu 2.2.1 pins focus-scope 1.3.1 and dismissable-layer 1.2.1 | menu `package.json` | As stated |

## Checked

- **Coverage:** OK. The spec covers story AC-1…AC-5, C1–C5 and every Spec-checklist item: the
  primitive's parts, roles and `modal` choice, focus on open and close, Tab, both call sites, the
  new key, `xs`, the paddings below `sm`, `shrink-0`, the UI states, the tests and Promote.
- **Testability:** OK.
  - Each AC is observable.
  - The ends of the arrow keys, Tab and Shift+Tab, the outside click, the current language,
    pending and failed Log out each have their own assertion.
  - The jsdom limits (hit testing, CSS widths) are moved to the manual check, which is stated as
    "Before accepting".
- **Context:** OK. I re-opened these sections, and the packet's quotes match them; nothing next
  to them binds the story beyond the packet:
  - BRD FR-045 (l.633, l.637);
  - BRD NFR-005 "Keyboard operation" (l.692–697);
  - BRD D34 (l.1156) and D38 (l.1188);
  - README "Header below 360 px", "Known gap…" and "Header menus".
- **Faithfulness:** OK.
  - The rule that an outside click reaches no control comes from the modal choice that F7
    allowed. It does not contradict README "Header menus" and matches the built `Dialog`.
  - Shift+Tab extends "Tab closes it and moves on".
- **Boundaries:** OK.
  - The primitive's logic sits in `src/hooks/use-dropdown-menu.ts` and its helper in
    `src/lib/utils/`, and neither imports a feature (§8).
  - Log out reaches `components/layout` through `onLogOut`, passed by `features/auth`
    `ShellProfileMenu`.
  - The §8 `LocaleMenu` exception is listed for Promote.
  - There is no BFF, token or schema change.
- **Security:** OK. There is no new route handler, cookie or token path. Log out keeps
  `postSignOut` and the existing lock.
- **Contract:** OK. There is no api call and no mirrored field, so no vector set is needed.
- **Design (web):** OK.
  - The spec covers the mockup panels and the corrections: A4; README over the mockup's
    disclosure note and its `shrink-0 xs:shrink`.
  - It covers all UI states and gives `en` + `uk` for `localeToggle.menu`.
  - The §9a states use tokens only, with no surface for `danger`. A checked item keeps its accent
    surface and has a contrast pair in `theme.spec.ts`.
- **Ops:** n/a.
- **Conventions:** OK. The only new dependency is the approved one (D-03-01 item 1), and the only
  new token is `--breakpoint-xs`, which the README sets.
- **Size and quality:** OK. The size exception is justified in the story Notes. The spec has no
  speculative option, and its source line references stand in for code.
- **Risk:** OK. Both the story and the spec say `normal`.
