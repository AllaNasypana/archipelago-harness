---
artifact_type: implementation_report
story: US-00-18-ops
layer: ops
version: 11
status: APPROVED
updated_at: 2026-12-02T20:20:00Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 7 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 8 }
  - { path: docs/stories/epic-00/US-00-18-ops/plan.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/tests.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-02T10:30:00Z, from: SPECIFICATION, key: stale_input }
  - { at: 2026-12-02T16:53:14Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-02T18:49:30Z, from: HUMAN_ACCEPTANCE, comment: 'M-5 not met, web' }
  - {
      at: 2026-12-02T19:08:59Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'M-4, M-9, D-7c not met, web, всі три браузери',
    }
  - { at: 2026-12-02T19:14:07Z, from: REVIEW, key: implementation_issues }
  - {
      at: 2026-12-02T19:52:09Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'turbo.json: exclude .next/dev from the build cache (AC-6)',
    }
---

## Changes

| File                                     | Change                              | AC          |
| ---------------------------------------- | ----------------------------------- | ----------- |
| `docs/runbooks/keyboard-verification.md` | spec v7 deltas, earlier round       | AC-1...AC-5 |
| `implementation.md`                      | owner's results in the template     | AC-1...AC-5 |
| `turbo.json`                             | `build.outputs` add `!.next/dev/**` | AC-6        |

## Deviations from the plan

None.

## Green run

- CMD-14: `turbo.json` build `outputs` are `.next/**`, `!.next/cache/**`, `!.next/dev/**`, `dist/**`.
- CMD-1 to CMD-10, CMD-12, CMD-13 in one script: no miss; CMD-10 shows only the "No screenshot" line.
- CMD-11: greps pass, except its "no header field filled in" clause (empty-template guard; the owner filled the header).
- `pnpm format:check`: exit 0.

### AC-6 (MC-6, command check, 2026-12-02, local)

