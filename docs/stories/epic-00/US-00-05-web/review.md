---
artifact_type: review
story: US-00-05-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T23:25:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-05-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-05-web/tests.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-05-web/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2fc2c7af086a }
---

# US-00-05-web — Review

Diff reviewed: `git diff 6f60bd6 -- apps/web pnpm-lock.yaml` plus the untracked files under
`apps/web` (`error-toast.tsx`, `toaster.tsx`, `sign-in-toast.ts` and their specs). `README.md`,
`docs/stories/epic-01/{backlog,decisions}.md`, `docs/workflow/*` and the two implementor
`SKILL.md` files are workflow changes, not story code. The new IMPLEMENTATION loop-back
`test_gap: TEST_FIRST` does not conflict with anything in this story (it is the route tests.md v2
came through).

## Verdict

PASS — every check passes, every AC has a passing test (visual focus widths and the screen reader
remain manual), the test hashes match `tests.md`, and no finding is blocking.

## Checks

Run from the repository root, 2026-11-14 (UTC).

| Command                                          | Exit | Result                                                                                           |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                     | 0    | PostgreSQL + Mailpit up                                                                          |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | Prisma Client 7.10.1 generated                                                                   |
| `pnpm --filter @archipelago/web lint`            | 0    | no output                                                                                        |
| `pnpm --filter @archipelago/web typecheck`       | 0    | `next typegen && tsc --noEmit` clean                                                             |
| `pnpm --filter @archipelago/web test`            | 0    | Test Files 63 passed (63); Tests 682 passed (682)                                                |
| `pnpm --filter @archipelago/web build`           | 0    | build succeeds; `/en/login`, `/uk/login`, BFF routes listed                                      |
| `pnpm install --frozen-lockfile`                 | 0    | lockfile in sync                                                                                 |
| `git diff 6f60bd6 -- pnpm-lock.yaml`             | —    | only `sonner@2.0.8` added (plan Checks)                                                          |
| `shasum -a 256` on the 10 test files of tests.md | —    | all 10 match tests.md v2                                                                         |

Not run: `pnpm --filter @archipelago/api …` and api e2e (web-only story, nothing in `apps/api`
changed); web `test:int` (no `bff`, session or route-handler change). Manual checks of plan Checks
(focus border widths and colors in a browser, 360 px toast width, a screen reader hearing two
identical errors twice) were not performed: no browser or screen reader in this environment.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                 | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| AC-1 | `styles/theme.spec.ts` (exact values, 11 contrast pairs, `accent-bright` used only in theme/utilities/logo, logo `text-accent-bright`)                                                                                                | yes     |
| AC-2 | `theme.spec.ts` (`--input` `#868e96` ≥ 3:1, `field-focus` source), `components/ui/input.spec.tsx`, `password-input.spec.tsx`; rendered 2px border is manual (jsdom has no computed focus style)                                     | yes     |
| AC-3 | `button.spec.tsx` (shadow per variant, `outline`), `theme.spec.ts` (`link` utility), `sign-in-form.spec.tsx` "styles both links with the shared link utility"                                                                         | yes     |
| AC-4 | `error-toast.spec.tsx`, `toaster.spec.tsx`, `sign-in-toast.spec.ts`, `sign-in-form.spec.tsx` (401/unexpected toasts en/uk, new submit dismisses, Close by keyboard, field errors without toast), `use-sign-in-form.spec.tsx`, `layout.spec.tsx` | yes     |
| AC-5 | `toaster.spec.tsx` (polite region named exactly, present before any toast), `sign-in-form.spec.tsx` (`MutationObserver` probe: two 401s → two additions, same-tick answer, toast after focus), hook call-order test; real screen reader is manual | yes     |
| AC-6 | `sign-in-form.spec.tsx` rate-limit block (warning toast without digits, "Sign In (3s)" visible with constant name, Enter blocked leaves the same node, enabled at 0 with toast kept, header fallbacks, `uk`), hook `submitName` test | yes     |
| AC-7 | `sign-in-form.spec.tsx` (client and server error cleared on edit, no revalidation on blur, other field kept, toast survives edit), hook `register(...).onChange` tests                                                                | yes     |

## Findings

