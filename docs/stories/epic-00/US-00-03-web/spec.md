---
artifact_type: specification
story: US-00-03-web
layer: web
version: 3
status: APPROVED
risk: normal
updated_at: 2026-11-13T12:40:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-03-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 8 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 045b378da44d }
feedback:
  - {
      at: 2026-11-13T12:16:35Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-00/US-00-03-web/spec-review.md,
      version: 1,
    }
  - {
      at: 2026-11-13T12:22:02Z,
      from: HUMAN_SPEC_APPROVAL,
      key: changes_required,
      path: docs/stories/epic-00/US-00-03-web/clarification.md,
      version: 2,
    }
---

# US-00-03-web — Auth layout and form fields

## Summary

Adds the page-less building blocks every auth page reuses: the `(auth)` route-group layout (centered
card on a plain canvas, logo, EN / УКР toggle, no sidebar) and accessible form primitives (`Button`
with loading, `Input`, `Label`, `Field` with hint/error, `PasswordInput` with Show/Hide). No page,
no React Hook Form wiring, no API call (C1). It also darkens the primary orange to `#c2410c` so white text on it meets
WCAG AA (C7, D-01-14). Later form stories (US-01-01/03/04/10-web) compose them.

## Acceptance criteria

- **AC-1** Given the `(auth)` layout renders children, then it shows a centered card (no sidebar,
  no app header) with the logo at its top (inline SVG mark, `aria-hidden`, plus the
  `common.appName` text) and the children below the logo inside the same card, and the `LocaleToggle` (EN / УКР) at the top right of the page; the
  children are inside a `<main>` landmark. _(UI-AC-06, D-01-05, C2, C4)_
- **AC-2** Given a `PasswordInput`, then the value is hidden by default (`type="password"`); a
  `type="button"` icon button named "Show password" (uk "Показати пароль") reachable by Tab shows
  the value and is then named "Hide password" (uk "Сховати пароль"); Enter/Space/click toggle it,
  focus stays on the button, and no form `submit` fires. _(UI-AC-01, UI-AC-02, PWD-03, NFR-005, C3)_
- **AC-3** Given a `Field` with an `error`, then the message renders under the control in a
  `<p>` with a stable id, the control has `aria-invalid="true"` and `aria-describedby` that lists
  the message (and the hint when present), and the control has a `destructive` border in addition
  to the visible message text (not color alone, never orange); with no `error` the control has no
  `aria-invalid` and `aria-describedby` lists only the hint (or is absent). No `role="alert"` per
  field. _(UI-AC-03, NFR-005, NFR-007, C5)_
- **AC-4** Given `Button` with `isLoading`, then it is `disabled`, has `aria-busy="true"`, shows an
  `aria-hidden` spinner next to the unchanged label and an sr-only `common.loading` text, and
  click or Enter-submit on a form whose submit button is loading does not call the form's submit
  handler a second time. Without `isLoading` none of this is present. The default `Button` label
  (`--primary-foreground` on `--primary`) has contrast >= 4.5:1. _(UI-AC-04, NFR-005, C6, C7)_
- **AC-5** Given a 360 px viewport, then the layout and every primitive are fluid (`w-full`,
  `min-w-0`, `max-w-*` card, side gutter) with no fixed pixel width that could overflow, so there is
  no horizontal page scroll. _(NFR-006)_
- **AC-6** Given a `Field` with `label`, optional `hint` and `required`, then the `<label>`
  is bound to the control (`htmlFor` = control `id`), the hint renders under the control, and
  `required` sets `required` on the control and shows an `aria-hidden` "\*" in the label; the
  control (`Input` or `PasswordInput`) receives these through the `Field` render prop. The "\*"
  (`--primary` on `--card`) has contrast >= 4.5:1. _(UI-AC-03, NFR-005, A3, C7)_