1. Dev server of `@archipelago/web` already running (the owner's); `curl` of `/en/login` printed `200`.
2. `turbo run build --filter @archipelago/web` twice: first `cache miss` (hash `6cf5977c2198fbd4`), second `cache hit` on the same hash.
3. `curl` printed `200` after the replay.
4. `.turbo/cache/6cf5977c2198fbd4-manifest.json` (no `zstd` installed, so the manifest, not the archive): `.next/dev/` count 0 of 2880 `.next/` entries.
5. The dev server was the owner's and was left running.

## Check repairs

None.

## Manual checks

The results are the owner's.

| AC   | Check | Result  | Date / environment | Evidence                                  |
| ---- | ----- | ------- | ------------------ | ----------------------------------------- |
| AC-1 | MC-1  | met     | 2026-12-02, macOS  | header and group lines below              |
| AC-2 | MC-2  | not met | 2026-12-02, macOS  | M lines; Not met: M-4, M-5, M-9           |
| AC-3 | MC-3  | not met | 2026-12-02, macOS  | F lines; Not met: F-6                     |
| AC-4 | MC-4  | not met | 2026-12-02, macOS  | T, V, D, N lines; Not met: T-1, V-1, D-7c |
| AC-5 | MC-5  | met     | 2026-12-02, macOS  | Not met list; Not run list is empty       |

### Header

- Check date: 2026-12-02
- Role: owner
- Chrome: 158.0.8127.89 (arm64)
- Firefox: 161.0
- Safari: 27.2
- Tab stop of the Next.js dev-tools seen (yes / no): yes

### Group lines

| Group | Chrome                   | Firefox                  | Safari-on                | Safari-default               |
| ----- | ------------------------ | ------------------------ | ------------------------ | ---------------------------- |
| M     | met except M-4, M-5, M-9 | met except M-4, M-5, M-9 | met except M-4, M-5, M-9 | M-10 met; other rows n/a     |
| F     | met                      | met except F-6           | met                      | F-1 met; other rows n/a      |
| T     | met                      | met except T-1           | met                      | T-1 met; other rows n/a      |
| V     | met                      | met except V-1           | met                      | V-1 met; other rows n/a      |
| D     | met except D-7c          | met except D-7c          | met except D-7c          | D-2, D-3 met; other rows n/a |
| N     | met                      | met                      | met                      | n/a                          |

Observed:

- M-4, M-5 (Dashboard, 320), three full columns: the language changes, the menu closes, no focus on the languages button. M-9 (Dashboard, 360): the focus is lost. D-7c (Edit Project, 1280): no focus after Discard. The owner confirmed this line on 2026-12-02, after review v5.
- F-6: Chrome and Safari submit on both Ctrl+Enter and Cmd+Enter. The owner wants the same in every browser, if it breaks no other logic.
- T-1, V-1: the title was clicked before Tab (Firefox: `h1` is active). In Chrome and Safari Tab goes straight to the page controls; Firefox differs (Not met list), the order of the page controls after that is the same.
- T-2: checked in the dev tools of Chrome, Firefox and Safari. Safari shows the semantics: the table is named by `aria-labelledby`, the headers are `th scope="col"`, the name cell is `th scope="row"`.
- D-4, D-5: the focused title shows an outline (orange in Chrome, blue elsewhere).
- D-6b: the focus lands on the page title (`h1`; on Edit Project, the Project name), with the outline.
- N-3: collapsed, each icon link shows its page name on hover; the accessibility panel (Chrome, Firefox, Safari) gives the links their names ("Dashboard", "Projects").
- N-4: expanded, the current link has a filled plate and bolder text besides the color; collapsed, the filled plate behind the icon (a shape). It carries `aria-current="page"`.
- M-1, V-1, N-1: the focus ring is seen in Chrome, Firefox and Safari.
- F, Chrome, Firefox, Safari-on: Tab goes Name, Priority, Description, Cancel, Submit, Shift+Tab the reverse; ring on buttons and the Priority card, field border on Name and Description; the browser asks for confirmation on Cmd+R and Cmd+W of a changed form; the page scrolls, no focused control is under the header.
- Safari-default (Option+Tab): M-10: Enter, Space and ArrowDown each open the closed menu, focus on "Log out". F-1: Name, Priority, Description, Cancel, Submit. T-1: Create Project, the filter, then per row the name link and its actions. V-1: Edit, Archive. D-2: the focus loops inside the dialog. D-3: Escape closes it, focus on Archive.

### Not met

- M-4, Chrome; Dashboard, 320; no focus on the languages button; web
- M-4, Firefox; Dashboard, 320; no focus on the languages button; web
- M-4, Safari-on; Dashboard, 320; no focus on the languages button; web
- M-5, Chrome; Dashboard, 320; no focus on the languages button after Space on EN; web
- M-5, Firefox; Dashboard, 320; no focus on the languages button after Space on EN; web
- M-5, Safari-on; Dashboard, 320; no focus on the languages button after Space on EN; web
- M-9, Chrome; Dashboard, 360; the focus is lost; web
- M-9, Firefox; Dashboard, 360; the focus is lost; web
- M-9, Safari-on; Dashboard, 360; the focus is lost; web
- D-7c, Chrome; Edit Project, 1280; no focus after Discard; web
- D-7c, Firefox; Edit Project, 1280; no focus after Discard; web
- D-7c, Safari-on; Edit Project, 1280; no focus after Discard; web
- F-6, Firefox; Create, Edit Project, 1280; Cmd+Enter submits; Ctrl+Enter does not; web
- T-1, Firefox; Projects List, 1280; Tab from title: header, sidebar, then Create Project; web
- V-1, Firefox; Project Details, 1280; Tab from title: header, sidebar, then Edit, Archive; web

### Not run

None.

## Left for the human

- Backlog amend, `web`: M-4, M-5, M-9, D-7c; F-6, T-1, V-1 (Firefox).

## Notes for review

- MC-2…MC-4 `not met`: AC-5 sends them to a backlog amend.