| #   | Severity     | Part         | File:line                                                         | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                         |
| --- | ------------ | ------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | non-blocking | Correctness  | `apps/web/src/features/auth/hooks/use-sign-in-form.ts:71,92-93`   | If the form unmounts while the request is pending (e.g. the user follows "Create one" or "Forgot password?"), the unmount cleanup runs first and the late failure then calls `showErrorToast` — a `duration: Infinity` toast ("Invalid email or password.") appears on the next page and stays until closed. The old `setFailure` on an unmounted component was harmless; the global toast store is not. Edge case, introduced by this story.                 | Skip `showToastOf` after unmount (an `isMounted` ref set in the existing effect, or an `AbortController` on the mutation). A follow-up story or a quick fix before acceptance; human's call.               |
| 2   | non-blocking | Correctness  | `apps/web/src/components/ui/error-toast.tsx:60`                   | `dismissible: false` was chosen because jsdom lacks `setPointerCapture`: production behavior shaped by the test environment. The result itself fits AC-4 ("stays until the user closes it"; the spec never asked for swipe), and the code comment states the behavior honestly. It also makes sonner skip its focus-restore bookkeeping on `[data-dismissible=false]` (index.mjs ~1183), which does not affect AC-5 (focus never enters the toast). | Acceptable as is. If swipe-to-dismiss is wanted on mobile later, stub `Element.prototype.setPointerCapture` in `src/test/setup.ts` and drop the option, rather than shaping prod code for jsdom.             |
| 3   | non-blocking | Readability  | `apps/web/src/features/auth/hooks/use-sign-in-form.ts:16,93`      | `await nextMacrotask()` relies on an implementation detail of react-hook-form 7.91 (`setFocus` focuses inside `setTimeout`, verified in `index.esm.mjs:3693`). It is commented and guarded by the hook's call-order test and the form's "toast only after the password has the focus" test, so an RHF upgrade that changes it fails loudly.                                                                                                             | None now. If a second form needs the same order, move "focus, then toast" into a shared helper instead of copying the macrotask.                                                                           |
| 4   | non-blocking | Correctness  | sonner 2.0.8 (`<li tabIndex=0>`)                                  | Each toast `<li>` is a Tab stop before its Close button (plan D2 accepted it). With one toast at most, this is one extra stop at the end of the page; the Close button stays reachable and named (AC-4).                                                                                                                                                                                                                                                    | Accept; revisit only if a11y testing flags it.                                                                                                                                                              |
| 5   | non-blocking | Readability  | `apps/web/src/styles/utilities.css:12`                            | `field-focus` uses the unnamed `group` (`group-has-[button:focus-visible]`). Any future ancestor with class `group` that contains a focused button (a card, a list row) would paint the 2px focus border on every `Input` inside it.                                                                                                                                                                                                                        | Use a named group (`group/field` on the `PasswordInput` wrapper, `group-has-[button:focus-visible]/field:` in the utility) when the next story touches it.                                                    |
| 6   | non-blocking | Correctness  | `apps/web/src/components/ui/button.tsx:23`                        | The shadow is a compound variant on `default`+`default` size, so `variant="outline" size="icon"` would still get `shadow-sm` (spec: "icon buttons carry none"). No such button exists today; the compound-variant deviation itself is justified (the default-variant icon button must stay flat).                                                                                                                                                          | Move `shadow-sm` from the `outline` variant into a second compound entry (`outline`+`default`) when an outline icon button first appears.                                                                   |
| 7   | non-blocking | Readability  | `apps/web/src/components/ui/error-toast.tsx:8-13`                 | `error-toast.tsx` exports `ErrorToastContent` (approved by the spec) and `ToastId` (plan row 8). §8 allows a `components/ui` file to export only the argument type of its render prop; these are the argument and return types of exported functions, a small extension of that rule.                                                                                                                                                                     | Promote the extension (P5 below) so the next ui primitive with an imperative API follows the same rule.                                                                                                    |

## Promote

Each item is inserted verbatim into `apps/web/docs/web-patterns.md` at HUMAN_ACCEPTANCE.

- **P1** — §7 "Error format: BFF → browser", replace the bullet starting "Forms: `useMutation` `onError`" with:
  `- Forms: \`setError(field, { type: 'server', message: code })\` for each field error; a \`code\` without fields is an error toast, never a form-level alert (D-01-20, US-00-05-web).`
- **P2** — §7, in the last bullet ("Form mutations: …"), replace "and shows a form-level alert for a \`code\` without fields." with:
  `and shows an error toast for a \`code\` without fields.`
- **P3** — §7, append bullet:
  `- Error toasts (US-00-05-web, D-01-20): one \`<Toaster />\` (\`components/ui/toaster.tsx\`, \`sonner\`, top-center, region named \`toast.region\`, polite live region mounted before any toast) after the page content in \`[locale]/layout.tsx\`. Forms call \`showErrorToast(content)\` / \`dismissErrorToast(id)\` from \`components/ui/error-toast.tsx\`; no hook renders JSX. A toast stays until its Close button (\`toast.dismiss\` key), the next submit or its replacement. A form shows at most one error toast and makes a **new** toast per failed attempt: it dismisses the previous id at submit and again right before showing the next, so an identical repeated error is announced again. On failure the form first resets and focuses the field, then shows the toast; the toast never takes focus. The hook dismisses its toast on unmount. Field errors stay text under the field.`
