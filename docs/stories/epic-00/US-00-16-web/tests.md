---
artifact_type: test_report
story: US-00-16-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-30T14:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/plan.md, version: 2 }
---

# US-00-16-web — Tests

## Tests

| AC        | Test file                                            | Test name                                                         | Level     |
| --------- | ---------------------------------------------------- | ----------------------------------------------------------------- | --------- |
| AC-3      | `apps/web/src/components/ui/confirm-dialog.spec.tsx` | wraps an unbroken title and description at 320 px (US-00-16 AC-3) | component |
| AC-5      | check: `git diff --stat -- apps/web/src/messages`    | output is empty (`en.json`, `uk.json` unchanged); passes on entry | check     |
| AC-8      | `apps/web/src/components/layout/brand-link.spec.tsx` | has no horizontal padding below sm and the built one from sm (US-00-16 AC-8) | component |
| AC-1…AC-8 | manual checklist below                               | see "Manual checks"                                               | manual    |

Further `toHaveClass` assertions (plan rows 3-4) are written by IMPLEMENTATION only when a checklist row fails; none can be written before a defect is known (spec O1).

Re-entry (AC-8): the `brand-link.spec.tsx` padding case was rewritten to the new values (plan row 4, human decision), not added.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/components/layout/brand-link.spec.tsx src/components/ui/confirm-dialog.spec.tsx` — exit 1, 1 failed | 15 passed.

- `has no horizontal padding below sm and the built one from sm (US-00-16 AC-8)`: `brand-link.tsx` still has `px-1`, lacks `px-0` (behavior missing).

## Green on entry

- `wraps an unbroken title and description at 320 px (US-00-16 AC-3)`: passes, `confirm-dialog.tsx` already has `wrap-anywhere` from the first IMPLEMENTATION; unchanged.
- Other `brand-link.spec.tsx` cases and the E-1 check (`git diff --stat -- apps/web/src/messages` empty): pass on entry, unchanged.

## Test file hashes

| Test file                                            | SHA-256                                                          |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/components/ui/confirm-dialog.spec.tsx` | a23cc8e4049ca6183b79c61b382c65936fe0893a5f0d93cf60ac4fa446480932 |
| `apps/web/src/components/layout/brand-link.spec.tsx` | 84c6dc67183f3564582fc3bb8728d3ef0763cc897378a6ae2cd74a043c059e81 |

## Manual checks

Status of every row: `not met`. Method: Chrome device toolbar 320 × 640, each row in `en` and `uk` (C5). Evidence: pass or fail per row; screenshot only for a failure. Sample data: normal, plus one extra row with an unbroken 100-character Project name or Full Name (C2).

Steps per row (spec → Manual check — procedure):

- S1 No sideways page scroll; console `document.documentElement.scrollWidth <= clientWidth` (AC-1, AC-3, AC-4).
- S2 Nothing clipped or overlapped; text wraps, no ellipsis (AC-5). A header defect (bar, language control, profile menu) is recorded for AC-7, not fixed (R4).
- S3 Login and Dashboard only: every control reachable without zoom; each target at least 24 × 24 px in the inspector (AC-2, C4).
- S4 At 360, 640, 1024, 1440 px: EPIC-02 or system page vs HTML mockup; EPIC-01 page side by side with a build of 6e8712b (AC-6, C1). Run only for a page this story changed.

Columns: row, states, steps, `en`, `uk`. Every `en` and `uk` cell starts `not met`.

### AuthFrame

| #   | Page                    | States                                                                                                                 | Steps       | en      | uk      |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------- | ------- | ------- |
| A-1 | Login                   | default, field errors, session-expired notice, Google button, Google consent line, Google alert                        | S1 S2 S3 S4 | not met | not met |
| A-2 | Create Account          | default, field errors, password checklist, terms consent, Google, duplicate email; Full Name = 100 unbroken characters | S1 S2 S4    | not met | not met |
| A-3 | Check Your Inbox        | CheckInbox                                                                                                             | S1 S2 S4    | not met | not met |
| A-4 | Forgot Password         | default, sent                                                                                                          | S1 S2 S4    | not met | not met |
| A-5 | Reset Password          | default, errors, invalid link                                                                                          | S1 S2 S4    | not met | not met |
| A-6 | Verify Email            | pending, success, failure                                                                                              | S1 S2 S4    | not met | not met |
| A-7 | Session Expired         | default                                                                                                                | S1 S2 S4    | not met | not met |
| A-8 | Terms, Privacy, Welcome | default                                                                                                                | S1 S2 S4    | not met | not met |

### AppShell

| #   | Page            | States                                                                                                                                     | Steps       | en      | uk      |
| --- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | ------- | ------- |
| B-1 | Dashboard       | default, unverified banner (dismiss control), banner dismissed, drawer open                                                                | S1 S2 S3 S4 | not met | not met |
| B-2 | Account         | verified, unverified (resend, sent, error), load error                                                                                     | S1 S2 S4    | not met | not met |
| B-3 | Projects List   | Active, Archived, All, Empty, Empty · Archived, Loading, Error; 100-char Project name in table                                             | S1 S2 S4    | not met | not met |
| B-4 | Create Project  | default, validation, duplicate name, loading, error, Unsaved Changes dialog                                                                | S1 S2 S4    | not met | not met |
| B-5 | Project Details | Active, Archive dialog (+ pending, error), Archived, Restore (+ pending, error), Loading, Error; 100-char name in title and Archive dialog | S1 S2 S4    | not met | not met |
| B-6 | Edit Project    | default, validation, duplicate name, loading, error, changed elsewhere, Unsaved Changes dialog; 100-char name in title                     | S1 S2 S4    | not met | not met |
| B-8 | Logo link (AC-8)| any shell page (Dashboard, Projects List) at 320 and 359 px: `scrollWidth <= clientWidth` with the header; link padding 0; `sm:` padding from 640 px; target at least 24 px | S1 S3 | not met | not met |
| B-7 | Profile menu    | open with the 100-char Full Name: header-owned, failure goes to AC-7 (R4)                                                                  | S2          | not met | not met |

### Error toast and system pages

| #   | Page                       | States                                                                     | Steps    | en      | uk      |
| --- | -------------------------- | -------------------------------------------------------------------------- | -------- | ------- | ------- |
| C-1 | Error toast                | destructive, warning, info over a shell page, with Close                   | S1 S2    | not met | not met |
| D-1 | System pages in the shell  | Not Found (unknown page, Resource), Access Denied, page Error, Retrying    | S1 S2 S4 | not met | not met |
| D-2 | System pages without shell | Not Found (no usable locale), App error (`global-error`), `[locale]/error` | S1 S2 S4 | not met | not met |

D-2 Not Found without a usable locale is English only: no `uk` cell (R6).

### Closing checks

| #   | Check                                                                                                | Result  |
| --- | ---------------------------------------------------------------------------------------------------- | ------- |
| E-1 | `git diff --stat -- apps/web/src/messages` is empty (AC-5)                                           | not met |
| E-2 | `implementation.md` lists every unfixable or header defect with page, state, width, or "none" (AC-7) | not met |
