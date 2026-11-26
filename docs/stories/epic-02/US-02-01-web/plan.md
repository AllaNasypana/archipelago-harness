---
artifact_type: implementation_plan
story: US-02-01-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-26T17:08:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-11-26T15:07:52Z, from: REVIEW, key: plan_gap }
---

# US-02-01-web — Implementation plan

Paths under `apps/web/src/`; "spec" = `spec.md` (v4, H2).

## Approach

Move the shared client helpers (AC-7), then build `features/projects` bottom-up per spec Components, plus `Textarea` sharing one surface home with `Input`. Server side: one `lib/api` adapter typed by the generated DTO and one `withSameOrigin` route,. The page is static markup: one centred `max-w-3xl` column, heading block, then the form inside a `.card` owned by the page (spec H2); no illustration. The one new abstraction, `onCreated`, is D-01-09's.

## Changes

### A. Shared-helper move (AC-7; specs move along, behavior unchanged)

- **1** `lib/utils/next-macrotask.ts` (+ spec) — `nextMacrotask(): Promise<void>`; auth copy deleted.
- **2** `lib/utils/bff-error-code.ts` — `bffErrorCode(body: unknown): unknown`.
- **3** `lib/utils/session-ended.ts` (modify) — `export type SessionEndedCode`.
- **4** `lib/utils/internal-return-path.ts` — `internalReturnPath(value: string | null, isLocale: (segment: string | undefined) => boolean): string | null`.
- **5** `lib/utils/session-expired-path.ts` — `sessionExpiredReason(code)`, `sessionExpiredPath(locale: string, code: SessionEndedCode, returnTo: string | null): string`.
- **6** `features/i18n/utils/error-text.ts` — `errorText(messages: Messages, code: string): string`, exported from `features/i18n/index.ts`, removed from `auth/utils/sign-in-failure.ts` with its spec block.
- **7** `hooks/use-error-toast.ts` — `useErrorToast(): { show; clear }`.
- **8** `hooks/use-session-ended-redirect.ts` — `useSessionEndedRedirect(): (body: unknown) => boolean`; passes `isLocale` to step 4.
- **9** Auth callers, imports only: its hooks, `utils/recovery-destination.ts`, `types.ts` (re-exports `SessionEndedCode`), `server.ts` (drops two re-exports); routes `app/api/session/clear`, `app/api/auth/google/start` pass `isLocale` from `@/features/i18n/server`.

### B. Projects feature, primitives, copy

