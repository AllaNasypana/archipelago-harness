---
artifact_type: context
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T18:32:13Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 71854e74160a }
  - { path: apps/web/docs/web-patterns.md, commit: 4d99e96722d2 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 59e668675e37 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
---

# US-00-08-web — Context

## Story in one line

Foundation change in `components/ui`: the one `<Toaster />` moves from top center to top right at
the height of the page header on every page, and the toast primitive gains a `success` tone
(check icon, success surface, title carries the meaning) for the Save (PRJ-BR-022, PRJ-AC-019)
and Restore (PRJ-BR-023, PRJ-AC-031) results of later stories; existing tones and the toast
lifecycle of web-patterns §7 / D-01-20 stay as they are. No new strings, no api call.

## Sources

### docs/design/README.md

#### Foundations — Messages

> - **Messages.** A toast (top right, at header level, on every page) reports the result of an action; a banner reports a lasting
>   state of the page; a state block (icon, title, text, optional action) replaces the content for
>   Empty, load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### HTML mockups — precedence

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### EPIC-02 — Toasts

> - **Toasts** are top right for the whole product; the built `Toaster` is top center
>   (web-patterns §7) and moves with the same follow-up.

#### EPIC-02 — Approved

> - **Approved** (owner, 2026-11-26): the row actions above, a `success` toast tone for Save and
>   Restore, and the Archive failure shown inside the dialog. **PROPOSAL** (confirmed in
>   US-02-04-web clarification): the message after `409 stale_write` on Edit.

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-015

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate with a toast; Goals keep their own states.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-022

> | PRJ-BR-022 | After Save Changes, navigate to Project Details with a success message. |

#### PRJ-BR-023

> | PRJ-BR-023 | Restore requires no confirmation; show a success notification when complete. |

#### UF-06 step 3

> 3. Project becomes Active; show **Project restored** success notification.

#### PRJ-AC-019

> - **PRJ-AC-019:** On success, navigate to Details and show a success message.

#### PRJ-AC-031

> - **PRJ-AC-031:** Restore changes the Project to Active and shows a success notification.

#### §4 — Restore Success

> | Restore Success | `/projects/[id]` | Restored Active state and success notification. |

#### §10 — 07

> | 07 | Restore Success | `/projects/[id]` | Active state, success toast, preserved Goal statuses |

#### Mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width.

### docs/stories/epic-01/decisions.md

#### D-01-20 — Where form errors appear

> - **Decision:** Form-level and unexpected server errors appear as toasts (`sonner`, chosen over `react-toastify`) that stay until the user dismisses them (WCAG 2.2.1); field errors stay as text under their fields. A `429` also shows a toast, while the countdown stays on the disabled submit button. Editing a field clears its error indicator at once; it is validated again on the next submit. An invalid form sends no request. Replaces the "form-level alert" of web-patterns §7 / §10a at the US-00-05-web HUMAN_ACCEPTANCE.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

No other ADR binds this story (no ids, dates, api errors, scoping, concurrency or names).
`docs/stories/epic-02/decisions.md` has no entry that affects it (D-02-13 concerns query keys of
the consumers only).

## Existing code

| What                                                                                                                                                                                                                                               | Where                                                                            | Use                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Toaster` — `<Sonner position="top-center" theme="light" customAriaLabel={messages.toast.region} />`                                                                                                                                               | `apps/web/src/components/ui/toaster.tsx`                                         | change position/offsets here; keep region name and theme                                    |
| Mounted once after the page content, outside every route-group layout                                                                                                                                                                              | `apps/web/src/app/[locale]/layout.tsx`                                           | unchanged: covers app shell, auth, onboarding and public pages (AC-1)                       |
| `ErrorToast`, `ErrorToastContent` (`tone: 'destructive' \| 'warning' \| 'info'`), `ToastId`, `showErrorToast` (`toast.custom`, `duration: Infinity`, `dismissible: false`), `dismissErrorToast`; `TONES` map `{ Icon, box, icon }`                 | `apps/web/src/components/ui/error-toast.tsx`                                     | add the `success` entry; box width `w-[min(calc(100vw-2rem),24rem)]`                        |
| `useErrorToast()` (`show`, `clear`, dismiss on unmount)                                                                                                                                                                                            | `apps/web/src/hooks/use-error-toast.ts`                                          | unchanged; Save/Restore toasts shown before a navigation use `showErrorToast` directly (§7) |
| Tests asserting the old position: `'shows toasts at the top center (AC-4)'` → `data-y-position=top`, `data-x-position=center` on `[data-sonner-toaster]`                                                                                           | `apps/web/src/components/ui/toaster.spec.tsx`                                    | changes with the story (story Notes); tone tests in `error-toast.spec.tsx` guard AC-3       |
| Tokens `--success #16a34a`, `--success-soft #eaf7ee` (`--color-success`, `--color-success-soft`)                                                                                                                                                   | `apps/web/src/styles/theme.css`                                                  | exist; no new token                                                                         |
| Contrast pairs: `foreground`/`success-soft` 4.5, `success`/`card` 3 asserted; `success` on `success-soft` 2.99:1 recorded as WCAG 1.4.11-exempt for a decorative icon (line 76, US-01-06-web)                                                      | `apps/web/src/styles/theme.spec.ts`                                              | the success icon is `aria-hidden`, title text names the outcome → no new pair               |
| `toast.region` ("Notifications" / "Сповіщення"), `toast.dismiss` ("Close" / "Закрити")                                                                                                                                                             | `apps/web/src/features/i18n/messages/en.json`, `uk.json` (key `toast`, line 276) | reuse; no new key (callers pass the title)                                                  |
| `lucide-react` icons `CircleAlert`, `Clock`, `Info`, `X`                                                                                                                                                                                           | `error-toast.tsx`                                                                | the success icon is `CircleCheck` (mockup `circle-check`)                                   |
| App header `flex items-center gap-1 border-b bg-card px-4 py-2`, controls `h-10` → about 57 px incl. border; LocaleToggle and profile button at its right end                                                                                      | `apps/web/src/components/layout/app-header.tsx`                                  | "header level" reference                                                                    |
| Auth/onboarding layout: no header bar; `LocaleToggle` top right of a centered `max-w-md` column, `py-6`                                                                                                                                            | `apps/web/src/components/layout/auth-layout.tsx`                                 | AC-1 "auth or onboarding" pages                                                             |
| `sonner` 2.0.8: `ToasterProps.offset` and `mobileOffset` (`{ top, right, bottom, left } \| string \| number`); defaults `VIEWPORT_OFFSET '24px'`, `MOBILE_VIEWPORT_OFFSET '16px'`, list width 356 px; `mobileOffset` applies at `max-width: 600px` | `apps/web/node_modules/sonner/dist/index.d.ts`, `index.mjs`, `styles.css`        | both props are needed, or the 360 px layout falls back to the defaults                      |
| Consumers of `showErrorToast` / `useErrorToast` / `ErrorToast` (non-spec): 14 files in `features/auth` (hooks, utils, `google-sign-in-alert.tsx`), `features/projects/hooks/use-create-project-form.ts`, `hooks/use-error-toast.ts`                | `apps/web/src/**`                                                                | size of a rename, if SPECIFICATION chooses one                                              |

## Answered by the repository

| #   | Question                                                             | Answer                                                                                                                                                                                           | Source                                                                 |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| R1  | Which pages does the move cover?                                     | All: the one `Toaster` is in `[locale]/layout.tsx`, above every route group                                                                                                                      | `app/[locale]/layout.tsx`                                              |
| R2  | Do success tokens and a contrast decision exist?                     | Yes, `success`, `success-soft`; the decorative-icon exemption is recorded                                                                                                                        | `theme.css`, `theme.spec.ts:76`, web-patterns §9 (`.status-icon` rule) |
| R3  | Does the success toast need `role="status"` as drawn in `mockup.js`? | No: the toast sits inside sonner's polite region named `toast.region`; a second live role would announce it twice                                                                                | web-patterns §7, `toaster.spec.tsx`                                    |
| R4  | Does the success toast get new strings?                              | No: callers pass the title ("Changes saved", "Project restored" are the consumers' strings, US-02-04-web / US-02-05-web)                                                                         | story.md, mockup 03                                                    |
| R5  | How does a toast shown right before Save's navigation survive?       | `showErrorToast` directly, not `useErrorToast` (that hook dismisses on unmount)                                                                                                                  | web-patterns §7 (US-01-08-web)                                         |
| R6  | How is AC-2 tested without CSS-class queries?                        | By the title text and the icon being `aria-hidden`; the tone classes are already asserted by class in `error-toast.spec.tsx` for the other tones (existing precedent; ADR-001 prefers role/name) | ADR-001 D2, `error-toast.spec.tsx`                                     |
| R7  | Who updates web-patterns §7?                                         | This story, in the same change (position, `success` tone and its use)                                                                                                                            | story.md Notes                                                         |

## Questions for the human

### Q1 [states] — blocking

- **Question:** Does a `success` toast close by itself, or does it stay until Close like the other tones?
- **Why it matters:** `showErrorToast` sets `duration: Infinity` for every tone; D-01-20 decided that for **error** toasts only. The README, mockups and PRJ-AC-019/031 are silent for success. A success toast shown before Save's navigation is dismissed by nothing (R5), so it stays across pages until closed. An auto-close needs a duration no source gives.
- **Recommended:** Stays until Close, same lifecycle as the other tones: consistent with D-01-20 and WCAG 2.2.1, and no invented duration.

### Q2 [design] — blocking

- **Question:** Where exactly is "at header level": over the header's right end as drawn, or just below the header, aligned right?
- **Why it matters:** `mockup.js` `ui.toast` places the toast `absolute inset-x-4 top-1.5` in the shell root, i.e. 16 px from the right and 6 px from the top, on top of the LocaleToggle and profile button (the only Log out entry, FR-004). With Q1 = stays until Close, those controls stay covered until the toast is closed; a focused profile button wholly hidden fails WCAG 2.4.11 (AA, NFR-005). At 360 px the 328 px toast covers almost the whole header; on auth pages it covers the LocaleToggle. The answer sets `offset` and `mobileOffset`.
- **Recommended:** Top right, its top edge just below the app header (about 57 px + a small gap) on all widths and on every page, right offset 16 px — header level without covering the header controls. If the owner prefers the drawn overlay, the spec records the WCAG 2.4.11 risk.

### Q3 [scope] — non-blocking

- **Question:** Keep the names `ErrorToast` / `showErrorToast` / `ErrorToastContent` when they carry a `success` tone, or rename them (e.g. `Toast` / `showToast`)?
- **Why it matters:** The story leaves it to SPECIFICATION; a rename touches about 14 non-spec files plus their specs and web-patterns §7, §8 (Existing code, last row) and widens a foundation story.
- **Recommended:** Keep the names in this story; a rename, if wanted, is its own refactor.

### Q4 [acceptance] — non-blocking

- **Question:** Are AC-4 and the visual part of AC-1 accepted as manual checks?
- **Why it matters:** jsdom has no layout: tests can assert `data-x-position=right`, `data-y-position=top` and the offsets, not that the toast stays in the viewport. The 24rem toast box is wider than sonner's 356 px list, so between about 600 and 640 px, and right-anchored on desktop, it may overflow the list's right edge.
- **Recommended:** Yes: a real browser at 360 px, about 620 px and 1440 px, on an app-shell page and on Login, with no horizontal page scroll and the whole toast visible; evidence = screenshots.

### Q5 [design] — non-blocking

- **Question:** The mockup icon carries `mt-0.5`; the built `ErrorToast` icon does not. Add it for every tone?
- **Why it matters:** AC-3 says the existing tones "look … as before"; the mockup decides layout where documents are silent.
- **Recommended:** No: keep the built alignment for all tones; the mockup offset is drawing detail.

## Needs an ADR

None.

## Drift

- `docs/design/mockups/foundations/index.html` "Messages" still says "Toast (top center)" and "Success (toast tone, proposed)"; the README (Foundations "Messages", EPIC-02 "Approved") wins, as the story states.
- The `mockup.js` comment "Proposed with EPIC-02 (Restore, Save): not in components/ui/error-toast.tsx yet." becomes stale when this story ships. `docs/design/` is outside the web layer; whoever owns the design docs updates it (not this story's files).
- README EPIC-02 "Toasts" says the Toaster "moves with the same follow-up" (the Create-page alignment); the backlog split it into this story (US-00-08-web) and US-02-06-web. Wording only.

## Mockups (web)

- `docs/design/mockups/foundations/index.html` — "Messages" section: the tone surfaces (as banners).
- `docs/design/mockups/_shared/mockup.js` — `TOAST_TONES.success` (`circle-check`, `border-success bg-success-soft text-foreground`, icon `text-success`) and `ui.toast` (position).
- `docs/design/mockups/epic-02-projects/03-project-details.html` — states "04 Save success" and "07 Restore success" (success toast in the shell), "07 Restore error" (destructive toast, same position).
- `docs/design/mockups/epic-02-projects/02-create-project.html`, `04-edit-project.html` — state "Error": destructive toast at the new position.
