---
id: US-00-20-web
epic: EPIC-00
layer: web
title: Keep the focus on the language control after a locale switch
risk: normal
depends_on: null
brd_refs: [NFR-005, FR-045, FR-050]
epic_refs: [D-03-01, D-03-10]
version: 2
---

# US-00-20-web — Keep the focus on the language control after a locale switch

**As** a keyboard user **I want** the focus to stay on the language control after I change the
language **so that** I do not lose my place on the page and have to start again from the top.

- **AC-1** Given the languages menu button (320–359 px) and the page in `en`, when I open it,
  move to УКР and press Enter, then the menu closes, the page is in `uk` and the focus is on the
  languages menu button. _(D-03-10; NFR-005; FR-045 D38; US-00-18-ops M-4)_
- **AC-2** Given the languages menu button and the page in `uk`, when I open it and press Space
  on EN, then the page is in `en` and the focus is on the languages menu button, as in AC-1.
  _(D-03-10; US-00-18-ops M-5)_
- **AC-3** Given the EN / УКР toggle (from 360 px), when I press Enter or Space on УКР, then on
  EN, then each time the locale switches and the focus stays on the option I chose. _(D-03-10; NFR-005; FR-045 D34; US-00-18-ops M-9)_
- **AC-4** Given a changed form and the EN / УКР toggle, when I choose the other language and
  press Discard Changes in the Unsaved Changes dialog, then the locale changes, the edits are
  dropped and the focus is on the EN / УКР toggle. _(D-03-10; FR-050; D-02-23…25;
  US-00-18-ops D-7c)_
- **AC-5** Given a locale switch from the header, then the focus never moves to the page title or
  the document body; Stay on Page in the Unsaved Changes dialog still returns the focus to the
  toggle, unchanged (US-00-18-ops D-6c). _(D-03-10; NFR-005)_

Notes: web foundation, feature folder `features/i18n` (and the leave-guard hook only if the cause
lies there); no new strings. **First step: find the cause.** All four rows fail in Chrome,
Firefox and Safari-on while the current specs pass (US-00-18-ops `implementation.md` → Not met);
a shared cause in `features/i18n/hooks/use-locale-toggle.ts` is plausible but not established
(US-00-18-ops review R1). The spec names the cause before any fix, and the tests for AC-1…AC-4
fail before the fix for the reason the browser does (a spec that passes on today's build does not
prove the fix). The red run is a jsdom spec that reproduces the cause the spec names
(clarification C1). Real focus after a real navigation is `browser-only` (D-03-09 (6)): the human
re-runs M-4, M-5, M-9 and D-7c of `docs/runbooks/keyboard-verification.md` in Chrome, Firefox and
Safari-on at HUMAN_ACCEPTANCE (stage-contract → Manual checks). The runbook already expects
D-03-10 and needs no change. **Promote at HUMAN_ACCEPTANCE** (owner, 2026-12-02): D-03-10
"Promote" → `apps/web/docs/patterns/09a-interactive-elements.md` → Keyboard and design README →
App shell, Header menus; stories never write `docs/design/`, so the README sentence is the
orchestrator's at acceptance. The EN / УКР toggle on the auth pages gets the same behaviour
through the same code path, with no AC or test of its own (clarification C3).

UI: no mockup panel; the header controls are unchanged (design README → App shell, Header
menus). Corrections: none. Strings: none.
