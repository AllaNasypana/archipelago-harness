# 9a. Interactive elements

Every interactive element follows the shared design system and reaches WCAG 2.2 AA. Its states
come from one place; a component never invents its own.

| Element                        | Home of its states                                                                                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button, icon button, toggle    | `buttonVariants` (`src/styles/button-variants.ts`): `Button`, `ButtonLink`, or `cn(buttonVariants({ … }), …)` on a raw `<button>` that cannot be `Button`                                                                                         |
| Text link, link-styled button  | the `link` utility                                                                                                                                                                                                                                |
| Text field                     | `Input` / `PasswordInput` / `Textarea` / `Select` (`fieldSurface`, `field-focus`)                                                                                                                                                                 |
| Navigation item                | `components/layout/sidebar-nav/index.tsx`                                                                                                                                                                                                         |
| Header brand (logo + app name) | `BrandLink` (`components/layout/brand-link/index.tsx`): one `Link` to `/<locale>/dashboard` with the `ghost` variant; its name starts with the visible app name (WCAG 2.5.3). Only the signed-in shell uses it; auth pages show the plain `Logo`. |
| Menu button, menu item         | DropdownMenu parts (components/ui/dropdown-menu/, Radix, modal): items take their states from the primitive; a choice is onChoose                                                                                                                 |

`buttonVariants`: `variant` is `default` (primary fill), `outline`, `ghost`, `danger` (destructive text action) or `destructive` (filled, white on `--destructive`, `--destructive-active` on hover and press, with the trash icon: the confirm of an action that removes data; Archive keeps `default`; D-04-05, US-04-08-web) or `grip` (a drag handle: `ghost` at rest with `text-muted-foreground`, `touch-none` and a grab cursor; muted surface and ring while `aria-pressed`; US-06-06-web); `size` is `default` (40px), `sm` (32px), `icon` (36px) or `iconSm`
(24px, only inside a compact surface such as a toast). A new look is a new variant there, never
classes on one button.

States, the same for every element of a kind:

| State    | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hover    | Color only. Fill: `--primary-hover`. Neutral surface: `--muted`. Text link and `danger`: underline.                                                                                                                                                                                                                                                                                                                                    |
| Pressed  | Color only. Fill: `--primary-active`. Neutral surface: `--pressed`. Link: `--primary-active`; `danger`: `--destructive-active`.                                                                                                                                                                                                                                                                                                        |
| Focus    | `focus-ring` on `:focus-visible` (2px `--ring` `#cf6a36`, a muted orange that is not `--primary`; 1px offset; D-03-11, D-03-12); the Priority option card keeps its own `has-focus-visible:` ring, same 2px / 1px; fields use `field-focus`. Never `outline-none` without a replacement; `focus-ring` uses `outline-hidden`, so forced-colors mode still shows focus.                                                                  |
| Disabled | `disabled` and `aria-disabled="true"` look the same: 60% opacity, no pointer events. `aria-disabled` (`Button keepFocus`) is used when the control must keep focus; its handler ignores the click. Exception: a range input (`range-slider`) keeps a solid `--input` thumb over its fill at 60% and takes no pointer events; its row draws the not-allowed cursor and cancels `mousedown`, so the focus stays (D-05-14, US-05-11-web). |
| Loading  | `Button isLoading`: spinner, `aria-busy`, the visually hidden `common.loading`, disabled; the label stays, so the width does not change.                                                                                                                                                                                                                                                                                               |

- No layout shift: hover, pressed and focus never change size, border width, font weight, padding
  or position. Only color, background, underline, ring and shadow may change. (`field-focus`
  thickens the border and gives the pixel back in padding, so text does not move.)
- Colors are semantic tokens (`theme.css`) through Tailwind utilities: no hex, `rgb()`, arbitrary
  color values (`bg-[#…]`) or opacity tricks (`hover:opacity-80`) for states. A new state color is
  a new token with its contrast pair in `src/styles/theme.spec.ts`.
