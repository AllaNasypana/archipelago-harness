---
artifact_type: review
story: US-03-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T15:07:39Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-03-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-03-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/tests.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-03T14:59:10Z, from: HUMAN_ACCEPTANCE, comment: 'AC-5 failed at 320 px (uk): header overflow; AC-7 added (header logo shows only the mark below 360 px).' }
verdict: PASS
---

# US-03-03-web — Review

Diff: `git diff e1f926e -- apps packages infra .github` plus 6 untracked files; 25 files, all in `apps/web/src`. No generated file touched. Round 2 adds `logo-mark.tsx`, `brand-link.tsx` and their specs; the goals files are unchanged since version 1 and were reviewed again as part of the whole diff.

## Verdict

PASS — every check passes, AC-1 to AC-7 have passing tests, all 10 test hashes match `tests.md` v2, and no finding is blocking. The manual 320/360 px check (AC-5, AC-7) still has no evidence and is for the human.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | All matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 88 files / 1686 tests, web 321 files / 5107 tests passed; web lint 0 errors, 2 pre-existing warnings |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 260 tests passed |

`format:check` and `implementation.md`: the script checks only `apps/**/*.{ts,tsx,mjs,json}`, `packages/**/*.{ts,mjs,json}` and root `*.{json,mjs,ts}` (root `package.json`). Markdown under `docs/` is outside it, so the reported `prettier --check` failure of `implementation.md` does not affect `format:check` or CI. It is not a finding.

Build output: the compiled CSS (`.next/static/chunks/*.css`) contains the `xs:not-sr-only` rule, so the `xs` variant is generated.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `create-goal-origin.spec.ts` (usable → project, href from list id, en/uk); gate spec "usable projectId" (name back link, form props); form spec "preselected Project" (selected, changeable, sent, Cancel href/push); hook spec (preselection, Cancel target); leave guard silent for preselection alone | yes |
| AC-2 | `create-goal-query-schema.spec.ts` (absent, `''`, array, non-string); origin spec (`''`, non-UUID, unknown, uppercase, array → unavailable + Goals); gate spec: one banner, same text for 5 values, en/uk, above the card, outside the form | yes |
| AC-3 | gate spec "without an Active Project" ± `projectId` (block only, no banner) and load error ± `projectId`; `create-goal-no-projects.spec.tsx` (en/uk, one link to `/<locale>/projects/create`) | yes |
| AC-4 | form spec "Project archived meanwhile": error en/uk under Project, focus, option dropped, values kept, no toast; preselected refused; last Project → empty select, then required error; hook spec equivalents | yes |
| AC-5 | strings: `messages.spec.ts` parity + uk gate / no-projects / fallback cases; 320 px: manual row in `tests.md`, **not made** (N1) | strings yes; 320 px no evidence |
| AC-6 | gate spec "without projectId"; origin spec absent → goals; unchanged form/hook cases (manual choice, guard, success `/goals/[id]`) | yes |
| AC-7 | `brand-link.spec.tsx`: name span `sr-only xs:not-sr-only` en/uk inside the link, mark visible; href `/uk/dashboard` and name "Archipelago, Дашборд" unchanged. `logo-mark.spec.tsx`: prop set → classes, text in DOM; no prop and `false` → no `sr-only`/`xs:`; mark `aria-hidden`. Visual 320/360 px: manual row, **not made** (N1) | classes yes; visual no evidence |

## Findings

Version 1 had no blocking finding; nothing to mark resolved.

Test repairs: all 10 spec files match the SHA-256 in `tests.md` v2. Round 2 lists no repair, and none was needed. The round 1 repairs (gate, fallback, form, hook) were checked in version 1 and are already part of the v2 hashes.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Correctness (manual) | `tests.md` → Manual check | AC-5 (four states at 320 px) and AC-7 (logo at 320/359/360 px) have no evidence in `en` or `uk`; no browser in IMPLEMENTATION. jsdom tests cover the strings and the classes | The human makes the check at HUMAN_ACCEPTANCE (For the human) |
| N2 | low | Readability | `features/goals/components/create-goal-gate.tsx:25-56` | The same `PageHeader` (title, subtitle) is written twice: `goalsHeader` and the origin header | Optional: one header built from `href` and label, with Goals as the default |
| N3 | low | Readability | `features/goals/utils/create-goal-origin.ts:5` | `SearchQuery` re-spells the `searchParams` record type that the gate props and `editReturnTarget` also spell out | Optional, later: one shared query type once a third feature needs it (pattern 08 Shared code) |
| N4 | low | Framework | `plan.md` → Decisions | `PageProps` is cited to `03-file-conventions/page.md`, but the helper is documented in `01-getting-started/03-layouts-and-pages.md`. Usage is correct | None in code |