- **AC-7** Given the new strings, then `common.loading` and the password toggle names exist in
  `en` and `uk` with real Ukrainian text and the existing `en`/`uk` parity test passes. _(UI-AC-05,
  web-patterns §10)_

Coverage note: the contrast clauses of AC-4 and AC-6 are verified by a unit test that reads the
`--primary`, `--primary-foreground` and `--card` values from `theme.css` and computes the WCAG
ratio (see Tests). AC-5 is verified by class assertions in tests plus a manual check at 360 px
(jsdom has no layout; ADR-001 limits Playwright to a few journeys). The manual check is listed
under Open points and is not claimed as automated.

## Out of scope

- Any auth page, form, Zod schema or RHF wiring; focus-first-invalid on submit (RHF
  `shouldFocusError`, form stories) (C1, C5).
- Mockup details owned by pages or not approved: "Remember me" (UI-02), the "6–15 characters"
  hint (BR-002, registration), "Forgot password?", "Create one / Sign in", Continue with Google,
  the "or" divider (clarification Out of scope).
- Leading field icons, decorative mountains-and-sun background (C3, C4), dark mode.
- A link on the logo (A2); Welcome/onboarding use of the layout (US-01-02-web).
- Password validity rules and their Zod mirror (api vectors, ADR-004) — this story has no
  validation rule, so no shared vectors apply.

## Design — web

### Route

