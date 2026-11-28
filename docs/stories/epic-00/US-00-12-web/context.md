---
artifact_type: context
story: US-00-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T14:15:38Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
---

# US-00-12-web — Context

## Story in one line

The product-wide toast (`showErrorToast`, sonner) changes from "stays until Close" to "gone
after 10 s, paused while hovered or focused, Close dismisses earlier" (FR-049, D-02-22). The
three success notifications (Edit Project Save, Restore Project, Check Your Inbox Resend) are
removed together with their strings, and the `success` tone goes with them. Error toasts,
banners, field errors and the inline Google alert stay as they are.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-049 — Notifications of action results

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### Q32 / D31

> - **Decision:** D31 — A toast is shown only for an error and disappears after 10 seconds (pause on hover/focus, Close stays); a success shows no notification. Adds FR-049. Affects FR-015, FR-022, EPIC-02…EPIC-05, design README.

#### FR-015 — Archive and restore Project

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate, without a confirmation or a success notification (FR-049); Goals keep their own states.

#### FR-011 — Email verification status and resend on the Account page (for C1)

> - **Acceptance criteria:** The Account page (A9) always shows Verified/Unverified; resend follows BR-004 cooldown. Accounts registered or linked with Google show Verified and "Signed in with Google".

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-022

> | PRJ-BR-022 | After Save Changes, navigate to Project Details; no success notification (BRD FR-049). |

#### PRJ-BR-023

> | PRJ-BR-023 | Restore requires no confirmation; the Active state is the confirmation, no success notification (BRD FR-049). |

#### PRJ-BR-024

> | PRJ-BR-024 | Notifications are shown only for errors and disappear after 10 seconds (BRD FR-049). |

#### UF-03 step 4

> 4. On success, return to Details.

#### UF-06 step 3

> 3. Project becomes Active; no success notification is shown.

#### PRJ-AC-019

> - **PRJ-AC-019:** On success, navigate to Details; no success notification is shown.

#### PRJ-AC-031

> - **PRJ-AC-031:** Restore changes the Project to Active; no success notification is shown.

#### PRJ-AC-042

> - **PRJ-AC-042:** A notification is shown only for an error; it disappears after 10 seconds, pauses while hovered or focused and can be closed earlier.

#### §11 QA rows

> | Restore Archived Project | Immediate restoration, no success notification |

> | A failed action | Error notification that disappears after 10 seconds |

### docs/stories/epic-02/decisions.md

#### D-02-22 — Notifications only for errors, gone after 10 seconds

> - **Decision:** A toast is shown only when an action fails (form-level, server or unexpected error); field errors stay under their fields. Every toast disappears by itself 10 seconds after it appears; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier. A success shows no notification: the result is the confirmation (the page opened after Save, the Active state after Restore, a closed dialog with refreshed data). Banners, inline alerts and inline save status are not notifications and are unchanged. The `success` toast tone is withdrawn. Supersedes the lifetime part of D-01-20 (EPIC-01; that file is not edited) and of D-02-14, and the success part of PRJ-BR-022, PRJ-BR-023, PRJ-AC-019, PRJ-AC-031 as they read before epic revision 9dd7937. The position of D-02-14 stays. D-01-20 kept toasts until dismissed for WCAG 2.2.1; the owner chose 10 s with pause on hover and focus instead.

#### D-02-14 — Toast position (kept)

> - **Decision:** Every toast of the product (one `Toaster`, every route group) sits at the top right, its top edge just below the app header with a small gap, 16 px from the right edge, on every width and page; it never covers the header controls (LocaleToggle, profile menu with Log out).

> - **Superseded in part by D-02-22** (2026-11-28): the `success` tone and the "stays until Close" lifetime are withdrawn; the position stays as decided here.

#### D-02-20 — Edit Project returns to where Edit was started

> - **Decision:** Save, Cancel and the back link of the Edit Project page return to the page Edit was started from. Edit on a Projects list row → the Projects list in the filter it showed (Active or All), and the back link reads "Projects". Edit on Details, an edit URL opened directly, or an unknown or tampered origin → the Project's Details. `409 project_archived` and the archived-gate redirect always go to Details.