Checked with no finding:

- **AC-7.** `LogoMark` adds an optional, defaulted prop (`logo-mark.tsx:2-8`). Only `BrandLink` passes it. `Logo`, `AuthFrame`, `app-error-page` and `global-not-found` keep the full name. An `sr-only` span is out of flex flow, so no extra gap is left. The link's accessible name and target are unchanged (FR-045 per spec-review F9). The change follows pattern 09 "Below 360 px use `xs:`", with the same `sr-only`/`*:not-sr-only` precedent as `profile-menu.tsx`. The docblock states the intent, there is no raw value and no new token, and pattern 01 is respected (no hooks).
- **Patterns 06, 04, 07, 08, 09, 09a, 10, 10a, 01** on the goals files, as in version 1:
  - the page is not `async`; the gate awaits `searchParams` inside `<Suspense>`;
  - no query value becomes a path;
  - `project_archived` is a field error, not a toast;
  - `.form-column` sits in `components.css` and `edit-project.tsx` drops its copied set;
  - every new string exists in `en` and `uk`.
- **Security.** Props carry no token or cookie. The Project name renders as text. NestJS stays the authority (GOAL-AC-40, GOAL-AC-44, NFR-002, ADR-011).
- **Scope.** The diff is web only. `edit-project.tsx` is plan Changes #11; `logo-mark.tsx` and `brand-link.tsx` are #13 and #14.

## Promote

- `P1` — `apps/web/docs/patterns/09-styles.md`, the bullet "A page form sits in `card form-card` …" (US-03-01-web): append "A page form with a banner above its card sits in `.form-column` (`components.css`: the `max-w-3xl` column, `gap-6`); the banner is a sibling of the card, never inside the form. (US-03-03-web)". No new index line (§9 already covers styles).
- `P2` — `apps/web/docs/patterns/09-styles.md`, the bullet "Below 360 px use `xs:` …" (US-00-13-web): after "The Menu button is `shrink-0`." insert "Below `xs` the logo link shows only the mark: `LogoMark isCompactBelowXs` keeps the name as `sr-only xs:not-sr-only`, so the link name stays; auth and error pages keep the full logo. (US-03-03-web)". This edits an existing rule (spec-review F9), so there is no new index line.
- Module map, `docs/architecture/module-map.md` → Web features, row `goals` (changed):
  `| \`goals\` | Goal Details page (read on the server), Create Goal page (from the list or from a Project via \`?projectId=\`) and its reusable form (\`onCreated\`, D-01-09); later Goals pages and edit forms, Update Progress, Progress History | delivered | EPIC-03, 05 |`

## For the human

**Before accepting** (AC-5 NFR-006, AC-7). Run `pnpm dev` and repeat every step in `/en/` and `/uk/`. For each step, take a screenshot or run `document.documentElement.scrollWidth <= 320` in the console.

1. Width 320 px, `/<locale>/goals/create?projectId=<id>` for an Active Project with a long unbroken name. The back link wraps; there is no horizontal scroll.
2. Width 320 px, `/<locale>/goals/create?projectId=abc`. The warning banner wraps; there is no horizontal scroll.
3. Width 320 px, a Workspace with no Active Project. The "Create a project first" block shows; there is no horizontal scroll.
4. Width 320 px, open the form, archive the selected Project in another tab, then submit. The error shows under Project; there is no horizontal scroll.
5. Header logo:
   - at 320 px and at 359 px, only the mark shows, with no "Archipelago";
   - at 360 px, the mark and "Archipelago" show;
   - the link still opens the Dashboard; a screen reader names it "Archipelago, Dashboard" (uk "Archipelago, Дашборд");
   - the sign-in page and an error page still show the full logo.

If step 1–4 still scroll in `uk`, the cause lies outside the logo (Menu button, language control, profile). Record which element is too wide.

Look at in the diff:

- `use-create-goal-form.ts`: the `project_archived` branch replaces the US-03-01-web toast (FR-049 / README).
- `create-goal-gate.tsx`: the back link label changes from "Goals" (fallback) to the Project name when the gate streams in (spec Open points).
- `logo-mark.tsx` / `brand-link.tsx`: every signed-in page now has the compact logo below 360 px, not only Create Goal.

Residual risks:

- An uppercase UUID gets the banner (deliberate).
- Refused Projects stay hidden only for the life of the page.
- The 320 px fix has been checked only in jsdom, through the classes, until steps 1–5 above are done.

Follow-ups:

- US-03-10-web adds the Create Goal button on Project Details.
- The owner may update `docs/design/README.md` → App shell "Header below 360 px" to say that the logo shows only the mark below 360 px (spec-review F9).