| Item     | Choice                                                                                                                                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File     | `src/app/[locale]/(auth)/layout.tsx` — Server Component; `export default function AuthRouteLayout({ children }: LayoutProps<'/[locale]'>)` (the Next 16 global type, as in `[locale]/layout.tsx`; the group adds no segment) returns `<AuthLayout>{children}</AuthLayout>`. No `await`, no branching (web-patterns §8). |
| Docs     | Layout and route groups: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md` (`children` prop) and `route-groups.md` (a group folder adds no URL segment; the group only scopes the layout). |
| Nesting  | Sits inside `[locale]/layout.tsx`, which already provides `<html>`, `<body>` and the I18n Provider; this layout adds no `<html>`/`<body>`.                                                                                  |
| Access   | None. The group is organizational (apps/web AGENTS.md); redirects stay in `proxy.ts`. `(auth)/.gitkeep` is removed now that the folder has a file.                                           |
| Redirects| None. No `loading.tsx` / `error.tsx` (nothing loads here).                                                                                                                                                                  |

### Components

```text
src/
├── app/[locale]/(auth)/layout.tsx        # composes <AuthLayout>
├── components/
│   ├── layout/
│   │   ├── auth-layout.tsx               # shell: canvas, toggle top right, card, <main>
│   │   └── logo.tsx                      # inline SVG mark + common.appName (client: useI18n)
│   └── ui/
│       ├── button.tsx                    # cva variants + isLoading
│       ├── input.tsx
│       ├── label.tsx
│       ├── field.tsx                     # label + control slot + hint + error
│       └── password-input.tsx            # Input + Show/Hide icon button
├── hooks/use-password-visibility.ts      # useState(false) -> { isVisible, toggle }
├── lib/utils/cn.ts                       # clsx + tailwind-merge
└── styles/theme.css                      # existing; --primary and --ring -> #c2410c (C7, D-01-14)
```

Each component has a `*.spec.tsx` beside it (web-patterns §8). `ui` and `layout` primitives are
generic, so they live in `components/`, not in a feature; they may import `@/features/i18n`
(through its `index.ts`) for `useI18n` and `LocaleToggle`. `use-password-visibility.ts` lives in
`src/hooks/` although today only `PasswordInput` uses it: a hook has no home inside
`components/ui`, and `src/hooks/` is the closest fit. This is not a precedent for single-use hooks
in `src/hooks/` from features (apps/web AGENTS.md: "used by ≥2 features").

| File                | Role and contract                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cn.ts`             | `cn(...inputs: ClassValue[])` = `twMerge(clsx(inputs))`. Arrives with the first `components/ui` component (web-patterns §9).                                                                                                                                                                                                                                                                                                                              |
| `button.tsx`        | `Button({ variant, size, isLoading, disabled, className, children, ...props })`, props extend `ComponentProps<'button'>` + `VariantProps<typeof buttonVariants>`. `cva` variants: `variant` `default` (bg-primary, text-primary-foreground) and `ghost` (transparent, `hover:bg-muted`); `size` `default` (full-width friendly, `h-10 px-4`) and `icon` (`size-9`, square). Base: `focus-ring`, `rounded-md`, `disabled:opacity-60 disabled:pointer-events-none`. Defaults `type` unchanged (callers set `type="button"`). `isLoading` renders the spinner (`LoaderCircle` or the current lucide spinner name, `animate-spin`, `aria-hidden`), the unchanged children and `<span className="sr-only">{messages.common.loading}</span>`, and sets `disabled` and `aria-busy="true"`; otherwise no `aria-busy`. Uses `useI18n` for that text, which makes `Button` a Client Component — a deliberate exception: `components/ui` and `components/layout` may import `@/features/i18n` (its `index.ts` only) for UI strings, so callers never pass a loading label. |
| `input.tsx`         | `Input(props: ComponentProps<'input'>)`; `w-full min-w-0`, `h-10 rounded-md border border-input bg-card px-3 text-sm`, `placeholder:text-muted-foreground`, `focus-ring`, `aria-invalid:border-destructive`, `disabled:opacity-60`. Forwards `ref` as a prop (React 19). Never sets `aria-invalid` itself.                                                                                                                                                 |
| `label.tsx`         | `Label(props: ComponentProps<'label'>)`; `text-sm font-medium text-foreground`. Plain `<label>`, no Radix.                                                                                                                                                                                                                                                                                                                                              |
| `field.tsx`         | `Field({ label, hint?, error?, required?, children })`; `children: (control: FieldControlProps) => ReactNode`. `id = useId()`; ids `${id}-hint`, `${id}-error`. `FieldControlProps = { id; required?: true; 'aria-invalid'?: true; 'aria-describedby'?: string }` — `aria-describedby` = hint id and/or error id present, else omitted. Markup: `<div class="flex flex-col gap-1.5">` → `Label htmlFor={id}` (+ `aria-hidden` "\*" in `text-primary` when `required`), the control, hint `<p class="text-xs text-muted-foreground">`, error `<p class="text-sm text-destructive">`. Usage with RHF: `<Field label={…} error={errors.email?.message}>{(c) => <Input {...c} {...register('email')} />}</Field>`. |
| `password-input.tsx`| `PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>)`; `relative` wrapper, `Input` with `pr-10` and `type` from `usePasswordVisibility()`, then `<Button type="button" variant="ghost" size="icon" aria-label={isVisible ? messages.fields.hidePassword : messages.fields.showPassword} onClick={toggle} className="absolute inset-y-0 right-0">` containing `Eye` (hidden state) or `EyeOff` (shown state) from `lucide-react`, `aria-hidden`. No `aria-pressed`: the changing name carries the state (one signal, not two). Focus stays on the button (same element). |
| `logo.tsx`          | `Logo()`: `<span class="inline-flex items-center gap-2 text-xl font-semibold">` with a decorative inline `<svg aria-hidden="true" focusable="false" class="h-6 w-8 text-primary" fill="currentColor">` (simple two-peak mountain mark drawn from the mockup, replaceable later) and `{messages.common.appName}`. Not a link (A2). |
| `auth-layout.tsx`   | `AuthLayout({ children })`: `<div class="min-h-dvh bg-background px-4 py-6">` → `<div class="mx-auto flex w-full max-w-md justify-end"><LocaleToggle /></div>` then `<main class="mx-auto w-full max-w-md pt-8">` → `<div class="card flex w-full flex-col gap-6">` → `<div class="flex justify-center"><Logo /></div>` then `{children}`. The logo sits inside the card at its top, as in both mockups. Reuses the existing `.card` class (components.css); no new class, token or utility. Plain canvas, no illustration (C4). Spec fixes the structure, not exact utility values; the plan may tune spacing. |
| `use-password-visibility.ts` | `usePasswordVisibility(): { isVisible: boolean; toggle: () => void }`; `useState(false)`. No `useCallback`/`useMemo` (ADR-003).                                                                                                                                                                                                                                                                                                                  |