- **P4** — §9 "Styles", replace the bullet starting "`--primary` (and `--ring`, which follows it) is `#c2410c`" with:
  `- Two oranges (D-01-19, D-01-21, D-01-22). \`--primary\` / \`--ring\` \`#c2410c\` is the AA-safe orange for button fills, links in every state, the required asterisk, the active nav item on \`--primary-soft\`, accents on the canvas and sidebar, and the one 2px focus ring of buttons and links on every surface. \`--accent-bright\` \`#ff5a00\` (3.13:1 on white, non-text only) is used only on white surfaces: the input focus border and the logo mark; it is never text. The resting input border \`--input\` \`#868e96\` reaches 3:1 on white (WCAG 1.4.11). \`src/styles/theme.spec.ts\` asserts the values and every used pair (4.5:1 text, 3:1 non-text). Orange is never an error color: errors use \`destructive\` plus text (NFR-007). (US-00-05-web)`
- **P5** — §9, append bullets:
  `- Inputs use \`field-focus\` (a 2px \`accent-bright\` border on \`:focus-visible\`, \`destructive\` when \`aria-invalid\`, left padding −1px so text does not move, no ring or shadow); a control inside a field (the Show/Hide button) is a plain \`<button>\` with no ring, and its wrapper is a \`group\` so the field shows the border. Buttons and links keep \`focus-ring\`. Text links use the \`link\` utility (\`text-primary\`, underline on hover only, \`focus-ring\`). Form buttons (\`default\`, \`outline\`) carry \`shadow-sm\`; \`ghost\` and icon buttons do not. (US-00-05-web)`
- **P6** — §8 "File roles", in the bullet starting "`components/ui` and `components/layout` hold generic primitives", replace "A `components/ui` component may export the argument type of its render prop next to it (e.g. `FieldControlProps` in `field.tsx`). (US-00-03-web)" with:
  `A \`components/ui\` file may export the argument type of its render prop, and the argument and return types of its exported functions, next to it (e.g. \`FieldControlProps\` in \`field.tsx\`, \`ErrorToastContent\` and \`ToastId\` in \`error-toast.tsx\`). (US-00-03-web, US-00-05-web)`
- **P7** — §10a "Form primitives", replace the sentence "A live countdown inside the `role=\"alert\"` region is `aria-hidden`; the announced text is a constant sentence with no changing number, so it is read once. (US-01-01-web, F3)" with:
  `A retry countdown is visible text on the disabled submit button ("Sign In (3s)") whose \`aria-label\` keeps the constant name while waiting, so it is not re-announced each second; the rate-limit toast carries no number. A submit blocked by the countdown sends nothing and leaves the toast. (US-01-01-web F3, US-00-05-web)`
- **P8** — §10a, append:
  `A field error clears with its \`aria-invalid\` as soon as the field is edited (the hook wraps \`register\` so \`onChange\` calls \`clearErrors(name)\`), and \`useForm({ reValidateMode: 'onSubmit' })\` validates again only on the next submit. (D-01-20, US-00-05-web)`
- **P9** — §12 "Tests", append bullet:
  `- \`sonner\` keeps toasts in a module-level store: a spec that shows a toast dismisses all in \`afterEach\` (\`act(() => { toast.dismiss(); })\`) and waits with \`waitFor\`/\`findBy\`, because dismissal runs in an animation frame. A spec that switches back from fake timers first advances them (\`act(() => vi.advanceTimersByTimeAsync(50))\`), otherwise jsdom's animation-frame loop stops and later dismissals never reach the DOM. (US-00-05-web)`

## For the human

- **Decide on Finding 1** (late failure after leaving the sign-in page leaves a persistent toast on
  the next page). It is small and non-blocking; fix now or record a follow-up.
- **Manual checks before accepting** (not possible in jsdom): in a browser at 360 px, `en` and `uk`,
  focus the email, password and Show/Hide button (2px `#ff5a00` border, text does not move;
  `destructive` when invalid), Tab to a link (2px `#c2410c` ring), trigger a wrong password twice
  and a 429; with VoiceOver or NVDA, confirm the two identical errors are read twice and the
  countdown is not re-read every second.
- **Deviations judged:** compound-variant shadow (justified, F6 notes the outline-icon gap);
  `dismissible: false` (acceptable for AC-4, motivated by jsdom — F2); macrotask before the toast
  (needed, RHF focuses in a timeout — F3); extra Tab stop on the sonner `<li>` (accept — F4);
  `showErrorToast(content)` returning a new id per call instead of taking one (allowed by the
  spec's planner clause, plan D3).
- §9 today says "do not add a second, brighter orange token"; this story intentionally reverses
  that (D-01-19/21/22), so P4 must be applied at acceptance or the pattern file contradicts the code.
- `sign-in-alert.tsx` is deleted in the working tree but not staged; the story commit must include
  the deletion.
- Follow-ups for later stories: registration and reset forms adopt the toast, `field-focus` and
  clear-on-edit (spec Out of scope); a named `group` for `field-focus` (F5).
