---
artifact_type: review
story: US-00-16-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-30T14:24:41Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/tests.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/implementation.md, version: 6 }
feedback:
  - {
      at: 2026-11-30T14:15:28Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'B-4/B-6 at 320 px: header logo link px-1 causes the scroll; drop px-1 below sm, keep the font size; rest of the header out of scope (AC-7)',
    }
verdict: PASS
---

# US-00-16-web — Review

## Verdict

PASS. All checks pass, and the AC-8 change matches spec AC-8 and plan rows 3–4: one class in `brand-link.tsx` and its rewritten test. The manual checklist, including the new B-8 row and the B-4 re-check, is still for the human to make.

## Previous findings (v2)

| #   | Status                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------- |
| F1  | still open (non-blocking): the manual rows still have no evidence. Carried below.                                             |
| F3  | still open (non-blocking): B-4 is still not reproduced. AC-8 now removes the likely cause (the header logo padding). Carried. |

## Checks

| Command                                                          | Exit | Result                                                                |
| ---------------------------------------------------------------- | ---- | --------------------------------------------------------------------- |
| `pnpm db:up`                                                     | 0    | services up                                                           |
| `pnpm --filter @archipelago/api prisma:generate`                 | 0    | generated                                                             |
| `pnpm --filter @archipelago/web prisma:generate`                 | 0    | generated                                                             |
| `pnpm format:check`                                              | 0    | All matched files use Prettier code style                             |
| `pnpm turbo run lint typecheck test build`                       | 0    | 12/12 tasks; api 1505 passed (82 files); web 4182 passed (279 files)  |
| `pnpm --filter @archipelago/web test:int`                        | 0    | 12 files, 257 tests passed                                            |
| `git diff --stat 6e8712b -- apps/web/src/features/i18n/messages` | 0    | empty: `en.json` and `uk.json` unchanged (AC-5)                       |
| `shasum -a 256` of the two TEST_FIRST files                      | 0    | `a23cc8e4…` and `84c6dc67…` both match `tests.md`, so no test repairs |

The web test count is unchanged from v2 (4182) because the `brand-link` padding case was rewritten, not added (plan row 4, `tests.md` → re-entry note).

## AC coverage

| AC   | Test                                                                                                                                                                                    | Passing                                      |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| AC-1 | manual A-1…A-8, B-1, B-2                                                                                                                                                                | not made: Before accepting                   |
| AC-2 | manual A-1, B-1 (S3)                                                                                                                                                                    | not made: Before accepting                   |
| AC-3 | `confirm-dialog.spec.tsx` "wraps an unbroken title and description at 320 px (US-00-16 AC-3)"; `project-page-header.spec.tsx` "wraps an unbroken back-link label…"; manual B-3…B-6, C-1 | component tests pass; manual not made        |
| AC-4 | manual D-1, D-2                                                                                                                                                                         | not made: Before accepting                   |
| AC-5 | messages diff (above); manual `uk` column                                                                                                                                               | diff passes; manual not made                 |
| AC-6 | manual S4 for the changed pages (B-1…B-8 for the logo; B-3…B-6 for the dialogs and back links)                                                                                          | not made: Before accepting                   |
| AC-7 | `implementation.md` → Not fixed                                                                                                                                                         | present (B-4 open, B-7 profile menu); see F3 |
| AC-8 | `brand-link.spec.tsx` "has no horizontal padding below sm and the built one from sm (US-00-16 AC-8)"; manual B-8                                                                        | component test passes; manual not made       |

## Findings

