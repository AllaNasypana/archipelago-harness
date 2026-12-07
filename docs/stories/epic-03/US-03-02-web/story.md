---
id: US-03-02-web
epic: EPIC-03
layer: web
title: Goal Details page
risk: normal
depends_on: US-03-02-api
brd_refs: [FR-016, BR-010, BR-011, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-22, GOAL-AC-25, GOAL-AC-29, GOAL-AC-37, GOAL-AC-39, GOAL-AC-42]
version: 2
---

# US-03-02-web — Goal Details page

**As** a signed-in user **I want** a page for one Goal **so that** I can see its Project,
Priority, status, Deadline and progress and what I may do with it.

- **AC-1** Given my Active Goal at `/goals/[id]`, then the page shows a back link to Goals, the
  Name as the title with its Priority and Status badges, a Details section (Project as a link,
  Description, Priority, Status, Deadline or "No deadline" when there is none), a Progress section
  with the percentage and a decorative progress bar (D-03-18), and an empty Contributions section;
  no tabs, no Activity feed, no Delete. _(FR-016, GOAL-AC-37; §6.1 corrections 7, 8)_
- **AC-2** Given an Active Goal at 100% that is neither archived nor under an archived Project,
  then the Progress section shows the 100% hint; given a Completed Goal (archived or not), then it
  shows the locked-progress hint and the title has the Completed badge. _(GOAL-AC-22, GOAL-AC-25,
  BR-010, BR-011)_
- **AC-3** Given an archived Goal, then the title has the Archived badge and an info banner says
  it is read-only; given a Goal of an archived Project, a warning banner names the Project and
  links to it ("Go to the project"); given both archived, the banner says to restore the Project
  first. _(GOAL-AC-29, BR-011; §6.1 correction 6)_
- **AC-4** Given an unknown or malformed ID, then the Not Found state is shown; a Goal of another
  Workspace shows Access Denied; while loading, skeletons; a failed load shows the Error state
  with Try again. _(GOAL-AC-39, GOAL-AC-42, D-02-18)_
- **AC-5** Given `en` and `uk`, then the Deadline and the progress percentage are formatted for
  the locale (`en-US` "Nov 23, 2026", `uk-UA` "23 лист. 2026 р."), and the page has no horizontal
  scroll at 320 px. _(BR-032, ADR-020, NFR-006)_

UI: `docs/design/mockups/epic-03-goals/09-goal-details.html` — states Active, Active at 100%,
Completed, Archived, Project archived, Goal and Project archived, Loading, Error (the action
buttons and dialogs come with US-03-06/07/08-web, Overdue with US-03-12-web). Corrections: §6.1
1, 6, 7, 8, 9; design README → EPIC-03 "Details", "Archived parent". Strings: `en` + `uk`.

Notes: feature `goals` (new, module map: planned); server gate per web-patterns §6 and the
`403` page of D-02-18. First web story that shows a Deadline: adds the ADR-020 formatting
functions to `features/i18n` (calendar date, percentage), their `en` / `uk` spec and the scan for
`Intl` calls outside `features/i18n` (ADR-020 Consequences); the scan skips `*.spec.*` and names
`features/auth/utils/browser-time-zone.ts` as its one exception (timezone detection, not display;
clarification C1). The page header, `DetailRow`, the Priority badge, the load-retry hook and the
priority labels move from `features/projects` to `components/ui`, `src/hooks` and a shared message
namespace, with no behaviour change (C2). The web never computes a status or a rule (AGENTS.md
§3.2).
