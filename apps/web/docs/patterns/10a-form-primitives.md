# 10a. Form primitives

Settled in US-00-03-web. Code: `components/ui` (`Field`, `Input`, `PasswordInput`, `Textarea`,
`Select`, `Button`), `lib/utils/form-fields.ts`.

## Fields

- A field composes `Field` with `Input`, `PasswordInput` or `Textarea`:
  `<Field label={…} error={errors.email?.message}>{(c) => <Input {...c} {...register('email')} />}</Field>`.
  The render prop carries `id`, `required`, `aria-invalid` and `aria-describedby`, so a field
  never sets them itself. `Field` is a Client Component taking a function child, so it is rendered
  from Client Components (the form) only.
- `Input` and `Textarea` share one surface, `fieldSurface` (`components/ui/field-surface.ts`),
  and add only their sizing. (US-02-01-web)
- A choice from a list is `Select` (`components/ui/select.tsx`, `@radix-ui/react-select`, D-03-46): `options`, `value`, `onValueChange`, optional `placeholder` (muted, never listed); a non-empty `value` with no option shows `placeholder`, muted, never a blank trigger (US-04-09-web). An option with value `""` ("All …") is a real choice, mapped to a sentinel inside `Select`. With more than `SELECT_SEARCH_THRESHOLD` (8, `lib/utils/select-search.ts`) options, the list shows a search field: substring, case-insensitive, named by the optional `searchPlaceholder` (default `fields.selectSearch`). Trigger: `fieldSurface` + `field-focus`, label on one line with an ellipsis. List: `popoverSurface`. The chosen row is `bg-primary-soft` + a trailing check. (US-03-05-web, US-03-18-web)
- A date is the shared `DatePicker` (`components/ui/date-picker.tsx`, D-03-50): a field-surface button that opens a modal Radix Popover holding `react-day-picker`. The value is `''` or `YYYY-MM-DD`. `today` is a prop read on the server through `getToday()` (D-04-16), never from the browser clock. Options: `min` / `max`, `clearable`, `yearSpan`. A chosen value before `min` stays shown, filled and dimmed, and cannot be chosen again; the calendar opens on `min`'s month with the focus on `min`, and Previous and the Selects reach back to the value's month, no further (US-04-21-web). A value after `max` is the mirror case: it stays shown, filled and dimmed; the calendar opens on `max`, and Next and the Selects reach forward to the value's month. `align="end"` opens the calendar at the field's right edge. (US-04-09-web) A form joins it through a `Controller` and keeps a bare `register(name)` slot. `isDatePickerTrigger` makes the trigger a form field: Enter opens it, Ctrl/Cmd+Enter submits. All calendar text comes from `features/i18n` styles or messages. (US-00-25-web)
- Fields shared by Project and Goal forms live once: `PriorityField`, `DescriptionField`
  (`components/ui`, the counter from `fields.descriptionCounter`) and the Zod `nameField`,
  `descriptionField`, `priorityField`, `PRIORITIES` (`lib/utils/form-fields.ts`). (US-03-01-web) `boundedTextField(max)` is the trimmed bounded text (Description 1000, Note 500); `DescriptionField` takes `max`. Client-only codes a form adds before the api (`goal_required`, `duration_range`, `minutes_range`) are also produced by the adapter for the api's `400` on the same field. (US-04-04-web)
- A form calls `register()` in tab order, also for a field rendered by a child component (pass
  the registration down): react-hook-form focuses the first failing field in registration order.
  (US-02-01-web)

## Validation and errors

- Every `<form>` sets `noValidate` (`Field required` sets the native attribute). Errors render as
  text under the field, with no per-field `role="alert"`.
- A field error clears with its `aria-invalid` as soon as the field is edited (the hook wraps
  `register` so `onChange` calls `clearErrors(name)`), and
  `useForm({ reValidateMode: 'onSubmit' })` validates again only on the next submit. (D-01-20,
  US-00-05-web)
- Zod messages are the api's field error codes (`is_string`, `is_not_empty`, `max_length`), never
  Zod's English text, so `errors.<code>` is the one lookup for client and api errors; an unknown
  code shows `errors.unexpected`. (US-01-01-web)
- A length bound mirrored from `@MaxUtf16Length` / `@MinUtf16Length` uses
  `.refine((v) => v.length <= N, 'max_length')` / `.refine((v) => v.length >= N, 'min_length')`,
  after `.trim()` when the api trims: Zod 4's `.max` / `.min` count code points, not UTF-16
  units. (US-01-01-web, US-01-03-web)
- A cross-field rule (e.g. `matches_password`) is an object `.refine` with `path` and Zod 4's
  `when` (run only when both raw values are strings), so it is reported together with the other
  fields' errors; `.extend` comes before any object refinement. (US-01-03-web)