- **10** `types/project.ts` — `CreatedProject = { id: string; name: string }`. [AC-3, AC-6]
- **11** `features/projects/constants.ts` — `PRIORITIES`, `PROJECTS_QUERY_KEY`, `DESCRIPTION_MAX`, `CREATE_PROJECT_FIELDS`. [AC-1..5]
- **12** `features/projects/types.ts` — `Priority`, `CreateProjectFormInput` (`z.input`), `CreateProjectValues` (`z.output`), `CreateProjectOutcome`. [AC-2..5]
- **13** `features/projects/utils/normalize-name.ts` (+ spec) — `normalizeName(value: string): string`. [AC-2]
- **14** `features/projects/utils/description-length.ts` (+ spec) — `descriptionLength(raw: string): number`. [AC-1]
- **15** `features/projects/schemas/create-project-schema.ts` (+ spec) — `createProjectSchema`, `createProjectRequestSchema`; rules per spec Form; bounds `.refine` on UTF-16 units. [AC-2, AC-6]
- **16** `features/projects/utils/to-create-project-outcome.ts` (+ spec) — `toCreateProjectOutcome(body: unknown): CreateProjectOutcome`; as `register-failure.ts`. [AC-4, AC-5]
- **17** `features/projects/utils/parse-create-project-body.ts` (+ spec) — `parseCreateProjectBody(json: unknown): { ok: true; data: CreateProjectValues } | { ok: false; error: BffError }`; as `parse-register-body.ts`. [AC-6]
- **18** `features/projects/requests/post-create-project.ts` (+ spec) — `postCreateProject(values: CreateProjectValues, redirectIfEnded: (body: unknown) => boolean): Promise<CreateProjectOutcome>`; never rejects; its shape check returns `CreatedProject | null` (N2). [AC-3..5]
- **19** `features/projects/hooks/use-create-project-form.ts` (+ spec) — `useCreateProjectForm(onCreated?: (project: CreatedProject) => void)`; per spec Components and Form; `onSettled` invalidates `PROJECTS_QUERY_KEY` except on `session_ended`. [AC-1..5]
- **20** `components/ui/field-surface.ts` (create, directive-free) — `export const fieldSurface: string`, the one home (§9) of the surface `Input` and `Textarea` share: `Input`'s current classes minus `h-10 min-w-0`. Plain classes, not an `@utility`, so `cn()` still merges overrides (`PasswordInput`'s `pr-10` over `px-3`). [AC-1, AC-2]
- **21** `components/ui/input.tsx` (modify) — `cn(fieldSurface, 'h-10 min-w-0', className)`; rendered classes unchanged (order aside). [AC-1]
- **22** `components/ui/textarea.tsx` (+ spec) — `Textarea({ className, ...props }: ComponentProps<'textarea'>)`; `cn(fieldSurface, 'min-h-24 resize-y py-2 focus-visible:pt-[calc(0.5rem-1px)]', className)`: the top pad returns the pixel `field-focus` adds (spec-review F9, §9a). Repeats no `fieldSurface` class. [AC-1, AC-2]
- **23** `features/projects/components/priority-field.tsx` (+ spec) — `PriorityField({ legend, error, registration }: { legend: string; error?: string; registration: UseFormRegisterReturn<'priority'> })`, spread on the three radios (RHF focuses `refs[0]`, P1). Replaces the spec's `register` prop so `ProjectFields` owns the order (B3). Card classes per spec Design; radio `outline-hidden` (F10b); legend `*` `aria-hidden` (F10a); `aria-invalid` on the radios (N1). [AC-1, AC-2]
- **24** `features/projects/components/project-fields.tsx` (+ spec) — `ProjectFields({ register, fieldErrors, descriptionLength, isDescriptionOverLimit })`, UI only, reused by Edit; counter `numeric text-right text-xs text-muted-foreground`, `text-destructive` over the limit via `cn()`, Description `Field` + counter in `flex flex-col gap-1.5` (H2). Calls `register('name')`, `register('priority')`, `register('description')` in this order, the second passed to `PriorityField`: RHF focuses the first failing field in `register()` call order, so it must be tab order (AC-2). [AC-1, AC-2]
- **25** `features/projects/components/create-project-illustration.tsx` and `create-project-illustration.spec.tsx` — **delete** (H2; both exist in the tree from the earlier version). [AC-1]
- **26** `features/projects/components/create-project-form.tsx` (+ spec) — `CreateProjectForm({ onCreated }: { onCreated?: (project: CreatedProject) => void })`; form `flex flex-col gap-6`, actions `flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end`; Cancel `ButtonLink` to `/${locale}/projects`; no `.card` inside (page owns it, C2). [AC-1..5]
- **27** `features/projects/index.ts` (`CreateProjectForm` only), `server.ts` (`parseCreateProjectBody`); delete `features/projects/.gitkeep` (N3). [AC-6]
- **28** `features/i18n/messages/en.json`, `uk.json` — spec Strings, one change. [AC-1..5]
- **29** `styles/theme.spec.ts` — the six contrast rows of spec Design (as listed; F15: `destructive`/`background` is unused now, harmless). [AC-1, AC-2]
- **30** `app/[locale]/(protected)/projects/create/page.tsx` (modify) — static markup: `<div className="mx-auto flex w-full max-w-3xl flex-col gap-6">` holding `h1.page-title` (`tabIndex={-1}`) and `p.page-subtitle`, then `<div className="card p-6 sm:p-8">` around `<CreateProjectForm />`. One column at every width; no grid, no `max-w-6xl`. No Suspense, no `instant`. [AC-1]

