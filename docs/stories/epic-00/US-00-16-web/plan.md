---
artifact_type: implementation_plan
story: US-00-16-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-30T14:25:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/spec-review.md, version: 3 }
feedback:
  - {
      at: 2026-11-30T14:15:28Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'B-4/B-6 at 320 px: the header logo link px-1 causes the scroll; drop px-1 below sm, keep the font size; rest of the header out of scope',
    }
---

# US-00-16-web — Plan

## Approach

A layout-only pass. One fix is known from the code: `ConfirmDialog` renders the Archive intro, which carries a 100-character unbroken Project name (BR-007), in a `Dialog.Description` with no wrap class. Adding `wrap-anywhere` to the title and description wraps it and changes nothing while the text fits (AC-6). `wrap-anywhere` is already used in `project-table.tsx` (09-styles). Every other overflow is found by the manual 320 px checklist (spec → Inventory, procedure). Each further fix is one scoped class in the component that owns the text, with a `toHaveClass` assertion in that component's spec (R1, R2). The human's acceptance comment adds one header change (spec AC-8): `BrandLink` drops its horizontal padding below `sm` (`px-1` → `px-0`, `sm:px-2` and `text-xl` kept), which removes the 320 px scroll. Any other header defect and anything a class cannot fix are listed in `implementation.md` under AC-7, not fixed. No new class, component, token or string.

## Changes

| #   | File (create / modify)                                                                                       | What and why                                                                                                                                                                                                                                                                                      | AC         |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | modify `apps/web/src/components/ui/confirm-dialog.tsx`                                                       | Add `wrap-anywhere` to the `className` of `Dialog.Title` (`section-title wrap-anywhere`) and `Dialog.Description` (`text-sm text-foreground wrap-anywhere`). No signature change. Covers the Archive intro (`projects.details.archiveDialog.intro`) and the Unsaved Changes dialog.               | AC-3, AC-5 |
| 2   | modify `apps/web/src/components/ui/confirm-dialog.spec.tsx`                                                  | Add one case: title (by role heading or text) and description (by text) have class `wrap-anywhere`. Existing cases unchanged.                                                                                                                                                                     | AC-3       |
| 3   | modify `apps/web/src/components/layout/brand-link.tsx`                                                       | In the `cn(...)` string change `px-1` to `px-0`; `sm:px-2`, `text-xl`, `font-semibold` and `buttonVariants({ variant: 'ghost' })` stay. `px-0` also makes `tailwind-merge` drop the variant's `px-4`. No other header file.                                                                       | AC-8, AC-1 |
| 4   | modify `apps/web/src/components/layout/brand-link.spec.tsx`                                                  | Update the case "has the narrow padding below sm…" (US-00-13-web AC-5): rename it to the new values; assert `px-0` and `sm:px-2` present, `px-1`, `px-2` and `px-4` absent. Other cases unchanged. Follows the human decision, not a hidden defect.                                               | AC-8       |
| 5   | modify, only if a checklist row fails: the file that owns the failing text (no header file except row 3, R4) | One class (`wrap-anywhere`, `min-w-0`, `flex-wrap`, `w-full`, or an `xs:`/`sm:` variant) so nothing changes from 360 px up. A frame fix (`AuthFrame`, `AppShell`, `PageStateBlock`) is asserted once on the frame, not per page. Each is recorded in `implementation.md` with page, state, width. | AC-1…AC-5  |
| 6   | modify, only with row 5: that component's own `*.spec.tsx`                                                   | One `toHaveClass` assertion per added class on the element found by role or text (model: `project-table.spec.tsx` line 258). Existing assertions never weakened.                                                                                                                                  | as row 5   |
| 7   | create `docs/stories/epic-00/US-00-16-web/implementation.md` (IMPLEMENTATION writes it)                      | Result of the checklist, class fixes made, and the AC-7 list (page, state, width) including any other header defect, e.g. the truncated profile menu label, and whether `px-0` alone removed the header scroll (else the remainder goes to AC-7).                                                 | AC-7       |

Not changed: `en.json`, `uk.json`, header files other than `brand-link` (bar, language control, profile menu), table `display` / `hidden sm:table-cell` (R8), shared styles, route handlers, schemas.

## Impact

