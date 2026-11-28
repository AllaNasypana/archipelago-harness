---
artifact_type: specification_review
story: US-02-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T15:24:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-07-web/spec.md, version: 3 }
verdict: PASS
---

# US-02-07-web — Specification review

## Verdict

PASS: v2's only blocking finding (F7) is resolved. The remaining findings are non-blocking and go
to the plan.

## Previous findings

- F7 resolved: `useSessionEndedRedirect` and `useSignedOutListener` call only a synchronous `disarm()` before `window.location.replace`. The handler keeps its `(body) => boolean` contract. The disarm-path table gives the order. I checked this against `src/hooks/use-session-ended-redirect.ts` and `features/auth/hooks/use-signed-out-listener.ts`.
- F8–F11 still open, all non-blocking. The spec hands them to the plan (Feedback addressed). The plan must cover each of them.

## Findings

| #   | Severity     | Area         | Spec location                                       | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Fix                                                                                                                                                                                                                                                   |
| --- | ------------ | ------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F12 | non-blocking | Faithfulness | Disarm-path table, "Session ended, signed out…" row | The row says "no extra entry left". While the guard is armed, the history is [prev, Create, sentinel]. `replace` overwrites only the sentinel, so Create's own entry stays under Session Expired or Login. Today `replace` overwrites Create, so Back skips it. With the guard, Back from Session Expired or Login goes back to Create. The protected layout then redirects again, or bfcache restores the old Create document with the guard off. AC-5 (no dialog, no prompt) still holds. | Plan: correct the row to state the extra Back step. Add "session ended while dirty, then Back" to the manual Back check. Accept the extra step or propose another option; do not claim parity.                                                        |
| F13 | non-blocking | Testability  | Guard state → Discard; Form wiring → Cancel         | `leave()` resolves on the `popstate` from its own `history.back()`. Next's own `popstate` handler also starts a restore navigation to Create's URL. Then `router.push` or `router.replace` runs straight away. The two router navigations can race. Open points covers reload and remount but not this race.                                                                                                                                                                                | Plan: name the order (the push runs after Next has handled the `popstate`, e.g. on the next macrotask, or another proven way). Unit-test that the held navigation is the final URL. Include Cancel, create and Discard→link in the manual Back check. |

## Checked

- **Coverage:** OK. Story AC-1…AC-5, clarification Q1–Q8 / A1–A5 and every Spec checklist item are in the spec. AC-6 and AC-7 follow from the Back mechanism. The story's "any other in-app link" is met on Create: from the code, its only in-app links are the back link, the sidebar and drawer links, the logo and Cancel. The profile menu holds only Log out, and the unverified banner renders on the Dashboard only.
- **Testability:** F13 (F8 carried). Each AC is observable. AC-4, AC-6 and AC-7 are manual checks backed by unit tests on the calls, as the contract requires.
- **Context:** OK. I re-checked three sources word for word. FR-050 is BRD l. 648–656. PRJ-BR-025 and PRJ-AC-043…045 are EPIC-02 l. 59 and 197–199. D-02-24 is decisions l. 350–366. Nothing next to them binds the story beyond what the packet holds.
- **Faithfulness:** F12. Nothing is invented. D-02-24's copy, action order, Escape/outside = Stay, focus fallback and silent app exits are all met.
- **Boundaries:** OK. The guard is in `src/providers` and `src/hooks`. The helpers are in `lib/utils`. `GuardedLink` and `UnsavedChangesDialog` are in `components/ui` and import no feature (§8). The Provider sits inside `I18nProvider` in `app/[locale]/layout.tsx`. Every `useSessionEndedRedirect` and `useSignedOutListener` consumer is under that layout (checked), so the throwing hook is safe (§5). No BFF or `bff` schema change.
- **Security:** OK. Sign-out, the broadcast, the session redirect and the locale cookie are unchanged (R8). Discard only holds them, and Discard → Log out lifts the guard before `replace`. Nothing is logged.
- **Contract:** OK. No api call and no mirrored field.
- **Design (web):** OK. There is no mockup (R2). The spec follows the Confirmation template (`max-w-md`, overlay) and Actions (Discard is the one `default`, Stay is `outline` and first). The app-shell exits are listed. UI states, the 360 px layout, and `en` + `uk` for all four keys verbatim from D-02-24 are covered.
- **Conventions:** OK. The Next.js docs are cited (`link.md` → `onNavigate`; linking-and-navigating → Native History API). No ADR is needed. The §13 and §5 / §8 promotions are listed for acceptance.
- **Size and quality:** OK (F11 carried). This is still one story, with the justified cross-shell exception. The fallback split of Back is stated. There is no code and no copied rule text.
- **Risk:** OK. `normal` in both the story and the spec.