### C. BFF

- **31** `lib/api/create-project.ts` (+ spec) — `import 'server-only'`; `createProject(values: CreateProjectRequestDto): Promise<Result<CreatedProject>>`, type-only import from `@archipelago/api-client` (§7); no `@/features/*` import (§8). Rest per spec BFF. [AC-6]
- **32** `app/api/projects/route.ts` (+ spec) — `export const POST = withSameOrigin(...)` per spec BFF; passes `parsed.data` (`CreateProjectValues`, assignable to the DTO). [AC-6]

## Impact

- `features/auth`: imports only; its specs guard behavior.
- New edge `src/hooks` → `@/features/i18n` (`index.ts`), allowed by §8; promote at acceptance.
- `Input` changes source only (step 21); its rendered classes stay; its specs guard it.
- Unchanged: proxy, `PUBLIC_PATHS`, `QueryProvider`, `Field`, `PasswordInput`, tokens.
- `/projects`, `/projects/[id]` stay 404 (D-02-13).

## Migration

None: no Prisma `bff` change; `packages/api-client` already has `CreateProjectData`, `CreateProjectRequestDto`, `ProjectResponseDto`.

## Decisions

- No new library. Hook copies `use-register-form.ts`; `useWatch` feeds the counter.
- Client-error focus = `register()` call order (react-hook-form 7.91.0 `_focusError` iterates `_names.mount`); hence step 24.
- Priority radios local (spec "Deviation from R18").
- Default `onCreated` is `router.replace`; `window.location` only in `useSessionEndedRedirect` (§13).
- Next.js docs (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`): `03-file-conventions/{page,route}.md`, `04-functions/{generate-metadata,use-router}.md`.

## AC → test matrix

Specs sit next to their file; mocks as `use-register-form.spec.tsx` (§12). Paths under `features/projects/` unless rooted. Hook spec = `hooks/use-create-project-form.spec.tsx`, form spec = `components/create-project-form.spec.tsx`.

- **AC 1** · component · form spec — empty Name, Description; 3 radios none checked; "0 / 1000"; Cancel `href` en, uk; form holds no `.card`
- **AC 1** · component · `components/priority-field.spec.tsx` — fieldset by legend; radios by label + hint; group error, `aria-describedby`, `aria-invalid`; arrows; `*` hidden
- **AC 1** · component · `components/project-fields.spec.tsx` — counter in `aria-describedby`, not live; classes `numeric text-right`; destructive only over limit
- **AC 1** · unit · `utils/description-length.spec.ts` — empty; spaces ignored; emoji 2; 1000; 1001
- **AC 1, 2** · component · `src/components/ui/textarea.spec.tsx` — role; every `fieldSurface` class; `aria-invalid`; merged `className`; top-pad class; disabled
- **AC 1** · component · `src/components/ui/input.spec.tsx`, `password-input.spec.tsx` — existing pass unchanged; new `input.spec` case: every `fieldSurface` class + `h-10`
- **AC 1, 2** · unit · `src/styles/theme.spec.ts` — six new contrast rows
- **AC 2** · unit · `utils/normalize-name.spec.ts` — NFC; `\s` runs; trim; tab, LF, NBSP, BOM; already normal
- **AC 2** · unit · `schemas/create-project-schema.spec.ts` — vector accepts → `stored`, rejects fail; the code cases of spec Form; request schema: description absent / `null` → `null`, `workspaceId` stripped
- **AC 2** · hook · hook spec — invalid fields → texts, no `fetch`; editing clears its error; re-validation on submit only
- **AC 2** · component · form spec — empty submit → three errors, no `fetch`; "1001 / 1000" + error; focus: Name only → Name; Priority only → P1; **Name valid, no Priority, Description 1001 → P1** (B3); Description only → Description; all three → Name
- **AC 3** · hook · hook spec — `onCreated({ id, name })`, no `replace`; no prop → `replace('/en/projects/<id>')`, `/uk/…`; invalidated; double click, Enter + click → one `fetch`; `isLoading` after success; body three fields
- **AC 3** · component · form spec — "Creating…"; second click sends nothing
- **AC 3, 4, 5** · unit · `requests/post-create-project.spec.ts` — `201` → `created`, without `id` → `unexpected`; `400`, `409` → `field_errors`; `401 session_*` → `session_ended`; other → `unexpected`; never rejects
- **AC 4** · unit · `utils/to-create-project-outcome.spec.ts` — `project_name_taken`; several fields; unknown field ignored; malformed → `unexpected`
- **AC 4** · hook · hook spec — `409` → Name text en, uk; Name focused; values kept; no `replace`, no toast
- **AC 5** · hook · hook spec — `500`, timeout, network → one toast after `nextMacrotask`, values kept, idle, one `fetch`, invalidated; `401 session_expired` → `window.location.replace`, no toast, no invalidation
- **AC 6** · unit · `utils/parse-create-project-body.spec.ts` — valid; `workspaceId` dropped; non-object → `validation_failed`; field → `fieldErrors`; non-form key → code only
- **AC 6** · unit · `src/lib/api/create-project.spec.ts` — URL, bearer, `no-store`, three-field body; `201` → `{ id, name }`; malformed `201`, `fetch` throws → `unexpectedFailure`; expected codes with `fields`; token failure passes; no `X-Client-Ip`
- **AC 6** · route handler · `src/app/api/projects/route.spec.ts` — cross-origin rejected; valid → `201 { id, name }`; invalid → `400`, no adapter call; no `workspaceId`; `session_*`; throw → `unexpected`
- **AC 6** · unit · `src/features/server-entries.spec.ts` — existing; `projects/server.ts` reaches no client code
- **AC 7** · unit · `src/lib/utils/{next-macrotask,bff-error-code,internal-return-path,session-expired-path}.spec.ts`, `src/hooks/use-{error-toast,session-ended-redirect}.spec.ts(x)`, existing auth specs — moved cases (`isLocale` stubbed true, false); auth passes with import paths only
- **AC 7** · unit · `src/features/i18n/utils/error-text.spec.ts` — known code, `is_string`, unknown → `unexpected`, both locales
- **AC 1..5** · unit · `src/features/i18n/utils/messages.spec.ts` — existing; `en`/`uk` parity
- **AC 1, 2** · manual M1 · `tests.md` — spec M1 verbatim (H2): `/en`, `/uk` `/projects/create` at 360, 768, 1024, 1440 px: one column, no illustration, card at most 48rem and centred at 1024/1440; Default and Validation at 360 px; evidence: screenshots, `scrollWidth <= innerWidth` at 360 px

## Checks

Beyond the baseline (lint, typecheck, test, format:check):

- `pnpm --filter @archipelago/shared build`, then `pnpm --filter @archipelago/web prisma:generate`.
- `pnpm --filter @archipelago/web build`.
- Boundary greps (§8), each prints nothing:
  - `grep -rn "features/auth" apps/web/src/features/projects apps/web/src/hooks apps/web/src/lib`
  - `grep -rn "@/features/" apps/web/src/lib` (no feature at all, not even `i18n`)
  - `grep -rn "@/features/" apps/web/src/hooks apps/web/src/components | grep -v "from '@/features/i18n';"` (only the `i18n` index; `/server` fails)
  - `grep -rn "border-input bg-card" apps/web/src/components/ui --include='*.tsx'` (surface only in `field-surface.ts`)
- `grep -rn "illustration" apps/web/src/features/projects` prints nothing.
- M1 at HUMAN_ACCEPTANCE if no browser.

## Feedback addressed

Spec v4 (H2) replaces H1: illustration dropped (step 25 now deletes both files; `index.ts`, its spec row and hex grep removed); page layout is one `max-w-3xl` column with the page-owned `.card` (step 30); form `gap-6` and bordered actions (step 26); counter `numeric text-right` (step 24, specs); M1 rewritten. F14: step 22; F15: step 29.