### docs/design/README.md

#### Foundations — Messages

> - **Messages.** A toast (top right, at header level, on every page) reports a failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a success shows no toast (BRD FR-049). Where a mockup draws a success toast, this correction wins.

#### EPIC-02 — Toasts

> - **Toasts** are top right for the whole product (built by US-00-08-web, web-patterns §7).

#### EPIC-02 — success tone withdrawn

> The `success` toast tone for Save and Restore was withdrawn on 2026-11-28 (BRD FR-049, D31).

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 — Web: no automatic retry

> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays open with the entered values and shows the error; the queries of the affected resource are invalidated so the user sees the authoritative state; the user repeats the action. The repeat is safe by rules 1–5.

## Existing code

| What                                                     | Where                                                                                                                                                                                                                                                                                                                    | Use                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `showErrorToast(content)` / `dismissErrorToast(id)`      | `apps/web/src/components/ui/error-toast.tsx`                                                                                                                                                                                                                                                                             | The one place a toast is created: `toast.custom(…, { duration: Infinity, dismissible: false })`. The 10 s lifetime goes here, not into `ErrorToast`.                                                                                                                                                                                                                                                                                                                       |
| `ErrorToast` look, `ErrorToastContent.tone`, `TONES`     | same file                                                                                                                                                                                                                                                                                                                | Tones `destructive`, `warning`, `info`, `success`; `success` = `CircleCheck`, `border-success bg-success-soft`. The `success` entry and its icon import are removed. The `success-*` tokens stay (badges, `verify-email.tsx`).                                                                                                                                                                                                                                             |
| `Toaster`                                                | `apps/web/src/components/ui/toaster.tsx`                                                                                                                                                                                                                                                                                 | sonner `Toaster`, top right, offset `4rem`/`1rem` (D-02-14), `customAriaLabel = toast.region`. Position unchanged.                                                                                                                                                                                                                                                                                                                                                         |
| `useErrorToast()`                                        | `apps/web/src/hooks/use-error-toast.ts`                                                                                                                                                                                                                                                                                  | One toast per form, `show` dismisses the previous id first (AC-1 "new attempt replaces it"), dismiss on unmount. Unchanged in shape.                                                                                                                                                                                                                                                                                                                                       |
| sonner 2.0.8 timer                                       | `apps/web/node_modules/sonner/dist/index.mjs` ~643–680, ~1170–1200                                                                                                                                                                                                                                                       | A finite `duration` auto-closes; the timer pauses when `expanded \|\| interacting \|\| isDocumentHidden`. `expanded` is set by `onMouseEnter`/`onMouseMove` on the toaster list (hover pauses every toast in it). **Keyboard focus does not pause:** the list's `onFocus` only records `isFocusWithinRef`. AC-2's focus pause is therefore not given by the library and needs its own handling. sonner uses `setTimeout` and `new Date()`, so Vitest fake timers drive it. |
| Inline Google alert                                      | `apps/web/src/features/auth/components/google-sign-in-alert.tsx`                                                                                                                                                                                                                                                         | Renders `ErrorToast` directly inside `role="alert"`, without sonner, so a lifetime added in `showErrorToast` cannot reach it (story Notes, FR-049 bullet 4).                                                                                                                                                                                                                                                                                                               |
| Edit Save success toast                                  | `apps/web/src/features/projects/hooks/use-edit-project-form.ts` `leaveFor(href, tone: 'success' \| 'warning', title)`                                                                                                                                                                                                    | `updated` → `leaveFor(returnHref, 'success', projects.edit.saved)`. It becomes a plain `router.replace(returnHref)` (D-02-20 target kept). The `archived` branch keeps its `warning` toast `projects.edit.archivedNotSaved`.                                                                                                                                                                                                                                               |
| Restore success toast                                    | `apps/web/src/features/projects/hooks/use-project-state.ts` (the effect after the re-read)                                                                                                                                                                                                                               | `call.reached` on restore → `showToast({ tone: 'success', title: projects.details.restored })` plus `focusProjectTitle()`. Only the toast goes. The Archive error (`archiveDialog.error`) and the Restore `errors.unexpected` toasts stay (ADR-016 §6).                                                                                                                                                                                                                    |
| Check Your Inbox resend                                  | `apps/web/src/features/auth/hooks/use-check-inbox.ts`                                                                                                                                                                                                                                                                    | `outcome.ok` → `countdown.start(…)` plus `errorToast.show({ tone: 'info', title: auth.forgotPassword.inbox.resendSent })`. The toast goes; the restarted countdown stays as the confirmation (AC-5).                                                                                                                                                                                                                                                                       |
| Account resend                                           | `apps/web/src/features/auth/utils/resend-outcome.ts`, `hooks/use-resend-verification.ts`                                                                                                                                                                                                                                 | `sent` already shows no toast. `already_verified` → `info` toast `account.resend.alreadyVerified` plus `router.refresh()` and focus on the email heading (C1).                                                                                                                                                                                                                                                                                                             |
| Error toasts that stay (now with 10 s)                   | `features/auth/utils/{sign-in,register,password-reset-outcome,resend-outcome}.ts`, `hooks/use-log-out.ts`, `hooks/use-unverified-banner.ts`, `hooks/use-reset-password-form.ts`, `features/projects/hooks/*`                                                                                                             | `destructive` and `warning` callers are not changed.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Strings removed (`en` + `uk`)                            | `apps/web/src/features/i18n/messages/{en,uk}.json`                                                                                                                                                                                                                                                                       | `projects.edit.saved`, `projects.details.restored`, `auth.forgotPassword.inbox.resendSent`. `toast.dismiss` / `toast.region` stay.                                                                                                                                                                                                                                                                                                                                         |
| Specs that assert a success toast or "stays until Close" | `components/ui/error-toast.spec.tsx`, `features/projects/hooks/use-project-state.spec.tsx`, `features/projects/components/project-state-actions.spec.tsx`, `features/projects/hooks/use-edit-project-form.spec.tsx`, `features/auth/hooks/use-check-inbox.spec.tsx`, `features/auth/components/forgot-password.spec.tsx` | Candidates for TEST_FIRST to change because FR-049 changed the requirement. Other specs that use fake timers with toasts (auth forms, resend, banner) are re-run.                                                                                                                                                                                                                                                                                                          |

