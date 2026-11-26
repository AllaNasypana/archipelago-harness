---
id: US-00-08-web
epic: EPIC-00
layer: web
title: Move toasts to the top right and add a success tone
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-006, BR-032]
epic_refs: [EPIC-02 PRJ-AC-019, EPIC-02 PRJ-AC-031, EPIC-02 PRJ-BR-022, D-01-20, D-02-14]
version: 2
---

# US-00-08-web — Move toasts to the top right and add a success tone

**As** a user of any page **I want** action results to appear in one place at the top right, and
successful actions to be confirmed as such **so that** I see what happened without the message
covering the page content, and I can tell a success from an error.

- **AC-1** Given any page (app shell, auth or onboarding), when a toast is shown, then it appears
  at the top right with its top edge just below the app header and 16 px from the right edge, and
  it never covers the header controls. _(design README → Foundations "Messages"; D-02-14)_
- **AC-2** Given an action that reports a success, when it shows a toast with the `success` tone,
  then the toast has a check icon and the success surface tokens, and its title, not its color,
  carries the meaning. _(design README → EPIC-02 "Approved"; NFR-005; used by PRJ-AC-019,
  PRJ-AC-031)_ The `success` toast stays until its Close button, like the other tones.
  _(D-02-14, D-01-20)_
- **AC-3** Given the existing `destructive`, `warning` and `info` toasts, then they look and
  behave as before: polite live region named `toast.region`, Close button, never taking focus,
  one error toast per form and a new one per failed attempt. _(D-01-20, web-patterns §7)_
- **AC-4** Given a 360 px wide viewport, when a toast is shown, then it stays inside the viewport
  and causes no horizontal page scroll. _(NFR-006)_ Checked manually in a real browser at 360,
  about 620 and 1440 px on an app-shell page and on Login (M1).

UI: `docs/design/mockups/foundations/index.html` ("Messages") and the `ui.toast` helper in
`docs/design/mockups/_shared/mockup.js` (top right at header level, `success` = `circle-check`,
`border-success bg-success-soft`, `text-success` icon). The foundations page text still says
"top center" and "proposed": the design README wins. No new strings (callers pass the title).

Notes: foundation work in `components/ui` (`toaster.tsx`, `error-toast.tsx`); no feature folder.
The first consumers are US-02-04-web (Save, PRJ-BR-022) and US-02-05-web (Restore, epic §4, §10
#07). This story updates web-patterns §7 (position top right, the `success` tone and its use) in
the same change; tests that assert the old position change with it. The toast API keeps its names; only `tone` gains `success` (C1).
