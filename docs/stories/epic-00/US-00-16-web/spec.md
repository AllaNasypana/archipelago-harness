---
artifact_type: specification
story: US-00-16-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-30T14:16:13Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-16-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-30T13:01:18Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-11-30T14:15:28Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'B-4/B-6 at 320 px: the scroll comes from the header logo link (px-1); fix it here: drop px-1 below sm, keep the font size; rest of the header stays out of scope (AC-7)',
    }
---

# US-00-16-web — Fit the delivered pages at 320 px

## Summary

A layout-only pass (D-03-01 item 2, BRD D33) over the 12 EPIC-01 pages, the 4 EPIC-02 pages and
the three system pages. Reading the code found one certain overflow (a long Project name in the
Archive dialog), fixed by a class change. Everything else is verified by a manual checklist at
320 px in `en` and `uk`, with a class fix and a `toHaveClass` assertion for each further overflow
the checklist finds. In the header only the logo link's padding below `sm` changes (R4 narrowed by
the human at acceptance); any other header defect is reported, not fixed.

## Acceptance criteria

- **AC-1** Given each EPIC-01 page (Login, Create Account, Forgot Password, Check Your Inbox, Reset
  Password, Verify Email, Session Expired, Terms, Privacy, Welcome, Dashboard, Account) in each
  state in the Inventory, including the Google button, alerts, banners and an unbroken
  100-character Full Name where one is shown (C2), when the viewport is 320 px, then the page has
  no horizontal page scroll. _(NFR-006, D33)_
- **AC-2** Given Login and the Dashboard at 320 px, then every control and text is visible without
  horizontal scroll or zoom, nothing is clipped or overlapped, and every control has a target of
  at least 24 × 24 px: Login covers the email form, Google, alerts and links; the Dashboard covers
  the header, the drawer, the banner and its dismiss control (C4). _(NFR-006, NFR-005)_
- **AC-3** Given each EPIC-02 page (Projects List, Create Project, Project Details, Edit Project)
  in each state in the Inventory, including the Archive and Unsaved Changes dialogs, an error
  toast and an unbroken 100-character Project name (C2), at 320 px, then there is no horizontal
  page scroll and every action can be reached. _(NFR-006, BR-007)_
- **AC-4** Given Not Found, Access Denied and Error, inside and outside the app shell, at 320 px,
  then there is no horizontal page scroll. _(NFR-006)_
- **AC-5** Given AC-1…AC-4 in `uk`, then they hold as well; a text wraps and is never truncated
  (C3), and `en.json` and `uk.json` are unchanged. Global Not Found is English only and has no
  `uk` row (R6). _(FR-044)_
- **AC-6** Given a page this story changes, when it is viewed at 360, 640, 1024 and 1440 px, then
  an EPIC-02 or system page matches its HTML mockup and an EPIC-01 page looks the same as the
  build at base commit 6e8712b, side by side (C1); the one accepted difference is the logo link's
  4 px narrower padding from 360 to 639 px (AC-8). _(design README → Foundations "Mobile")_
- **AC-7** Given an overflow, clip or truncation that a class change cannot fix, or one in the
  header other than the logo link's padding (bar, language control, profile menu; R4), then it is
  listed in `implementation.md` with its page, state and width and is not fixed here; a backlog
  amend splits it off (R3, C3). _(story Notes)_
- **AC-8** Given any page in the app shell at 320 px, then the header logo link has no horizontal
  padding below `sm` and its `sm:` padding and `text-xl` font size are unchanged, so the header no
  longer causes a horizontal page scroll (B-4, B-6). _(NFR-006; human decision at acceptance, R4
  narrowed)_

## Out of scope

- Any wording change in `en` or `uk` (C3); a clip that wrapping cannot fix goes to AC-7.
- The header — bar, language control and profile menu (FR-045, US-00-13-web) — at 320 px:
  checked, not changed; a failure goes to AC-7 (R4). Sole exception: the logo link padding (AC-8). This includes the profile menu label, which
  truncates a long Full Name today.
