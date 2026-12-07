---
artifact_type: implementation_plan
story: US-00-18-ops
layer: ops
version: 5
status: APPROVED
updated_at: 2026-12-02T20:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 7 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 8 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec-review.md, version: 8 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-02T10:30:00Z, from: SPECIFICATION, key: stale_input }
  - at: 2026-12-02T19:52:09Z
    from: HUMAN_ACCEPTANCE
    comment: 'turbo.json: exclude .next/dev/** from the Turborepo build cache (AC-6)'
---

# US-00-18-ops — Plan

## Approach

Two parts. (1) The keyboard pass: the runbook `docs/runbooks/keyboard-verification.md` is revised
by delta only (spec "Changes to the draft rows"); the working tree already carries that revision
(Visible focus in section 4, D-4 / D-5 as `B`, N-5 without the gap note), so the implementor checks
it against the deltas below and fixes only what differs. `implementation.md` already holds the
owner's recorded results; they are kept unless a row changes (spec Steps 2). (2) AC-6: one glob,
`"!.next/dev/**"`, added to `tasks.build.outputs` in `turbo.json`, then the spec's five-step
command check. No script, workflow, app file or new tool; the pass is a manual check
(stage-contract → Manual checks).

## Changes

| #   | File (create / modify)                                         | What and why                                                                                                                                                                                                                                 | AC        |
| --- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `turbo.json` (modify)                                          | `tasks.build.outputs` becomes `[".next/**", "!.next/cache/**", "!.next/dev/**", "dist/**"]`; the exclusion follows `!.next/cache/**`. Nothing else changes; `turbo` stays `2.11.10`.                                                         | AC-6      |
| 2   | `docs/runbooks/keyboard-verification.md` (modify)              | Verify the deltas below are present; fix a missing one. Every other row, ID, action and expected result stays. No run data, screenshot, macOS version or Keyboard-navigation state.                                                          | AC-1…AC-5 |
| 3   | `docs/stories/epic-00/US-00-18-ops/implementation.md` (modify) | Keep the owner's header, group lines and Not met / Not run lists. Update front matter (`inputs` at the versions above); add an AC-6 section: the five check steps, each with its proving line. No result is entered for the owner's columns. | AC-1…AC-6 |

Row 2 deltas (spec "Changes to the draft rows", "Runbook structure"):

- **Section 4:** **Visible focus** (D-03-13): button, link, pill, EN / УКР toggle, menu item and
  Priority option card show a 2px ring in `#cf6a36` with a 1px gap; Name and Description the 2px
  `accent-bright` border, no ring; a control with no cue is `not met`, layer `web`. Applies wherever
  a row lands the focus (answers spec-review F2).
- **F-2:** ring on buttons, links, Priority card; border on Name, Description. **V-1, N-1, N-3:**
  ring. **M-1, M-10:** ring on the first item.
- **M-4, M-5, M-9, D-7c:** expected landings per D-03-10 (languages menu button at 320 px, chosen
  toggle option at 360 px, toggle after Discard); no "record as an observation".
- **D-4, D-5:** mark `B`, no spec citation; focus on the page title `h1`, record in words what it
  shows; neither is `not met` for appearance.
- **N-5:** no "known gap" clause; a Menu-button shrink at 360 px is `not met`, `web`.
- **T-1, F-1, V-2, F-7, T-2, T-5, new F-10…F-12, T-6, V-3:** as in the spec; F-7 is `n/a`
  everywhere with the textarea reason.
- **Marks:** match spec "Checklist rows" per group; a smoke row runs in Safari-default whatever
  its mark (answers F1).
- **`C` rows:** each cited spec under `apps/web/src` exists and proves the whole expected result
  (spec "Covering specs"); one that does not becomes `B`.
- Control names (section 4) checked once against `project-page-header.tsx`, `app-sidebar.tsx`,
  `nav-drawer.tsx` and the `en` messages.
- Prettier on the changed files only.

## Impact

- `turbo.json` is root tooling config; the first `build` after the change is a cache miss (the
  `outputs` are part of the task hash) and older entries are no longer replayed. `dev`, `lint`,
  `typecheck`, `test` unchanged. CI caches only the pnpm store: no CI effect. Other outputs,
  tasks and `distDir` stay (spec Out of scope).
