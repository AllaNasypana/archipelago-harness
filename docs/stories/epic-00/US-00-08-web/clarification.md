---
artifact_type: clarification
story: US-00-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T18:41:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
---

# US-00-08-web — Clarification

## Questions

### Q1 [states] — Success toast lifetime

- **Status:** answered
- **Question:** Does a `success` toast close by itself, or does it stay until Close like the other tones?
- **Why it matters:** `showErrorToast` sets `duration: Infinity` for every tone; D-01-20 decided that for **error** toasts only. The README, mockups and PRJ-AC-019/031 are silent for success. A success toast shown before Save's navigation is dismissed by nothing (R5), so it stays across pages until closed. An auto-close needs a duration no source gives.
- **Recommended:** Stays until Close, same lifecycle as the other tones: consistent with D-01-20 and WCAG 2.2.1, and no invented duration.
- **Answer:** "До × (Recommended)"
- **Decision:** A `success` toast stays until Close, like every other tone (D-02-14).

### Q2 [design] — Exact position "at header level"

- **Status:** answered
- **Question:** Where exactly is "at header level": over the header's right end as drawn, or just below the header, aligned right?
- **Why it matters:** `mockup.js` `ui.toast` places the toast 16 px from the right and 6 px from the top, on top of the LocaleToggle and the profile button (the only Log out entry, FR-004). With Q1 = stays until Close, those controls stay covered until the toast is closed; a focused profile button wholly hidden fails WCAG 2.4.11 (AA, NFR-005). At 360 px the toast covers almost the whole header; on auth pages it covers the LocaleToggle. The answer sets sonner's `offset` and `mobileOffset`.
- **Recommended:** Top right, its top edge just below the app header (about 57 px + a small gap) on all widths and every page, right offset 16 px.
- **Answer:** "Одразу під шапкою (Recommended)"
- **Decision:** Top right, top edge just below the app header with a small gap, 16 px from the right, on all widths and pages; never over the header controls (D-02-14).

### Q3 [scope] — Keep the ErrorToast names

- **Status:** answered
- **Question:** Keep `ErrorToast` / `showErrorToast` / `ErrorToastContent` when they carry a `success` tone, or rename them?
- **Why it matters:** A rename touches about 14 non-spec files plus their specs and web-patterns §7, §8, and widens a foundation story.
- **Recommended:** Keep the names in this story; a rename, if wanted, is its own refactor.
- **Answer:** "Лишити (Recommended)"
- **Decision:** `ErrorToast`, `showErrorToast`, `ErrorToastContent`, `dismissErrorToast` and `useErrorToast` keep their names; only the `tone` union gains `success`.

### Q4 [acceptance] — Manual layout check

- **Status:** answered
- **Question:** Are AC-4 and the visual part of AC-1 accepted as manual checks?
- **Why it matters:** jsdom has no layout: tests assert sonner's position attributes and offsets, not that the toast stays in the viewport. The 24rem toast box is wider than sonner's 356 px list, so around 600–640 px and right-anchored on desktop it may overflow.
- **Recommended:** Yes: a real browser at 360 px, about 620 px and 1440 px, on an app-shell page and on Login; no horizontal page scroll and the whole toast visible; screenshots as evidence.
- **Answer:** "Так (Recommended)"
- **Decision:** AC-4 and the visual part of AC-1 are a manual check M1 at HUMAN_ACCEPTANCE (360, ~620, 1440 px; app-shell page and Login; screenshots); tests assert position and offsets.

### Q5 [design] — Icon offset

- **Status:** answered
- **Question:** The mockup icon carries `mt-0.5`; the built `ErrorToast` icon does not. Add it for every tone?
- **Why it matters:** AC-3 says the existing tones "look … as before"; the mockup decides layout where documents are silent.
- **Recommended:** No: keep the built alignment for all tones; the mockup offset is drawing detail.
- **Answer:** "Ні (Recommended)"
- **Decision:** No `mt-0.5`; the icon keeps its built alignment for every tone.

## Decisions

- D-02-14 (Q1, Q2): toasts top right just below the header, never over its controls; `success` stays until Close — recorded in the epic's decisions.md.
- C1 (Q3): the toast API keeps its names; `tone` gains `success`.
- C2 (Q4): layout is checked manually (M1); automated tests cover position, offsets and tones.
- C3 (Q5): no icon offset change.

## Assumptions

## Out of scope

- Renaming the toast API (`ErrorToast` → `Toast` etc.): its own refactor if wanted (Q3).
- Correcting `docs/design/README.md` Foundations and the mockups' `ui.toast` to "just below the header" (D-02-14): a design-doc change outside this story's write paths, done separately.
- The consumers' toasts ("Changes saved", "Project restored"): US-02-04-web, US-02-05-web.

## Needs an ADR

- None.

## Spec checklist

- `Toaster` (`components/ui/toaster.tsx`): `position="top-right"`, `offset`/`mobileOffset` putting the top edge just below the app header with a small gap and 16 px from the right, on every page (D-02-14); region name, polite live region and mount order unchanged.
- `ErrorToast` tones: add `success` (`circle-check` icon `aria-hidden`, `border-success bg-success-soft text-foreground`, icon `text-success`), the other three unchanged; `duration: Infinity`, Close button only (D-02-14, D-01-20).
- Contrast: `foreground` on `success-soft` text and `success` border against the page as `theme.spec.ts` rows if not already asserted; the icon is decorative.
- Tests: position props and offsets; `success` renders title, Close, icon hidden; existing tone tests unchanged; tests asserting top-center updated.
- web-patterns §7: position top right below the header, the `success` tone and when to use it.
- Manual check M1 (C2).

## Story changes

- AC-1 changed to: Given any page (app shell, auth or onboarding), when a toast is shown, then it appears at the top right with its top edge just below the app header and 16 px from the right edge, and it never covers the header controls. _(design README → Foundations "Messages"; D-02-14)_
- AC-2 add at the end: The `success` toast stays until its Close button, like the other tones. _(D-02-14, D-01-20)_
- AC-4 add at the end: Checked manually in a real browser at 360, about 620 and 1440 px on an app-shell page and on Login (M1).
- Notes: replace "Whether the `ErrorToast` / `showErrorToast` names stay … is settled at SPECIFICATION." with "The toast API keeps its names; only `tone` gains `success` (C1)."
- `epic_refs` add `D-02-14`.