- The D-01-11 email rule has one home: `emailField` in `features/auth/schemas/email-field.ts`
  (`trim`, `EMAIL_PATTERN` → `is_email`, ≤ 254 UTF-16 units → `max_length`, non-string →
  `is_string`). Every schema with an email field imports it, and its specs iterate
  `emailVectors` (ADR-004). (US-01-09-web)

## Submit

- The submit `Button` gets `isLoading`, and the handler also guards against a double submit; a
  disabled button alone is not the whole rule. The guard is a `useRef` flag set synchronously in
  the handler (plus "waiting" and "succeeded" states). The button stays `isLoading` from submit
  until the route changes after success
  (`formState.isSubmitting || mutation.data?.ok === true`). (US-01-01-web F3, US-00-05-web)
- A retry countdown is visible text on the disabled submit button ("Sign In (3s)") whose
  `aria-label` keeps the constant name while waiting, so it is not re-announced each second; the
  rate-limit toast carries no number. A submit blocked by the countdown sends nothing and leaves
  the toast. (US-01-01-web, US-00-05-web)
- A create or edit form opts in to the Enter rule with `onKeyDown={handleFormEnterKeyDown}`
  (`lib/utils`) on its `<form>`. Enter, Shift+Enter and Alt+Enter in a single-line field or radio
  group focus `nextFormField`: a group is one stop; disabled, hidden and read-only fields are
  skipped; after the last field the focus goes to Submit, unless Submit is disabled.
  Ctrl/Cmd+Enter calls `requestSubmit()`, so the hook's guard applies. A repeated Enter on Submit
  is ignored. A textarea, button, link and IME composition keep Enter. Auth forms do
  not opt in. (US-00-14-web)
- Enter, Shift+Enter and Alt+Enter on a closed `Select` open its list and never submit, in every browser (D-03-37). `useSelect` (`src/hooks`) prevents a held Enter, Ctrl/Cmd+Enter (it bubbles to `handleFormEnterKeyDown`, which submits) and a printable key on the closed trigger. Tab closes the list and moves on. Enter in the search field chooses the first match and never reaches the form; an IME Enter (`isImeComposing`, `lib/utils`) does nothing. `isSelectTrigger` makes the trigger a form field; Radix's hidden `select` is never a stop. (US-03-18-web)
- The actions row uses `.form-actions` (`components.css`; Cancel then Submit in the DOM, Cancel
  drawn first at every width), so Tab follows the picture. (US-00-14-web)

## Action buttons that keep focus

- A non-form action button that must keep focus while pending or disabled (a confirm button, a
  state action, Resend) is `Button keepFocus`: it sets `aria-disabled="true"` instead of the
  native `disabled` and keeps `aria-busy`, the spinner and the `sr-only` `common.loading` text.
  Never hand-roll these attributes; `resend-verification.tsx` predates the prop and is not a
  model. (US-01-09-web)
- The caller still guards the click with its synchronous `useRef` lock, and sets a constant
  `aria-label` only while a countdown runs. The action runs through `useMutation` (§6); tests
  await the pending attributes, which TanStack renders one macrotask after the click.
  (US-01-05-web, US-01-08-web)

## Forms under Activity

A form that navigates away after success stays mounted and hidden under Activity
(`cacheComponents`; `02-guides/preserving-ui-state.md` → Resetting stale status messages).

- Its hook resets the form, the mutation and the "succeeded" lock in a `useLayoutEffect` cleanup
  guarded by that ref, so a finished submit starts fresh and an unsubmitted draft survives. Test
  it in `<Activity mode>` toggled hidden → visible. (US-02-02-web)
- An edit form bound to a resource `version` resets on **every** hide, with no "succeeded" guard.
  An outcome that resolves while hidden is dropped, and the invalidation still runs.
  (US-02-04-web)
- A form whose opening value comes from a search param (`/goals/create?projectId=`) is keyed by
  that value in its gate, because Next.js keeps the page across a search-param change. A `Select` puts the chosen label in the server HTML itself. A form field joins through a `Controller`, and a bare `register(name)` in tab order keeps its slot for the first-error focus. (US-03-18-web) Test it with `renderToString` + `hydrateRoot` and a rerender
  with the new param. (US-03-10-web)
- A form in a dialog arms the guard with `useUnsavedChangesGuard(hasChanges, close, 'dialog')`. The question then reads `unsavedChanges.dialogDescription`, Esc, an outside click and close go through `request(close)`, and Cancel awaits `leave()` then closes. `disarm()` cancels only an armed or queued guard; `leave()` always does. (US-04-04-web)
