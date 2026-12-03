---
artifact_type: implementation_plan
story: US-03-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T15:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-03-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-03-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
feedback:
  - {
      at: 2026-12-03T14:59:10Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'AC-5 manual check failed at 320 px (uk): the app header overflows. At <= 359 px the header logo shows only the mark; above unchanged. Add to spec and test.',
    }
---

# US-03-03-web — Plan

Paths are under `apps/web/src/`. `F` = `features/goals/`. Spec = `spec.md` (v5); its Design section holds fields, strings and branches, not repeated here.

## Approach

The page becomes a non-async shell with `<Suspense>` and passes `searchParams` unawaited (pattern 06, precedent `EditProjectGate`). The gate awaits it, resolves the origin with a pure util over the already-read Active Projects (R1: no extra call, one neutral banner for every unusable value), and renders the header, optional banner and form, or the no-projects block. The form and hook get two optional props. `project_archived` is mapped in the hook to a Project field error plus a list of refused ids, so the select drops that Project and the other values stay. No api, BFF or api-client change; the cheapest path because eligibility reuses the list the gate reads today. AC-7 (the header overflow found at HUMAN_ACCEPTANCE) is a class-only change: `LogoMark` gets an optional `isCompactBelowXs` prop that hides the app name below the `xs` breakpoint (360 px) with `sr-only xs:not-sr-only`, and `BrandLink` is the only user; the link name and target stay.

## Changes

| #   | File (create / modify)                                  | What and why                                                                                                                                                                                        | AC             |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 1   | modify `F/types.ts`                                     | Add `CreateGoalOrigin` (3 variants, spec Components).                                                                                                                                               | 1,2            |
| 2   | create `F/schemas/create-goal-query-schema.ts`          | `createGoalQuerySchema = z.object({ projectId: z.string().optional().catch('') })`.                                                                                                                 | 1,2            |
| 3   | create `F/utils/create-goal-origin.ts`                  | `resolveCreateGoalOrigin(locale: Locale, projects: ProjectOption[], query: SearchQuery): CreateGoalOrigin`; `SearchQuery` = string-keyed record of string, string[] or undefined (spec Components). | 1,2,6          |
| 4   | modify `F/hooks/use-create-goal-form.ts`                | `useCreateGoalForm({ projects, initialProjectId?, returnHref?, onCreated? })`; behavior per spec Form.                                                                                              | 1,2,4,6        |
| 5   | modify `F/components/create-goal-form.tsx`              | Optional props `initialProjectId`, `returnHref`; pass to hook; `GoalFields projects={offeredProjects}`; Cancel `href={cancelHref}`.                                                                 | 1,2,4,6        |
| 6   | create `F/components/create-goal-no-projects.tsx`       | Server `CreateGoalNoProjects({ locale }: { locale: Locale })`, spec Components.                                                                                                                     | 3,5            |
| 7   | modify `F/components/create-goal-gate.tsx`              | Props `{ params, searchParams }`; branches and markup per spec Components; header moves here.                                                                                                       | 1,2,3,6        |
| 8   | modify `F/components/create-goal-fallback.tsx`          | Add `PageHeader` (Goals link) before the skeleton; fix docblock.                                                                                                                                    | 5 (pattern 06) |
| 9   | modify `app/[locale]/(protected)/goals/create/page.tsx` | Non-async, `PageProps<'/[locale]/goals/create'>`; only Suspense + fallback + gate with `params`, `searchParams`; metadata unchanged.                                                                | 1,2,3,6        |
| 10  | modify `styles/components.css`                          | `.form-column` = `flex w-full max-w-3xl flex-col gap-6`, comment like neighbours (pattern 09).                                                                                                      | 5              |
| 11  | modify `features/projects/components/edit-project.tsx`  | Its column `div` uses `form-column`; nothing else.                                                                                                                                                  | —              |
| 12  | modify `features/i18n/messages/en.json`, `uk.json`      | `goals.create.unavailable.{title,text}`, `noProjects.{title,text,action}` (spec Strings, both files).                                                                                               | 2,3,5          |
| 13  | modify `components/layout/logo-mark.tsx`                | `LogoMark({ name, isCompactBelowXs? })` (default false): when true the name is in a span `sr-only xs:not-sr-only` (spec Components).                                                                | 7              |
| 14  | modify `components/layout/brand-link.tsx`               | Use `LogoMark` with `isCompactBelowXs` instead of `Logo`; rest unchanged.                                                                                                                           | 7              |
| 15  | no change                                               | Spec Components "Unchanged" list, `F/index.ts`, `edit-project-fallback.tsx`.                                                                                                                        | —              |

Order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9; 10–12 anywhere before 7; 13 → 14 independent of the rest. Role per file follows web-patterns §8 (type, schema, pure util, hook, client component, server gate, page, style, strings; 13–14 layout components).

## Impact

- Existing tests change on purpose (spec Form, last bullet; FR-049 and README, not tampering): `use-create-goal-form.spec.tsx` and `create-goal-form.spec.tsx` (`project_archived`: field error + Project focus, no toast, replaces toast/Name-focus cases; hook call uses the object signature), `create-goal-gate.spec.tsx` (props, empty list → block, header now in the gate), `create-goal-fallback.spec.tsx` (has header), `goals/create/page.spec.tsx` (non-async, no header, passes `searchParams`).
- `edit-project.tsx` renders the same markup with a class swap; its specs assert no class and stay green.
- AC-7: `BrandLink` is used only by the signed-in header. `Logo` (`AuthFrame`, `app-error-page`, `global-not-found`) and `LogoMark` without the prop keep the full text (spec-review F8). `logo.tsx` is unchanged and still used elsewhere. Existing `brand-link.spec.tsx` cases stay green: the accessible name is unchanged (sr-only text counts), `textContent` still starts with "Archipelago", the svg stays `aria-hidden`.
- Behavior unchanged: entry without `projectId` (AC-6), field errors, `unexpected` toast, `session_ended`, success `router.replace('/<locale>/goals/<id>')`, validation schema and shared vectors.
- Onboarding reuse (R13): `CreateGoalForm projects onCreated` still works; the hook's new fields are optional.
- Risk: the fallback's back link is Goals and the gate's becomes the Project name (spec Open points; accepted).

