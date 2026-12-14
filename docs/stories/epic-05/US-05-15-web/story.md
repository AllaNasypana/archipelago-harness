---
id: US-05-15-web
epic: EPIC-05
layer: web
title: Re-read the page on return to the tab without losing input
risk: high
depends_on: null
brd_refs: [FR-050, NFR-003, NFR-005]
epic_refs: [D-05-18, D-05-19, D-05-22, D-05-23, D-03-42]
version: 2
---

# US-05-15-web — Re-read the page on return to the tab without losing input

**As** a signed-in user who works in several tabs, browsers or devices **I want** a page to show
what changed elsewhere when I come back to it, without losing what I am typing **so that** I
never act on old data and never lose an edit.

- **AC-1** Given a page under `(protected)`, when the tab becomes visible again, the window gets
  the focus, the browser comes back online or the page is shown from the back/forward cache,
  then the page re-reads its data once: its TanStack queries are invalidated and the server-read
  parts are refreshed (`router.refresh()` in a transition). Triggers that arrive while a re-read
  is due or running merge into that one re-read. The global `refetchOnWindowFocus` default stays
  `false`. _(D-05-18 (1); D-03-42 as amended by D-05-18)_
- **AC-2** Given a create or edit form whose values differ from the ones it opened with (the
  leave guard armed), any open Radix modal dialog (a form, a confirmation, Unsaved Changes or the
  mobile navigation sheet; not menus or popovers), any pending mutation, or a re-read of the
  page's own, when a re-read is due, then the server refresh waits and runs once when all of
  them have ended, while the TanStack queries are invalidated at once. _(D-05-19; FR-050)_
- **AC-3** Given a clean Edit Goal or Edit Project page, when a re-read finds a newer `version`,
  then the form shows the fresh values and, when the keyboard focus was in the form, it returns
  to the same field; focus elsewhere is left alone; nothing is announced. _(D-05-19; D-05-23;
  NFR-005)_
- **AC-4** Given a paged list or the Contributions section of Goal Details already showing data,
  when a background re-read fails, then the data shown stays, without the error block and
  without a toast; a failed re-read after the tab's own mutation shows the error block as
  today. _(D-05-22)_

UI: no new screen and no mockup state: the pages look as they do. Strings: none expected; any new
one `en` + `uk`.

Notes: one listener in the `(protected)` layout (D-05-18); the hold (D-05-19) reads the leave
guard, the open dialogs and the pending mutations of `goals`, `projects` and `contributions`, so
the hold and the listener are one story: a listener without the hold would lose typed input on a
clean-then-edited Edit form (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`). The
revision poll is US-05-16-web. Known code: `hooks/use-paged-list.ts`,
`features/contributions/hooks/use-goal-contributions.ts` (error block on a failed refetch),
`providers/query-provider` (the D-03-42 default). Decided at CLARIFICATION: D-05-22, D-05-23. Web
pattern 13 (and the D-03-42 line where it is promoted) gets the amended rule at this story's
HUMAN_ACCEPTANCE (D-05-18). Risk high (owner, 2026-12-14): it touches every page under
`(protected)`. Size exception: the hold spans three features but is one rule, kept in one
place. The checks across tabs, windows and browsers are deferred to US-05-20-ops.
