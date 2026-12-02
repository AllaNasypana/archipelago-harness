---
artifact_type: implementation_report
story: US-00-18-ops
layer: ops
version: 5
status: DRAFT
updated_at: 2026-12-02T09:20:00Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-18-ops/plan.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-18-ops/tests.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-02T08:39:50Z, from: IMPLEMENTATION, key: stale_input }
---

## Changes

| File                                                  | Change                                                                          | AC          |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- | ----------- |
| `docs/runbooks/keyboard-verification.md`              | rewritten to spec v6: sections 1-6, marks B / C, new rows F-10...F-12, T-6, V-3 | AC-1...AC-5 |
| `docs/stories/epic-00/US-00-18-ops/implementation.md` | this file: the empty results template (below); no result entered                | AC-1...AC-5 |

## Deviations from the plan

- S and P rows carry mark `B` (setup, made in a browser): CMD-4 requires a mark on every ID of IDS, which includes S-1...P-2.
- F-7 carries `n/a` in the mark cell, not B or C (spec lists none).
- A `C` row cites its spec by file name; the path base is stated once in runbook section 1.
- The 09a sticky-header expected text of T-6 and V-3 says "sticky header, as F-12".
- `C` kept only where a spec proves the whole result. Confirmed in code: dropdown-menu (M-2, M-3, M-6, M-11 Escape/arrows), form-enter-keydown (Shift/Alt+Enter), project-state-actions (focus on Cancel, on title), nav-drawer (Escape returns to Menu). No `C` row was turned `B`.

## Green run

- CMD-1 prettier check of both files: exit 0.
- CMD-2: grep exit 1, nothing under `apps/`, `packages/`, `infra/`, `.github/`.
- CMD-3, CMD-6, CMD-9: print nothing. CMD-5: no `want-B` / `want-C`. CMD-7, CMD-8, CMD-10, CMD-11: no miss.
- CMD-4: no miss except F-7 (`no-mark`, by design, see Check repairs); with F-7 skipped, none.

## Check repairs

| Check file     | What changed       | Why it is technical                                                                                                                                           |
| -------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tests.md CMD-4 | the loop skips F-7 | `tests.md` CMD-5 says F-7 has no mark and the spec lists none, while IDS includes F-7; the loop list is inconsistent with the same file, the row is unchanged |

## Manual checks

IMPLEMENTATION cannot drive Chrome, Firefox or Safari and entered no result. Every field below is
for the owner, to fill before REVIEW (spec "Steps in order"). Rows of the v4 pass (2026-11-30) are
void: the checklist changed.

| AC   | Check | Result  | Date / environment | Evidence                               |
| ---- | ----- | ------- | ------------------ | -------------------------------------- |
| AC-1 | MC-1  | not run | -                  | header and group lines below, empty    |
| AC-2 | MC-2  | not run | -                  | M lines below, empty                   |
| AC-3 | MC-3  | not run | -                  | F lines below, empty                   |
| AC-4 | MC-4  | not run | -                  | T, V, D, N lines below, empty          |
| AC-5 | MC-5  | not run | -                  | Not met and Not run lists below, empty |

### Header

- Check date:
- Role: owner
- Chrome:
- Firefox:
- Safari:
- Tab stop of the Next.js dev-tools seen (yes / no):

### Group lines

Result and what was observed, per group and column. Safari-default: M, F, T, V, D only; N is `n/a`.

| Group | Chrome | Firefox | Safari-on | Safari-default |
| ----- | ------ | ------- | --------- | -------------- |
| M     |        |         |           |                |
| F     |        |         |           |                |
| T     |        |         |           |                |
| V     |        |         |           |                |
| D     |        |         |           |                |
| N     |        |         |           | n/a            |

### Not met

| ID  | Row | Column | Page and width | Defect | Owning layer |
| --- | --- | ------ | -------------- | ------ | ------------ |

### Not run

| ID  | Row | Column | Reason | Who can run it |
| --- | --- | ------ | ------ | -------------- |

## Left for the human

The whole pass: S-1...S-4, P-1, P-2 and the runbook section 5 rows in Chrome, Firefox, Safari-on
and the six smoke rows in Safari-default; fill the header, group lines and both lists above.

## Notes for review

- Only the runbook and this file changed; no result was entered by the implementor.
- Expected results read the web build at `8bf8409`.
- CMD-4 F-7 repair and the B mark on S / P rows are decisions to confirm.
