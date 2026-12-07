---
artifact_type: clarification
story: US-00-13-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-29T20:35:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
---

# US-00-13-web — Clarification

## Questions

### Q1 [scope] — Which options the profile menu gets

- **Status:** answered
- **Question:** AC-2 lists Account Settings, Security, Email and Preferences "with their
  delivered targets". Which options does the profile menu get in this story?
- **Why it matters:** FR-045 and A9 name the four shortcuts; D-01-07 and EPIC-09 §2 defer them to
  EPIC-09. `/settings` does not exist and `/account` has only the email section. Changes AC-2,
  the items, tests and `en`/`uk` keys.
- **Recommended:** (a) the label (name + "Personal Workspace") and Log out only; the four
  shortcuts arrive with EPIC-09 on this primitive. No item leads to a missing page.
- **Answer:** "Ім'я + Log out (Рекомендовано)"
- **Decision:** The profile menu shows the label (name + "Personal Workspace") and one option,
  Log out. Account Settings, Security, Email and Preferences stay with EPIC-09 (D-01-07,
  EPIC-09 §2) and are added there on this primitive.

### Q2 [design] — Closing the 360–374 px gap

- **Status:** answered
- **Question:** How is the 360–374 px gap closed (AC-5)?
- **Why it matters:** the row is 14 px too wide at 360 px; the exact classes and AC-5 tests
  depend on it. The mockup's `shrink-0 xs:shrink` keeps the gap.
- **Recommended:** Menu button `shrink-0` at every width; the narrow paddings (header `px-2`,
  logo `px-1`, profile `px-0`) hold up to `sm`; the language control still switches at `xs`.
  IMPLEMENTATION measures 360, 374 and 375 px; the human checks at acceptance.
- **Answer:** "Вузькі відступи до sm (Рекомендовано)"
- **Decision:** The Menu button is `shrink-0` at every width; the narrow paddings (header `px-2`, logo link
  `px-1`, profile button `px-0`) apply below `sm` (640 px); the language control still switches
  at `xs` (360 px). IMPLEMENTATION measures the row at 320, 360, 374 and 375 px; the human
  checks it at acceptance. No new breakpoint.

### Q3 [a11y] — Focus after Stay on Page from a menu

- **Status:** answered
- **Question:** A language or Log out chosen from a menu on a changed form opens Unsaved Changes.
  Where does the focus go after Stay on Page?
- **Why it matters:** the guard records the menu item as the origin; the item is gone when the
  menu closes, so `restoreFocus` falls back to `main h1`. NFR-005 / README Dialogs: back to the
  control that opened the dialog.
- **Recommended:** the menu's button: close the menu and focus its button before `request(...)`,
  so the guard records the button.
- **Answer:** "На кнопку меню (Рекомендовано)"
- **Decision:** Choosing a language or Log out closes the menu and moves the focus to the menu's button before
  `request(...)`, so the leave guard records the button and Stay on Page returns the focus to it.

### Q4 [design] — Look of the Log out item

- **Status:** answered
- **Question:** Does Log out keep its destructive look (`danger` text, LogOut icon) as a menu
  item, below a divider?
- **Recommended:** yes, as built and as the PNG shows; focus and highlight states come from the
  primitive (§9a).
- **Answer:** "Так, як зараз (Рекомендовано)"
- **Decision:** Log out is the last item, below a divider, with `danger` text and the LogOut icon; its focus and
  highlight states come from the menu primitive (§9a).

### Q5 [states] — Log out pending or failed

- **Status:** answered
- **Question:** Log out is chosen, the menu closes, and the request is pending or fails. What
  does the user see?
- **Why it matters:** the pending state is shown today on the button inside the open panel; a
  menu closes on choice.
- **Recommended:** the menu closes; pending shows nothing new (the page is replaced on success, a
  second choice is ignored by the existing lock); a failure shows the existing error toast
  (FR-049).
- **Answer:** "Нічого нового; помилка — toast (Рекомендовано)"
- **Decision:** The menu closes on choice; while the request is pending nothing new is shown and a second choice
  is ignored by the existing lock; success replaces the page; a failure shows the existing error
  toast (FR-049).

## Decisions

- C1 (Q1): the profile menu has the label (name + "Personal Workspace") and Log out only.
- C2 (Q2): Menu button `shrink-0` everywhere; narrow header paddings below `sm`; the language
  control switches at `xs`.
- C3 (Q3): a menu choice that goes through the leave guard first closes the menu and focuses its
  button; Stay on Page returns the focus there.
- C4 (Q4): Log out keeps the `danger` look and icon below a divider.
- C5 (Q5): no pending indicator after Log out; a failure shows the error toast.

## Assumptions

- A1: the packet's R1–R14 stand; the human did not veto any of them.

## Out of scope

- Account Settings, Security, Email and Preferences in the profile menu (EPIC-09, D-01-07).
- The sidebar and the navigation drawer (navigation, not menus).
- Browser checks in Chrome, Safari and Firefox (US-00-18-ops).

## Needs an ADR

- None.

## Spec checklist

- The menu primitive in `components/ui/`: its parts, props, roles (`menu`, `menuitem`,
  `menuitemradio`, label), keyboard behaviour of AC-1, focus on open (keyboard and click), Tab
  behaviour, `modal` choice, focus return on close; the Radix checks listed in `context.md` →
  Existing code.
- Profile menu: trigger as built (name, avatar, `appShell.profile` when the name is loading),
  label, divider, Log out item and its handler (C3–C5); both call sites.
- Languages menu: button text and name (new `en`/`uk` key), `menuitemradio` items, current one
  checked, choosing the current one (R6), leave guard (AC-4, C3).
- Header: both language controls rendered, CSS shows one (`xs`), `--breakpoint-xs` in
  `theme.css`, paddings below `sm`, Menu button `shrink-0` (C2); widths 320, 360, 374, 375.
- UI states: closed, open, Unsaved Changes from a menu, Log out pending and failed.
- Tests: Vitest + Testing Library for AC-1…AC-5 (class assertions for AC-5); the manual width
  check at acceptance.
- Promote: the menu rule to `09a-interactive-elements.md`.

## Story changes

- AC-2 changed to: Given the profile menu, then it shows the user's name and "Personal
  Workspace" as a label of the menu, not an option, and one option, **Log out**, below a divider
  with the destructive look; Log out stays the only logout entry point. Account Settings,
  Security, Email and Preferences are added by EPIC-09. _(FR-045, FR-004, D-01-07)_
- AC-4 changed to: Given a changed create or edit form, when a language is chosen from the menu
  or Log out is chosen from the profile menu, then the menu closes, the focus moves to its button
  and the Unsaved Changes dialog opens, exactly as with the toggle today; Stay on Page returns the
  focus to that button; an unchanged form switches or logs out at once. A failed Log out shows
  the error toast. _(FR-050, FR-049, D-02-23)_
- AC-5 changed to: Given the header at 320, 360, 374 and 375 px, then the logo, the language
  control and the profile button fit one row with no horizontal page scroll, and the Menu button
  never shrinks below its 36 px size; the narrow paddings apply below `sm`. _(NFR-006 D33; design
  README → "Known gap of the built header, 360–374 px")_