React Compiler (ADR-003): no manual memoization. `'use client'` only where a hook runs:
`Button`, `Field`, `PasswordInput`, `Logo` (via `useI18n`/`useId`/`useState`); `AuthLayout`
stays a Server Component and `LocaleToggle` is already a client leaf. `Input` and `Label` need no
directive.

### Form

No form in this story. The primitives are the contract for form stories:

- `Field` + `Input`/`PasswordInput` accept RHF `register(...)` props and an `error` message string.
  Zod schemas, submit handlers and server-error mapping (`errors.<code>`, web-patterns §7) belong to
  the form stories; `isLoading` is driven there from `formState.isSubmitting`.
- Form stories must set `noValidate` on `<form>` because `Field required` sets the native
  `required` attribute (browser tooltips would replace the inline messages); and must guard double
  submit in the handler too (a disabled button alone is not the whole rule).

### UI states

| Part          | State                           | Shows                                                                                                          |
| ------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `Field`       | default / hint / error          | label + control; hint under it; error text under it, `destructive` border, `aria-invalid`, hint stays listed   |
| `Field`       | required                        | `aria-hidden` "\*" after the label, control `required`                                                         |
| `Input`       | focus / disabled                | `focus-ring`; `opacity-60`                                                                                     |
| `PasswordInput` | hidden / shown                | dots + `Eye` icon, name "Show password" / text + `EyeOff` icon, name "Hide password"                           |
| `Button`      | idle / loading / disabled       | label / spinner + same label + sr-only "Loading…", `disabled`, `aria-busy` / `disabled`, no `aria-busy`         |
| `AuthLayout`  | any viewport                    | toggle top right; one centered card (logo at its top, children below) full width minus 16 px gutters up to `max-w-md`                    |

There is no empty, error-page or success state; the layout renders whatever child it is given.

### Design

| Item                | Decision                                                                                                                                                                                                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mockups             | `login-page.png` and `create-account.png`, content area only: centered white card, logo on top, label above control, full-width orange primary button, eye control at the right edge of the password field, orange "\*" on required labels.                                            |
| Corrections applied | Toggle labelled EN / УКР, not "EN UK" (A4, design README). Orange is not an error color (NFR-007): errors use `destructive` and text. Mockup's leading field icons, background illustration, "Remember me", hints and links are not built (C3, C4, Out of scope).                       |
| Overrides           | Mockup shows the toggle nowhere; D-01-05 places it top right of the page on the auth layout. The logo follows the mockups (inside the card, at its top); A2 only makes it a non-link.                                                                                                    |
| App shell           | None: auth pages have no sidebar or header (UI-AC-06, design README "Auth pages ... have no sidebar"; D17 shell is not used here).                                                                                                                                                      |
| Tokens/classes      | Existing only: `bg-background`, `.card`, `bg-card`, `border-input`, `text-primary`, `text-destructive`, `text-muted-foreground`, `focus-ring`. No new token, `@utility` or component class. One value changes in `src/styles/theme.css`: `--primary` and `--ring` go from `#f15a24` to `#c2410c` (C7, D-01-14), no second orange token; the token comment is updated to match. The error/`destructive` token contrast on white meets AA (`#dc2626` on `#ffffff` ≈ 4.8:1). |
| Contrast (NFR-005)  | Computed WCAG 2.x ratios: `#ffffff` on `#c2410c` 5.18:1 (Button label, required "\*" on `--card`); `#c2410c` on `--background` `#f7f8fa` 4.87:1; on `--primary-soft` `#fff1ea` 4.69:1; `--ring` on `--card` 5.18:1 (>= 3:1 for a focus indicator). All >= 4.5:1. The old `#f15a24` was 3.37:1. Mockups drawn in the brighter orange are read with the darker value (D-01-14). The change is app-wide: active nav, accent badges and focus rings follow `--primary`; no component hard-codes the old hex (grep over `apps/web/src` finds it only in `theme.css`). |