- Contrast (WCAG 1.4.3, 1.4.11): text 4.5:1 and control borders, icons and focus rings 3:1, in
  every state. `muted-foreground` and `destructive` text do not reach 4.5:1 on `--muted` or
  `--pressed`; that is why `ghost` switches its text to `foreground` on hover and `danger` has no
  hover surface. Disabled controls are exempt.
- Target size (WCAG 2.5.8): at least 24×24 CSS px; standard controls are 32–40px. A checkbox or
  radio is always paired with a `<label htmlFor>`.
- Semantics: an action is a `<button type="button">`, navigation is a link (`Link`,
  `ButtonLink`); never a clickable `div` or `span`. An icon-only control has an accessible name
  (`aria-label` or `sr-only` text) and its icon is `aria-hidden`. State is exposed with
  `aria-pressed`, `aria-expanded`, `aria-current`, `aria-busy`, `aria-invalid`, never by color
  alone (WCAG 1.4.1).
- A data table follows design README → Foundations "Tables". It is named with `aria-labelledby`
  pointing at the heading of the page or section that shows it: no `caption`, no new string
  (D-03-08). The item's name cell is `<th scope="row">` with `text-left font-normal`, so it looks
  like a body cell; loading skeleton cells stay `td`. Example:
  `features/projects/components/project-list/project-table.tsx`. (US-00-15-web)
- Keyboard (WCAG 2.1.1, 2.4.3, 2.4.11): everything works with Tab, Enter and Space, in visual
  order; a menu, dialog or tooltip closes on Escape and returns focus to its trigger; when the action removes its trigger (a state change such as Archive
  or Restore), focus moves to the page title (`PAGE_TITLE_ID`, `h1` with `tabIndex={-1}`) instead (US-02-05-web) through `focusPageTitle()` (`src/lib/utils/focus-page-title.ts`); a
  feature never keeps its own copy (US-03-07-web); focus is
  never hidden behind a sticky header or panel. After a locale switch the focus stays on the language control (D-03-10). Default
  Safari skips links and buttons on Tab (Option+Tab reaches them): never add `tabindex` to make
  up for it.
- Load More (D-03-44): `outline` `Button` with `keepFocus`, `isLoading` while the page loads (label kept), `aria-disabled` while loaded pages refetch, `w-full sm:w-auto`, centered under the table; a failure shows one `role="alert"` line above it and the label becomes Try again (`RefreshCw`), repeating the same request; after the last page the focus moves to the first new row's name link or, in a table whose rows have no link, to its row header (`th scope="row"`, `tabIndex={-1}`, `focus-ring`; `focusRowLink` falls back to it) only if it was on the control when activated and did not leave it during the load (the control's own removal is not leaving). (US-03-16-web, US-05-04-web) It is one component, `LoadMore` (`components/ui/load-more/`: `state`, `onActivate`, the list's own `failed` line; label and Try again from `common.loadMore`). The focus after the last page comes from `useLoadMoreFocus` (`src/hooks`) and is never copied per list. (US-03-17-web)
- Try again of a load Error block that keeps the focus: `Button keepFocus isLoading` with
  `useRetryButton({ onRetry, isPending })` (`src/hooks`). It ignores a press while pending and moves
  a focus left on the button to the page title when the block is replaced; never copied per feature.
  A spec that names another target for that focus passes `focusTarget` (a ref), as Retry of a save does
  with its section heading. (US-08-06-web)
  (US-07-01-web, US-08-01-web)
- A header menu is a menu button (D38): opening focuses the first option; arrows stop at the ends; Home/End and typeahead work; Escape or an outside click returns the focus to the button; Tab closes the menu and moves on from the button. A choice runs after the menu closes, with the focus on the button, so the leave guard records the button. A list of links (the sidebar) is navigation, not a menu. (US-00-13-web)
- Motion: state changes use `transition-colors` only; nothing animates size or position.
- Exception: the Show/Hide control inside `PasswordInput` has no hover or ring of its own; the
  field border shows its focus (US-00-05-web AC-2).