Dependency: none (`depends_on: null`); no BFF route, API call or OpenAPI change.

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                                                                                                                                    | Source                                                     |
| --- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| R1  | Does the countdown pause while the browser tab is hidden (C2)? | Yes, and nothing has to be built for it. sonner pauses every timed toast while `document.hidden` (`isDocumentHidden` in the timer effect). The pause cannot be switched off in 2.0.8. FR-049 does not forbid it, and it helps WCAG 2.2.1. Human may veto. | `sonner/dist/index.mjs` ~667; FR-049                       |
| R2  | Does the inline Google sign-in alert get the 10 s lifetime?    | No: it is not a toast (FR-049 bullet 4, D-02-22 "inline alerts … unchanged") and it does not go through sonner.                                                                                                                                           | `google-sign-in-alert.tsx`; web-patterns §7 (US-01-11-web) |
| R3  | Where does Edit Save go without the toast?                     | Its D-02-20 return target, unchanged (`returnHref`).                                                                                                                                                                                                      | D-02-20; `use-edit-project-form.ts`                        |
| R4  | Is focus after Restore unchanged?                              | Yes: `focusProjectTitle()` stays on the success path (09a: focus moves to the page title when the action removes its trigger).                                                                                                                            | `use-project-state.ts`; 09a (US-02-05-web)                 |
| R5  | Does the toast position change?                                | No. D-02-14's position stays (D-02-22).                                                                                                                                                                                                                   | D-02-14, D-02-22                                           |
| R6  | Does the toast take focus?                                     | No, and that stays so (AC-2; web-patterns §7 "the toast never takes focus").                                                                                                                                                                              | 07-bff-errors.md                                           |
| R7  | Does hover on one stacked toast pause the others too?          | Yes, sonner's `expanded` belongs to the whole list. This meets "pointer over it". At most one toast per form exists anyway (`useErrorToast`).                                                                                                             | sonner ~1190; `use-error-toast.ts`                         |
| R8  | Does a WCAG 2.2.1 question remain for the 10 s lifetime?       | No, the owner settled it: 10 s with pause on hover and focus (D-02-22).                                                                                                                                                                                   | D-02-22                                                    |