- Nothing under `apps/`, `packages/`, `infra/`, `.github/`, Prisma or `.env` changes.
- US-03-13-ops appends `## Goals` to the runbook; section 5 ends open.
- `n/a` and group-line evidence vs the `infra/AGENTS.md` vocabulary is promoted at
  HUMAN_ACCEPTANCE (context R10).
- REVIEW reads `implementation.md`: a group line without an observation or a missing header field
  counts as not made.

## Migration

None. Local data only (P-1, P-2). The AC-6 check runs against local PostgreSQL (`pnpm db:up`).

## Decisions

- No library, tool or workflow added; no Next.js API used, so no Next.js guide is cited. The spec
  cites `02-guides/building.md` and `upgrading/version-16.md` for `.next/dev`.
- AC-6 step 4 proof: count `.next/dev/` entries in `<hash>-manifest.json` under `.turbo/cache`, or
  `zstd -dc <hash>.tar.zst | tar -t` (spec-review F4); either is accepted, record which.
- Step 2 without a `cache hit` line: AC-6 is `not run` with the reason, never `met`. The first
  build after the change is a miss; the second must hit.
- No ADR: one task's outputs, not a project-wide convention.

## AC → test matrix

AC-1…AC-5 are manual checks (spec Verification); `tests.md` lists them `not met` with steps and
evidence. AC-6 is a command check the implementor runs.

| AC   | Level   | Check / file                                                              | Cases and evidence                                                                                                                                                       |
| ---- | ------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | manual  | runbook marks, covering specs; `implementation.md` header and group lines | every row has a mark, every `C` row names its spec; header: date, role, three exact versions, dev-tools Tab stop; a line with an observation per group and column        |
| AC-2 | manual  | M-1…M-13 at 320 and 360 px                                                | open keys, first-option focus (ring); arrows; Home / End; Enter / Space; Escape to button; Tab closes; typeahead; menu vs toggle; focus after switch (M-4, M-5, M-9)     |
| AC-3 | manual  | F-1…F-12, Create and Edit, 1280 px                                        | Tab / Shift+Tab order; ring and field border (F-2); Enter per FR-051; Ctrl/Cmd+Enter; Cancel asks nothing; Cmd+R / Cmd+W; F-7 `n/a`; F-12 sticky header                  |
| AC-4 | manual  | T-1…T-6, V-1…V-3, D-1…D-8, N-1…N-8                                        | table order and semantics; dialog focus, loop, Escape, return; D-4 / D-5 title in words; leaves with Stay / Discard (D-6b, D-7c); sidebar both states; drawer; T-6, V-3  |
| AC-5 | manual  | Not met and Not run lists                                                 | each `not met`: defect, page, width, column, layer; Safari-default plain-Tab skip is no entry; `git diff --name-only` shows nothing under `apps/`, `packages/`           |
| AC-6 | command | `turbo.json`; spec "AC-6 command check", steps 1–5                        | `turbo.json` build `outputs` hold `!.next/dev/**`; `curl` 200 before and after a `cache hit`; hash named; `.next/dev/` count 0 in the entry; dev server stopped (step 5) |

## Checks

- `pnpm exec prettier --check turbo.json docs/runbooks/keyboard-verification.md docs/stories/epic-00/US-00-18-ops/implementation.md`
- `grep -n '"!.next/dev/\*\*"' turbo.json`: one match inside `tasks.build.outputs`.
- AC-6 steps 1–5 of the spec, run by REVIEW again if `cache hit` can be reproduced (first run after a
  clean cache is a miss; run the build twice); otherwise REVIEW reads the implementor's evidence.
- `git diff --name-only`: nothing under `apps/`, `packages/`, `infra/`, `.github/`; `turbo.json`
  is the only non-doc file.
- `grep -n "known gap\|record as an observation\|visible ring or field border" docs/runbooks/keyboard-verification.md`: no match.
- REVIEW: every spec row ID (S, P, M, F, T, V, D, N) is in the runbook with mark, action, expected
  result; marks match spec "Checklist rows"; no email, hostname, credential or token in any file.
