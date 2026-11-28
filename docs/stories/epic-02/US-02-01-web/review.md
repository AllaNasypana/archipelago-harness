---
artifact_type: review
story: US-02-01-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-26T17:11:15Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-web/plan.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-web/tests.md, version: 6 }
  - { path: docs/stories/epic-02/US-02-01-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-02-01-web — Review

Paths are under `apps/web/src/` unless marked. Base commit `b838616`. Round 4, after the acceptance comment H2 (one column, no illustration, page-owned `.card`, `max-w-3xl`, counter `numeric`; spec and plan v4).

## Verdict

PASS. Every check passes and every AC has a passing test. The H2 changes match spec v4 Design and plan steps 25, 26, 27 and 30. M1 (layout at 360–1440 px) still has no evidence, so the human makes it at acceptance.

## Previous findings

Round 3 had no blocking findings. N1, N4, N6 and N7 are still open and are carried below. N5 is still open, with M1 rewritten for H2.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all matched files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api: 71 files, 1311 tests. web: 186 files, 2829 tests (two fewer than round 3: the illustration spec was deleted). Web lint: 0 errors, 1 warning (N1). |
| `pnpm --filter @archipelago/web test:int` | 0 | 11 files, 252 tests |
| Test-file SHA-256 against `tests.md` | — | all 22 match. The withdrawn illustration spec is deleted, as tests.md says. `implementation.md` lists no test repairs. |
| Plan Checks greps (`features/auth` in projects, hooks and lib; `@/features/` in `lib`; non-index `@/features/` in hooks and components; `border-input bg-card` in `components/ui/*.tsx`; `illustration` in `features/projects` and the page) | — | Nothing from the story's diff. The `@/features/i18n/actions` hits are `vi.mock` lines in pre-existing `components/layout/*.spec.tsx` files, outside the diff. |
| Next.js docs cited (`page.md`, `route.md`, `generate-metadata.md`, `use-router.md`) | — | all exist |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `create-project-form.spec` (empty start, no radio checked, "0 / 1000", Cancel href en and uk, no `.card` in the form), `priority-field.spec`, `project-fields.spec` (counter `aria-describedby`, `numeric text-right text-xs`, destructive only over the limit), `description-length.spec`, `textarea.spec`, `input.spec`, `theme.spec` | yes. The page layout (one column, `max-w-3xl`, card) is covered only by M1, which has no evidence yet. |
| AC-2 | `create-project-schema.spec` (iterates `storedNameVectors` and `descriptionVectors`, asserts `stored`, no copied cases), `normalize-name.spec`, hook spec, form spec (five focus cases) | yes |
| AC-3 | hook spec (`onCreated`, `replace` en and uk, invalidation, one `fetch` on a double submit, loading after success), form spec, `post-create-project.spec` | yes |
| AC-4 | `to-create-project-outcome.spec`, hook and form specs (409 en and uk, Name focused, values kept) | yes |
| AC-5 | hook spec (500, timeout, network; `401` redirect without invalidation), form spec, `post-create-project.spec` | yes |
| AC-6 | `route.spec`, `lib/api/create-project.spec`, `parse-create-project-body.spec`, `server-entries.spec` | yes |
| AC-7 | moved `lib/utils/*` and `hooks/*` specs, `error-text.spec`, existing auth specs | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Readability / a11y | `features/projects/components/priority-field.tsx:42` | `aria-invalid` on a native radio triggers the lint warning `jsx-a11y/role-supports-aria-props`. The spec (R18) requires it there, and the card's `has-aria-invalid` border depends on it. | Optional, in a later story: put `aria-invalid` and `aria-describedby` on the group (`role="radiogroup"`) and match the card selector to it. |
| N4 | non-blocking | Process | Git index | The rename `features/auth/utils/next-macrotask.ts` → `lib/utils/next-macrotask.ts` is still staged (`R`) from an earlier round. | Orchestrator: the rename is the intended move. Commit as usual. |
| N5 | non-blocking | Manual check | `tests.md` M1 | M1 (NFR-006 at 360 px; H2 one column and a centred card of at most 48 rem) was not performed. Automated tests cover AC-1 and AC-2 otherwise. | The human makes it at acceptance (Before accepting). |
| N6 | non-blocking | Patterns §9 | `priority-field.tsx:35` | The card's one-off classes repeat `rounded-md border border-input bg-card` from `fieldSurface`. The spec prescribes this card, and it is a different element from a text field. | None now. Give it one home when a second card-style choice control appears (§9). |
| N7 | non-blocking | Strings | `features/i18n/messages/{en,uk}.json` `projects.create.pageTitle` | The value carries " · Archipelago", which spec Strings does not show. It matches every other `pageTitle` key. | None. |

H2 delta, checked clean:

- `page.tsx` matches plan step 30. It is one `mx-auto flex w-full max-w-3xl flex-col gap-6` column with the heading block (`h1.page-title tabIndex={-1}`, `p.page-subtitle`), then `div.card p-6 sm:p-8` around `<CreateProjectForm />`. It has no grid, no illustration, no Suspense and no `instant` (D-02-05, §6). `.card` lives in `@layer components` (`styles/components.css:21`), so the `p-6` utility overrides its `p-5` as the spec intends.
- `create-project-form.tsx` matches plan step 26: form `gap-6`, actions `border-t border-border pt-6`, and no `.card` (C2).
- The illustration component, its spec and its `index.ts` export are deleted. `features/projects/index.ts` exports `CreateProjectForm` only. No string or token was added or removed (spec H2).
- Unchanged since round 3, and still clean: the route is `withSameOrigin` and rebuilds the body (`workspaceId` is stripped). The adapter is `server-only`, uses the live token, `no-store` and the timeout, and never logs or retries. It sends no `X-Client-Ip`. No token or NestJS body reaches the browser. `lib` imports no feature, and `auth` changed only its imports.

## Promote

- **P1** `apps/web/docs/patterns/07-bff-errors.md`: fix two stale paths. No new rule.
  - Replace `` `useSessionEndedRedirect()` (`features/auth/hooks`, a full page load, §13) `` with `` `useSessionEndedRedirect()` (`src/hooks/use-session-ended-redirect.ts`, a full page load, §13) ``.
  - Replace `` `useErrorToast()` (`features/auth/hooks/use-error-toast.ts`: `` with `` `useErrorToast()` (`src/hooks/use-error-toast.ts`: ``.
- **P2** `apps/web/docs/patterns/08-file-roles.md`: append to the bullet "`lib` never imports a feature …":
  > `src/hooks` may import `@/features/i18n` (its `index.ts` only), as `components/ui` does. A `lib/utils` helper that needs a feature check takes it as a parameter (`internalReturnPath(value, isLocale)`). A form that another page reuses renders no surface (`.card`); the page that places it owns the surface. (US-02-01-web)
- **P3** `apps/web/docs/patterns/10a-form-primitives.md`: in the first paragraph, change "compose `Field` with `Input` or `PasswordInput`" to "compose `Field` with `Input`, `PasswordInput` or `Textarea`". Then append:
  > `Input` and `Textarea` share one surface, `fieldSurface` (`components/ui/field-surface.ts`), and add only their sizing. A form calls `register()` in tab order, also for a field rendered by a child component (pass the registration down). react-hook-form focuses the first failing field in registration order. (US-02-01-web)
- **P3 (cont.)** `apps/web/docs/patterns/09a-interactive-elements.md`: change the table row "Text field | `Input` / `PasswordInput` (`field-focus`)" to "Text field | `Input` / `PasswordInput` / `Textarea` (`fieldSurface`, `field-focus`)".
- Index `apps/web/docs/web-patterns.md`: change the "In one line" text of row 10a to "Fields compose `Field` with `Input` / `PasswordInput` / `Textarea`; errors and ARIA come from the primitive".
- Not for promotion: the `['projects']` query keys (already D-02-13, feature-local), the `onCreated` callback (D-01-09), and the priority card (a one-off).

## For the human

**Before accepting.** Make M1 (`tests.md`, NFR-006, H2) at `/en/projects/create` and `/uk/projects/create` in a real browser:

1. At 360 px, check the Default state. Then check Validation: enter Name `A`, choose no Priority, enter a 1001-character Description, and submit. Expect three errors and the counter "1001 / 1000" in red. In both states, expect no horizontal scroll and stacked Priority cards and buttons. Run `document.documentElement.scrollWidth <= window.innerWidth` in the console; it must return `true`.
2. At 768 px, expect one column: the heading block above the card, and no illustration.
3. At 1024 px and 1440 px, expect one column, with the card at most 48 rem wide and centred.
4. Capture a screenshot for each width and state.

Other points:

- The story widened into `features/auth` (AC-7, R17), but only imports changed and all auth specs pass. Look at `app/api/session/clear/route.ts` and `app/api/auth/google/start/route.ts`, which now pass `isLocale`.
- `/projects` and `/projects/[id]` return 404 until US-02-02-web and US-02-03-web ship (D-02-13). The Cancel link and the post-create navigation lead there.
- P2 adds the C2 rule "the page owns the card". Drop that sentence if you do not want it to bind Goals and onboarding forms.
- At acceptance, mark the web `projects` row in `docs/architecture/module-map.md` as delivered.
- Code outside the diff: nothing found that breaks the app or opens a vulnerability.