- `ConfirmDialog` is shared by the Archive, Restore and Unsaved Changes dialogs; `wrap-anywhere` (`overflow-wrap: anywhere`) alters nothing while text fits, so layout from 360 px up stays as is (AC-6). Existing `confirm-dialog.spec.tsx` and the dialog specs of `projects` stay green.
- A target-size fix (under 24 × 24 px, AC-2) follows the same scoping rule as every class fix: a padding or `min-h` class limited below `xs:`/`sm:` so wider looks stay unchanged (spec F6). A variant's `size` is not changed.
- `project-table-frame` uses `overflow-hidden` (spec O2): clipping, not scrolling, is caught by procedure step 2.
- `BrandLink` is the link in every shell page: from 360 to 639 px it is 4 px less padding on each side (8 px total) than at base 6e8712b; 640 px up and the font size are unchanged (AC-6 exception). Its target stays at least 24 px (`h-10`, logo width).
- Superseded rules (spec F7): the last bullet of `09-styles.md` ("logo `px-1`") and the README sentence under "Header below 360 px". The plan does not edit them (an owner or `HUMAN_ACCEPTANCE` promotion updates them to `px-0 sm:px-2`); the implementor lists both in `implementation.md`.
- Keyboard, focus and Tab order are untouched (R5).

## Migration

None.

## Decisions

- No library, pattern or Next.js API is introduced; no Next.js doc is cited (spec → Route). `wrap-anywhere` and `xs:` already exist in the codebase (09-styles, US-02-09-web, US-00-13-web).
- No automated browser test (D-03-01 item 6; Playwright is not approved, R1): the 320 px check is manual, the class fixes are `toHaveClass` unit assertions.
- Fix by wrapping rather than `truncate` (C3): text is never ellipsized. What wrapping cannot fix goes to AC-7.

## AC → test matrix

| AC   | Test level                  | Test file                                                                 | Cases                                                                                                                                              |
| ---- | --------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | manual, `en`                | `tests.md` checklist: `AuthFrame` + Dashboard/Account rows                | each Inventory row at 320 px: `scrollWidth <= clientWidth`; 100-char Full Name in Create Account; Google button, alerts, banner                    |
| AC-1 | component (per added class) | owning component spec, only if a row fails                                | `toHaveClass` of each added class                                                                                                                  |
| AC-2 | manual, `en`                | `tests.md` checklist: Login and Dashboard rows                            | email form, Google, alerts, links; header, drawer, banner dismiss; every target at least 24 × 24 px in the inspector (C4)                          |
| AC-3 | component                   | `apps/web/src/components/ui/confirm-dialog.spec.tsx`                      | title has `wrap-anywhere`; description has `wrap-anywhere`; existing dialog cases still pass                                                       |
| AC-3 | manual, `en`                | `tests.md` checklist: EPIC-02 rows                                        | Projects List states, Create/Edit/Details states, Archive and Unsaved Changes dialogs, error toast, 100-char Project name in table, title, dialog  |
| AC-4 | manual, `en`                | `tests.md` checklist: system pages in and out of the shell                | Not Found (page, Resource), Access Denied, Error, Retrying, `global-error`, `[locale]/error`                                                       |
| AC-5 | manual, `uk`                | `tests.md` checklist: every row repeated in `uk`                          | no horizontal scroll; text wraps with no ellipsis; Global Not Found is `en` only (R6)                                                              |
| AC-8 | component                   | `apps/web/src/components/layout/brand-link.spec.tsx`                      | link has `px-0` and `sm:px-2`; no `px-1`, `px-2`, `px-4`; `text-xl` and `font-semibold` still present; other cases pass                            |
| AC-8 | manual, `en` and `uk`       | `tests.md` checklist: any shell page at 320 px (Dashboard, Projects List) | `scrollWidth <= clientWidth` with the header; logo link padding 0 at 320 and 359 px, `sm:` padding from 640 px; target at least 24 px              |
| AC-5 | check                       | `git diff --stat` of `apps/web/src/messages/`                             | `en.json` and `uk.json` unchanged                                                                                                                  |
| AC-6 | manual                      | `tests.md` checklist: 360, 640, 1024, 1440 px                             | EPIC-02 and system pages vs HTML mockup; EPIC-01 pages side by side with a build of 6e8712b (C1); only difference: logo link padding at 360-639 px |
| AC-7 | manual (report)             | `implementation.md` section "Not fixed"                                   | each unfixable defect or header defect other than the logo padding has page, state, width; or "none"                                               |

Manual rows go to `tests.md` as `not met` with exact steps (spec → Manual check); IMPLEMENTATION performs them only if its tools can drive a browser, otherwise the human does at HUMAN_ACCEPTANCE ("Before accepting").

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint typecheck test`.
- `pnpm format:check` on changed files.
- `git diff --stat -- apps/web/src/messages` is empty (AC-5).
- `pnpm --filter @archipelago/web build` before the PR.

## Feedback addressed

| Comment (HUMAN_ACCEPTANCE, 14:15:28Z)                  | Change                                                                                                                                                      |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Logo link `px-1` causes the 320 px scroll; fix it here | Changes rows 3 and 4 (`brand-link.tsx` `px-0`, its spec updated incl. `px-4` absent, spec F10); AC-8 rows in the matrix; Impact notes AC-6 exception and F7 |
| Rest of the header stays out of scope                  | Row 5 and "Not changed" exclude every other header file; AC-7 report unchanged                                                                              |