### Strings (web-patterns §10; add to both `en.json` and `uk.json`)

| Key                    | en                | uk                  |
| ---------------------- | ----------------- | ------------------- |
| `common.loading`       | Loading…          | Завантаження…       |
| `fields.showPassword`  | Show password     | Показати пароль     |
| `fields.hidePassword`  | Hide password     | Сховати пароль      |

Logo text reuses `common.appName`; the toggle reuses `localeToggle.*`. No other new text (labels,
hints and error messages arrive with the form stories). `Messages` is typed from `en.json`, so the
new `fields` namespace is picked up without a type edit.

### BFF and data

None: no route handler, no api client call, no session effect, no data fetching. The api contract
is not touched.

### Accessibility

- Keyboard: Tab order is toggle (EN, УКР) → form controls → Show/Hide button → submit; Show/Hide
  and submit work with Enter and Space; visible `focus-ring` on every control (NFR-005, WCAG 2.4.7).
- Labels: every control is labelled through `Label htmlFor`; the toggle button has an accessible
  name that changes with state; icons and the logo mark are `aria-hidden`.
- Errors: text under the field plus `aria-invalid`/`aria-describedby` plus border — not color alone
  (NFR-005); no per-field live region (C5). The loading button announces its state through
  `aria-busy` and the sr-only text.
- Landmarks: `AuthLayout` renders one `<main>`; the `<html lang>` comes from the root layout.
- 360 px: no fixed widths; `min-w-0` on inputs; layout gutter 16 px (NFR-006, D9). Text may wrap;
  nothing scrolls horizontally.

## Tests (ADR-001, Vitest + Testing Library; no API, no DB)

| AC   | Test                                                                                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | `auth-layout.spec.tsx`: renders children in a `<main>`; the logo is inside the same card element as the children and precedes them in document order; logo text equals `common.appName`; the mark svg is `aria-hidden`; the `Language` group with EN / УКР is present; no `navigation`/`complementary` landmark; `(auth)/layout.tsx` composes `AuthLayout` (as `layout.spec.tsx` does for the root layout). `next/navigation` and `setLocaleCookie` mocked as in `locale-toggle.spec.tsx`. |
| AC-2 | `password-input.spec.tsx`: `type="password"` by default; the named button toggles to `type="text"` and back by click, Enter and Space; name switches Show/Hide (en and uk); focus stays; a `<form onSubmit>` spy is not called; a `usePasswordVisibility` `renderHook` test for the state toggle. |
| AC-3 | `field.spec.tsx`: with `error` the `<p>` text is present, the control has `aria-invalid="true"` and `aria-describedby` containing the error id (and hint id); with no `error` neither `aria-invalid` nor the error id; the `Input` carries the `aria-invalid:border-destructive` class; no `role="alert"`. |
| AC-4 | `button.spec.tsx`: loading → `disabled`, `aria-busy="true"`, sr-only "Loading…", `aria-hidden` spinner, label still visible; idle → none of these; in a `<form>` a click and an Enter in a text field do not call the submit spy while loading. |
| AC-5 | `auth-layout.spec.tsx` / `input.spec.tsx`: class assertions (`w-full`, `max-w-md`, `px-4`, `min-w-0`, no `w-[...px]`/`min-w-[...px]`); manual check below.                                                                    |
| AC-6 | `field.spec.tsx`: `getByLabelText` returns the control; `required` sets the attribute and the "\*" is `aria-hidden`; hint text is present and referenced by `aria-describedby`.                  |
| AC-4, AC-6 (contrast) | `src/styles/theme.spec.ts`: reads `theme.css` as text, extracts `--primary`, `--primary-foreground`, `--card`, `--ring`; asserts `--primary` and `--ring` equal `#c2410c` and that WCAG contrast of `--primary-foreground`/`--primary` and `--primary`/`--card` is >= 4.5 (a small local `contrastRatio` helper in the spec). |
| AC-7 | The existing `messages.spec.ts` parity test passes; one assertion that the three keys are non-empty and differ between `en` and `uk`.                                                              |