| #   | Severity     | Part        | File:line                       | Finding                                                                                                                                                                                                                                                                                         | Fix                                                                                              |
| --- | ------------ | ----------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Correctness | `tests.md` Manual checks        | Every manual row is still `not met`, and B-8 is new. Under stage-contract → Manual checks this is non-blocking for a web story whose class changes have component tests.                                                                                                                        | The human makes the checklist at HUMAN_ACCEPTANCE (Before accepting).                            |
| F3  | non-blocking | Correctness | `implementation.md` → Not fixed | The B-4 entry still gives no state, width or element. The AC-8 fix is a plausible cause, because a header that is too wide scrolls every shell page, but nobody has confirmed it.                                                                                                               | The human re-checks B-4 (Before accepting, item 1).                                              |
| F4  | non-blocking | Correctness | `implementation.md` → Changes   | The `ProjectPageHeader` fix is cited as "plan row 3", but in plan v2 row 3 is `brand-link`; the fix falls under rows 5–6. Plan → Impact also asks the implementor to list the two superseded rules (09-styles header line, design README "Header below 360 px"); the report does not list them. | Covered by P2 below and by the README note under For the human. The report text needs no rework. |

No other findings. The diff is 6 files in `apps/web`.

- `brand-link.tsx:16`: `px-1` changes to `px-0`. `sm:px-2`, `text-xl`, `font-semibold` and the ghost variant stay. `cn` (tailwind-merge) also drops the base `px-4`, and the test asserts that `px-4` is absent. `h-10` and the logo keep the target above 24 × 24 px (09a). Focus and keyboard are unchanged (R5).
- The other header files (bar, language control, profile menu) are untouched (R4 narrowed, AC-7).
- The test change is the rewrite the spec and plan row 4 call for, made at TEST_FIRST, so it is not a test repair. Its hash matches `tests.md`.
- No raw color, new shared class, `style={{}}` or string (09-styles, 10-localization). File roles are unchanged (08).
- Security, Boundaries, Contract and Framework do not apply, because no Next.js API, BFF route, session or data changes.

## Promote

- **P1** — `apps/web/docs/patterns/09-styles.md`, the bullet that starts "A user-authored name in an auto-layout table cell…" (line 47). Replace its first sentence with: "A user-authored name in an auto-layout table cell, or in a flex or `inline-flex` item such as a back link or a dialog title or description, uses `wrap-anywhere`. Do not use `break-words`: it leaves the min-content width at the longest word. With `wrap-anywhere` an unbroken name wraps instead of widening the page at 320 px (NFR-006). (US-02-09-web, US-00-16-web)". Keep the rest of the bullet. The index does not change.
- **P2** — `apps/web/docs/patterns/09-styles.md`, the bullet that starts "Below 360 px use `xs:`…" (line 48). Change "(header `px-2`, logo `px-1`, profile `px-0`)" to "(header `px-2`, profile `px-0`; the logo link is `px-0` below `sm`, US-00-16-web)". The index does not change.

## For the human

**Before accepting**

1. **B-4 Create Project and B-6 Edit Project (from Details)**, both with a 100-character Project name, in `en` and `uk`. In Chrome's device toolbar at 320 × 640, S1 should show no sideways scroll now that the logo link has no padding. If B-4 still scrolls, run `[...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth)` and reject with the state, the locale and the first element it returns.
2. **B-8 Logo link (AC-8)** on the Dashboard and Projects List, at 320 px and 359 px:
   - `scrollWidth <= clientWidth`
   - the link's horizontal padding is 0, and from 640 px it is the `sm:px-2` padding
   - the target is at least 24 px
3. The rest of the `tests.md` checklist (A-1…D-2, in `en` and `uk`; D-2 "no usable locale" is `en` only):
   - S1 and S2 for every row.
   - S3 for A-1 and B-1.
   - S4 at 360, 640, 1024 and 1440 px for the changed pages. The one accepted difference is the logo padding from 360 to 639 px (AC-6).
   - B-7 (profile menu with the long Full Name) goes to AC-7 if it fails. It is not fixed here.

**In the diff**: `brand-link.tsx:16`, `confirm-dialog.tsx:47–50`, `project-page-header.tsx:29`.

**Docs to update by hand**: `docs/design/README.md` → "Header below 360 px" still says "the logo link `px-1`". Change it to `px-0` below `sm` (spec AC-8). It is not a pattern topic, so P1–P2 do not cover it.

**Residual risk**: AC-1, AC-2, AC-4 and most of AC-3, AC-5 and AC-8 rest on component tests and code reading until the checklist is made.