- EPIC-01 keyboard behaviour (D-03-01, R5); Safari and Firefox (US-00-18-ops, C5).
- Add Contribution and Reflection of NFR-006 (R10); automated browser tests (D-03-01, R1).
- A new breakpoint token (R9); a new shared class or component (story Notes, R3).
- Extra rows with a long email: C2 covers names only; emails are checked with the normal sample
  data of their rows.
- `FR-045` below 360 px (the language dropdown) is only observed: it is the header's.

## Design — web

### Route

No route, file convention or Next.js API is added or changed, so no Next.js doc is cited. The
frames are not restructured: `AuthFrame`, `AppShell` and the bare system frame keep their markup.

### Components

Fixes are Tailwind class additions inside the component that owns the text (09-styles: one-use
styles stay in JSX; no new shared class). Frames first: a frame fix covers every page in it.

| File                                                                                | Change                                                                                                                           | Why                                                                                                          |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `components/ui/confirm-dialog.tsx`                                                  | `Dialog.Title` and `Dialog.Description` get `wrap-anywhere`                                                                      | `Archive` intro carries the Project name (`projects.details.archive.intro`, 100 characters unbroken, BR-007) |
| `components/layout/brand-link.tsx`                                                  | `px-1` → `px-0`; `sm:px-2`, `text-xl`, `font-semibold` and the ghost variant kept (AC-8)                                         | `a.h-10.px-1.text-xl` widens the header at 320 px (human, at acceptance)                                     |
| further file named by a failed checklist row (AC-1…AC-4), no other header file (R4) | one class change (`wrap-anywhere`, `min-w-0`, `flex-wrap`, `w-full`, an `xs:` or `sm:` variant), recorded in `implementation.md` | a defect found by the manual check                                                                           |

- Every added class is scoped so nothing changes from 360 px up (AC-6): `wrap-anywhere`,
  `min-w-0` and `max-w` change nothing while the text fits; a layout class uses `xs:` (360 px) or
  `sm:` to keep the current look above it (R9). `hidden sm:table-cell` and table `display` are
  never touched (R8).
- Tests (R1, R2, ADR-001): for each added class, a `toHaveClass` assertion on the element found by
  role or text, in the component's own spec (model: `project-table.spec.tsx`). Existing
  assertions are never weakened. A fix to a frame asserts the frame's class once, not per page.
- `brand-link.spec.tsx` "has the narrow padding below sm…" (US-00-13-web AC-5) is updated to the
  new values: `px-0` and `sm:px-2` present, `px-1` and `px-2` absent. This follows the human
  decision, not a defect being hidden; its other cases stay as they are.

### Inventory — what the checklist covers

Check data: normal sample data plus one extra row per name-bearing page with an unbroken
100-character Project name or Full Name (C2). `tests.md` holds one checklist, grouped by frame, row
= page × state, each in `en` and `uk` at 320 px (C5).