## Dependencies

Added to `apps/web/package.json` as exact versions (as the other entries are), chosen at planning
from the current npm release, not guessed here: `lucide-react` (C3), `clsx`, `tailwind-merge`,
`class-variance-authority` (web-patterns §9). Each has a demonstrated need in this story (icons,
`cn()`, variants).

## Open points

- **A4 (planning):** primitives are written by hand in the shadcn style (no `components.json`,
  no Radix packages: `Label` is a plain `<label>`, nothing here needs Radix). If planning prefers
  the shadcn CLI, it must produce the same files, props and a11y contract above without new
  dependencies beyond the four listed.
- **Manual 360 px check (AC-5):** open `AuthLayout` with a long child at 360 px and confirm no
  horizontal page scroll. A render route does not exist before US-01-01-web, so it is performed
  there; this story's review records it as "verified by class assertions only".
- **Implicit submit in jsdom:** if jsdom submits on Enter despite a disabled default button, the
  AC-4 Enter case asserts the button state only and the click case carries the "ignored" proof; then
  "Enter-submit ignored while loading" is **not** covered by an automated test and the review lists
  it as unverified (AGENTS.md §8.7).
- **Required marker:** the control gets the native `required` attribute (A3, AC-6); the visible
  "\*" is `aria-hidden` and carries no meaning on its own. No localized "required" word is added,
  because no rule asks for it.
- **Primary contrast (closed):** the owner chose option (a); `--primary` and `--ring` become
  `#c2410c` (C7, D-01-14), see Design -> Contrast. No open question remains.
- **Theme token side effects:** the darker orange changes every `bg-primary`/`text-primary` surface
  app-wide. Planning greps for tests or snapshots that assert the old hex (none expected) and
  updates the comment above `--primary` in `theme.css`.

## Feedback addressed

From `spec-review.md` v1 (SPEC_REVIEW, `changes_required`):

- **F1 (blocking):** the last Open point now agrees with AC-6, Form and UI states — the control
  gets native `required`; only a localized "required" word is not added.
- **F2 (blocking):** the logo is back inside the card at its top, as in `login-page.png` and
  `create-account.png`; AC-1, `auth-layout.tsx`, Design → Overrides, UI states and the AC-1 test
  updated. A2 is cited only for "not a link". The toggle stays top right of the page (D-01-05).
- **F3:** primary-on-white contrast listed under Open points as an owner question; no token change.
- **F4:** kept `useI18n` in `Button`; stated as a deliberate exception for `components/ui` and
  `components/layout` importing `@/features/i18n` through its `index.ts`.
- **F5:** `(auth)/layout.tsx` typed with `LayoutProps<'/[locale]'>`.
- **F6:** the jsdom fallback now requires the review to list "Enter-submit ignored" as unverified.
- **F7:** one line explains why `use-password-visibility.ts` sits in `src/hooks/` and that it is no
  precedent.

From `clarification.md` v2 (HUMAN_SPEC_APPROVAL, spec-review v2 F8, option a):

- **F8:** `theme.css` `--primary` and `--ring` -> `#c2410c` (C7, D-01-14); contrast of white on
  primary and primary on card checked (5.18:1) and asserted by `theme.spec.ts`; the open point is
  closed; contrast clauses added to AC-4 and AC-6. Everything else is unchanged.