## Questions for the human

### Q1 [scope] — blocking (story C1)

- **Question:** On the Account page, Resend answers `409 email_already_verified`. The page then shows the `info` toast "Your email is already verified." (`account.resend.alreadyVerified`), refreshes and focuses the email heading. Is this a failed action whose toast stays, now with the 10 s lifetime? Or is it a success-like result whose toast is removed, because the refreshed status is the confirmation?
- **Why it matters:** FR-049 bullet 3 counts "the changed status" as the confirmation, and the page does show Verified after the refresh. But the request was refused (409). If the toast is removed, the `info` tone loses its last caller (Check Your Inbox's `info` toast is removed by AC-5). The tone, its `Info` icon entry and the string would then go as well (no speculative options, AGENTS.md §5), and the `resend-outcome` tests change.
- **Recommended:** keep it as a 10 s `info` toast. The user pressed Resend and nothing was sent. Without a message, the page silently changes from Unverified to Verified, and the user cannot tell why no email arrives. The tone keeps one real caller.

### Q2 [states] — non-blocking

- **Question:** When does the paused countdown resume? AC-2 says "when both have left" (pointer and keyboard focus). Should it restart the full 10 s, or continue with the time that was left?
- **Why it matters:** sonner continues with the remaining time for hover. A focus pause built on top must behave the same, and the tests pin one of the two.
- **Recommended:** continue with the remaining time, the same as sonner's hover pause. One rule for both inputs.

### Q3 [a11y] — non-blocking

- **Question:** sonner pauses on hover over the toaster list but not on keyboard focus. Should the focus pause be built at the toaster level (any focus inside the toast region pauses every toast, mirroring hover)? Or per toast (only the toast whose Close button has focus)?
- **Why it matters:** It decides where the code lives (`toaster.tsx` vs `error-toast.tsx`) and what the AC-2 test asserts when two toasts are stacked (e.g. a Log out failure next to a form error).
- **Recommended:** toaster level, mirroring hover, so pointer and focus pause the same set. In practice there is one toast at a time.

## Needs an ADR

None.

## Drift

- `EPIC-02 §10` row 04 ("Save success") and row 07, plus the design README EPIC-02 table ("Save success", "Restore (+ … success …)"), still list success states. PRJ-AC-019, PRJ-AC-031 and FR-049 win: there is no success toast. The README's own "withdrawn on 2026-11-28" line already says so.
- `EPIC-02 §4` "Save or Cancel → `/projects/[id]`" and PRJ-BR-022 / PRJ-AC-019 "navigate to Details" are narrowed by D-02-20 (return target). Only the "no success notification" part binds here.
- `PRD v1.2` quality table row "UI states" lists "success" generically. The BRD (FR-049) wins for notifications.
- Story wording: the string is `auth.forgotPassword.inbox.resendSent` in the message files (the story writes `forgotPassword.inbox.resendSent`).
- web-patterns §7 (toast bullet) still says "stays until its Close button" and describes the `success` tone. This story promotes the new rule at HUMAN_ACCEPTANCE (story Notes).

## Mockups (web)

No mockup changes. Open them only to see what is overridden:

- `docs/design/mockups/epic-02-projects/03-project-details.html`: states "Save success" and "Restore → success" draw a success toast. Overridden by Foundations "Messages": the page shows the Active state with no toast.
- `docs/design/mockups/epic-02-projects/04-edit-project.html`: its toast mention is not a requirement. Error toasts keep the drawn look.
- `docs/design/mockups/foundations/index.html` (~line 152): the "Success (toast tone)" sample is overridden. The "Error (toast tone)" sample stays the reference look.