| Frame                           | Page × states                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Notes                                                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthFrame` (content ≈ 248 px)  | Login: default, field errors, session-expired notice, Google button, Google consent line, Google sign-in alert. Create Account: default, field errors, password checklist, terms consent, Google, duplicate-email, `CheckInbox`. Forgot Password: default, sent. Reset Password: default, errors, invalid link. Verify Email: pending, success, failure. Session Expired. Terms, Privacy, Welcome                                                                                                                                                 | Full Name field of Create Account takes the 100-character value (input scrolls inside)                                                                                 |
| `AppShell` (`main` 288 px wide) | Dashboard: default, unverified banner, banner dismissed, drawer open. Account: verified, unverified (resend, sent, error), load error. Projects List: Active, Archived, All, Empty, Empty · Archived, Loading, Error. Create Project: default, validation, duplicate name, loading, error, Unsaved Changes dialog. Project Details: Active, Archive dialog (+ pending, error), Archived, Restore (+ pending, error), Loading, Error. Edit Project: default, validation, duplicate name, loading, error, changed elsewhere, Unsaved Changes dialog | Header: logo link per AC-8; profile menu open with the long Full Name goes to AC-7 (R4); 100-character Project name in the table, title, Archive dialog and Edit title |
| Error toast                     | Each tone (destructive, warning, info) over a page of the shell, with Close                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | No toast text carries a name today; the row checks width and Close                                                                                                     |
| System pages in the shell       | Not Found (unknown page, Resource), Access Denied, page Error, Retrying                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `PageStateBlock` `.card`                                                                                                                                               |
| System pages without the shell  | Not Found (no usable locale, `en` only), App error (`global-error`), `[locale]/error`                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `AuthFrame` `bare`                                                                                                                                                     |

### Manual check — procedure (rows in `tests.md`, status `not met` until made)

Chrome device toolbar at 320 × 640, one row per Inventory line and locale (C5):

1. No horizontal page scroll: the page does not scroll sideways, and
   `document.documentElement.scrollWidth <= clientWidth` in the console (AC-1, AC-3, AC-4).
2. Nothing clipped or overlapped: all text and controls are visible whole; a text wraps, none ends
   in an ellipsis (AC-5). A failure in the header other than the logo link (bar, language control,
   profile menu, e.g. its truncated Full Name) is recorded under AC-7, not fixed (R4).
3. Login and Dashboard "fully usable": every control reachable by touch without zoom; each target
   measures at least 24 × 24 px in the element inspector (AC-2, C4).
4. At 360, 640, 1024 and 1440 px, an EPIC-02 or system page is compared with its HTML mockup; an
   EPIC-01 page is compared side by side with a build of base commit 6e8712b (AC-6, C1).

Evidence: pass or fail per row; a screenshot only for a failure (C5). The implementor makes the
checklist if its tools can drive a browser; otherwise the human makes it at `HUMAN_ACCEPTANCE`
as "Before accepting" (stage-contract → Manual checks).

### Form

None added or changed; validation, Zod schemas and shared vectors are untouched.

### UI states

No state is added or removed. Loading, empty, error and disabled states are checked as Inventory
rows, not redesigned.

### Design

- Reference: design README → Foundations "Mobile" (one column below `sm`, no horizontal scroll at
  320 px), mockups `epic-02-projects/01…04` and `system-pages/01…03`; EPIC-01 PNG boards are
  content only and not the AC-6 reference (C1).
- No token, class or component is added. Reused: `wrap-anywhere` (09-styles, US-02-09-web), `xs:`
  (US-00-13-web), `.page-column`, `.form-actions`.

### Strings

None. `en.json` and `uk.json` stay unchanged (C3, R11).

### BFF and data

None. No route handler, api client call or session effect changes.

### Accessibility

- Targets of at least 24 × 24 px (09a, WCAG 2.5.8) are checked, not changed; a control under 24 px
  at 320 px is a failed row fixed by a class (for example `size` of an existing variant is not
  changed; a padding or `min-h` class is).
- Focus, Tab order and keyboard behaviour are not touched (R5); a wrap class cannot change them.
- Status stays conveyed by text and icon, never color alone (NFR-005); nothing here changes color.

## Open points

- **O1** No browser was available while writing this spec, so the Inventory flags only what the
  code shows. The checklist, not this spec, decides further fixes (AC-7 bounds them).
- **O2** `project-table-frame` uses `overflow-hidden`: an overflow there clips instead of
  scrolling, so row 2 of the procedure (clipping), not row 1, catches it.
- **O3** AC-8 follows the human's literal "below `sm`". `px-0 xs:px-1 sm:px-2` would keep 360 px
  unchanged too; it is not chosen because the human named `px-0 sm:px-2` and that is a new choice.

## Feedback addressed

| Comment (HUMAN_ACCEPTANCE, 14:15:28Z)                        | Change                                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| B-4/B-6 scroll comes from the header logo link `px-1`        | AC-8 added; Components row for `brand-link.tsx` (`px-1` → `px-0`, `sm:px-2` and `text-xl` kept); its existing padding test updated to match |
| Narrow R4 to this one class change; rest of the header stays | Summary, AC-7, Out of scope, Inventory and procedure step 2 now except only the logo link; language control and profile menu stay AC-7      |