## Migration

None (no Prisma, no `bff` schema change, no api-client regeneration).

## Decisions

- No new library. Zod parses `searchParams` (pattern 06, 04 last bullet); `.catch('')` instead of `.catch(undefined)` because AC-2 needs the banner for a present unusable value (R4).
- Next.js: `searchParams` is a Promise and request-time (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` → `searchParams`); `PageProps` global helper (same doc); Suspense around the runtime read (`apps/web/docs/patterns/06-suspense.md`). No config flag, no redirect.
- Refused Projects live in hook state, not a re-read (C2, R7): React Compiler-safe plain state (pattern 01), no effect.
- `.form-column` is the second use of the column set, so it moves to `components.css` (pattern 09); `edit-project-fallback.tsx` keeps its own card.
- AC-7 uses the existing `--breakpoint-xs` (`styles/theme.css`, 360 px) and the `sr-only` / `not-sr-only` utilities as `profile-menu.tsx` does (pattern 09, "Below 360 px use `xs:`"). No new token, class or library; the prop is optional so other `LogoMark` users are untouched. jsdom cannot evaluate media queries, so tests assert the classes (spec-review F10).
- No ADR is needed (spec-review: Conventions OK). Mirrored rule: none changed; no vector set touched (`dependency_spec` v3).

## AC → test matrix

Level key: U unit, C component, R route/page. Files sit next to their subject (pattern 12). Query vectors: absent, usable, uppercase, `''`, non-UUID, unknown, repeated.

| AC      | Level  | Test file                                                | Cases                                                                                                                                                                                  |
| ------- | ------ | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1,2     | U      | `F/schemas/create-goal-query-schema.spec.ts` (new)       | absent → `undefined`; `'x'` kept; `''` kept; array → `''`; non-string → `''`                                                                                                           |
| 1,2,6   | U      | `F/utils/create-goal-origin.spec.ts` (new)               | absent → goals; usable → project, href from list id; uppercase, `''`, non-UUID, unknown, array → unavailable; `uk` hrefs                                                               |
| 1,2,3,6 | C      | `F/components/create-goal-gate.spec.tsx`                 | load error; empty list ± `projectId` → block only; usable → name link, props; unusable → one banner, Goals; none → no banner; en/uk                                                    |
| 3       | C      | `F/components/create-goal-no-projects.spec.tsx` (new)    | title/text; primary link `/en/projects/create` and `/uk/…`; uk strings                                                                                                                 |
| 1,2,4,6 | U      | `F/hooks/use-create-goal-form.spec.tsx`                  | preselected; preselection no change; changed Project is; `project_archived` → error, option removed, others kept, no toast, focus; Cancel target; `unexpected`; success                |
| 1,2,4,6 | C      | `F/components/create-goal-form.spec.tsx`                 | preselected, changeable; Cancel `href`; `project_archived` → alert under Project, option gone, values kept, no toast; next submit required                                             |
| 2       | C      | `F/components/create-goal-gate.spec.tsx`                 | banner is server-rendered, no client state                                                                                                                                             |
| 1,2,3,6 | R      | `app/[locale]/(protected)/goals/create/page.spec.tsx`    | sync; one Suspense; fallback; gate gets `params`, unawaited `searchParams`; metadata en/uk                                                                                             |
| 5       | C      | `F/components/create-goal-fallback.spec.tsx`             | header with Goals back link, heading, subtitle (en/uk); skeleton and `role="status"` kept                                                                                              |
| 5       | U      | `features/i18n/utils/messages.spec.ts` (existing parity) | five new keys in en and uk (run only)                                                                                                                                                  |
| 7       | C      | `components/layout/brand-link.spec.tsx`                  | name span has `sr-only xs:not-sr-only`; name and href unchanged en/uk; existing cases stay                                                                                             |
| 7       | C      | `components/layout/logo-mark.spec.tsx`                   | prop set: name span `sr-only xs:not-sr-only`, text in DOM; default: no `sr-only`, no `xs:` class                                                                                       |
| 5,7     | Manual | `docs/stories/epic-03/US-03-03-web/tests.md` row         | 320 px, en and uk, four new states (spec Open points): no horizontal scroll; header mark only at 320, full at 360. Evidence: screenshot or `scrollWidth <= 320`. `not met` until made. |

AC-4 "also when no Project is left" is the empty-select cases in hook and form rows. AC-5 strings half is the parity run plus the gate/no-projects uk cases; its 320 px half depends on AC-7 and is the manual row.

## Checks

- `pnpm --filter @archipelago/web prisma:generate` first, then `pnpm --filter @archipelago/web lint`, `typecheck`, `test`.
- `pnpm format:check` on the changed files (CSS, JSON, TS).
- `pnpm --filter @archipelago/web build` (the page's `searchParams` and Suspense boundary must not fail prerender).
- Manual: the 320 px check above in `en` and `uk` (and the logo at 360 px), in `pnpm dev` with a Project open from `/<locale>/goals/create?projectId=<id>`; evidence recorded by IMPLEMENTATION if its tools allow, else listed "Before accepting".
