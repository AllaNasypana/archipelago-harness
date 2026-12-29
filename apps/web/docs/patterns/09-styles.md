# 9. Styles

Every reused style has exactly one home. A utility set that appears a **second** time moves to
the home below; it is never copied.

| What repeats                                   | Home                                                                                | Example                               |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------- |
| A value: color, radius, font                   | `src/styles/theme.css` (token + `@theme inline`)                                    | `--primary`, `--radius`               |
| A small utility that combines with variants    | `src/styles/utilities.css` (`@utility`)                                             | `focus-ring`                          |
| A non-interactive markup pattern               | `src/styles/components.css` (`@layer components`)                                   | `.card`, `.page-title`, `.badge-info` |
| An interactive element, possibly with variants | `src/components/ui/<name>/` (variants via `cva` in `src/styles/<name>-variants.ts`) | `Button variant="ghost"`              |
| A style used in one component only             | Tailwind classes in that component's JSX                                            | `flex items-center gap-1`             |

- Text sizes and spacing use the Tailwind scale; no custom typography tokens.
- Three oranges, each with one job (D-01-19, D-01-21, D-01-22, D-03-11). `--primary` `#c2410c` is the AA-safe orange for button fills, links in every state, the required asterisk, the active nav item on `--primary-soft`, accents on the canvas and sidebar on every surface. `--ring` `#cf6a36` (a third, muted orange, D-03-11) is the 2px focus ring of buttons and links with a 1px offset (D-03-12, US-00-19-web). `--accent-bright` `#ff5a00` (3.13:1 on white, non-text only) is used only on white surfaces: the input focus border and the logo mark; it is never text. The resting input border `--input` `#868e96` reaches 3:1 on white (WCAG 1.4.11). `src/styles/theme.spec.ts` asserts the values and every used pair (4.5:1 text, 3:1 non-text). Orange is never an error color: errors use `destructive` plus text (NFR-007). (US-00-05-web) Warning badge text uses `--warning-text` `#b45309` (4.67:1 on `--warning-soft`, asserted in `theme.spec.ts`); `--warning` stays the fill and icon orange of banners, toasts and state icons and is never badge text. (D-03-35, US-03-12-web) A non-decorative warning icon on `--warning-soft` (a row cue) uses `--warning-text` too (4.67:1, WCAG 1.4.11). (US-06-20-web)
- Conditional classes: `cn()` from `src/lib/utils/cn.ts` (`clsx` + `tailwind-merge`).
- Not used: `style={{}}`, CSS Modules, `!important`, raw hex values, `@apply` inside component
  files. Exception: a per-frame drag offset is written to its node by the hook that owns the drag (`node.style.transform`, one axis), never as a `style` prop. (US-06-06-web)
- `globals.css` only imports `tailwindcss`, `theme.css`, `utilities.css`, `components.css` and
  holds `@layer base`.

```css
/* styles/utilities.css */
@utility focus-ring {
  @apply focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1;
}
```

```tsx
<button className={cn('focus-ring rounded-sm px-2 py-1', isActive && 'font-semibold underline')} />
```

- Inputs use `field-focus` (a 2px `accent-bright` border on `:focus-visible`, `destructive` when `aria-invalid`, left padding −1px so text does not move, no ring or shadow); a control inside a field (the Show/Hide button) is a plain `<button>` with no ring, and its wrapper is a `group` so the field shows the border. Buttons and links keep `focus-ring`. Text links use the `link` utility (`text-primary`, underline on hover only, `focus-ring`). Form buttons (`default`, `outline`) carry `shadow-sm`; `ghost` and icon buttons do not. (US-00-05-web)
- A floating panel (menu, select list) uses `popoverSurface`, and its rows use `popoverItem` (`src/styles/popover-surface.ts`); each adds only its own sizing. An icon inside a field uses `field-icon` (`styles/utilities.css`) plus its side (`left-3` / `right-3`). A field with a leading icon pairs `pl-9` with `focus-visible:pl-[calc(2.25rem-1px)]`, because `field-focus` resets the left padding on focus. (US-03-18-web)
- Navigation that looks like a button is a link, not a `<button>`: use `ButtonLink`
  (`src/components/ui/button-link/`, `next/link` + `buttonVariants`, same `variant`/`size`).
  `buttonVariants` lives in the directive-free `src/styles/button-variants.ts`, so both
  `Button` (`'use client'`) and Server Components use it; never copy its classes onto a `Link`. Exception: a control that starts a GET with side effects (the Google start route writes a row and sets a cookie) is a `<button type="button">`, never a `Link` or `ButtonLink` (§13). (US-01-02-web, US-01-11-web)
- A URL filter pill is `PillLink` (`components/ui/pill-link/`: `Link`, `aria-current="page"` when selected, fill and weight not colour alone, optional `onNavigate` on a plain click as `GuardedLink`); its loading row is `PillLinkSkeletonRow` (`components/ui/pill-link-skeleton-row/`). (US-03-05-web) A pill that is page state, not a URL filter, is `PillButton` (`components/ui/pill-button/`: `<button type="button" aria-pressed>`) in a `role="group"` with a name; both take their look from `pillVariants` (`src/styles/pill-variants.ts`), never a copy. (US-06-11-web)
- A week chooser is the shared DatePicker with week={{ start, end }} (range shown, whole week drawn chosen, icon before the text, hidden below xs) and an optional footer(choose) under the grid; dates come from the api (ADR-014). (US-06-19-web)
- A round state icon above a page heading uses `.status-icon` (`components.css`: size, centring, `rounded-full`, no color); the caller adds the token pair with `cn()`, e.g. `cn('status-icon', 'bg-success-soft text-success')`. A decorative state icon is `aria-hidden` and the heading text names the state, so its pair is not asserted in `theme.spec.ts` (WCAG 1.4.11). (US-01-06-web) A smaller round icon holder beside a text or a figure uses `.icon-circle` (`components.css`: `flex shrink-0 items-center justify-center rounded-full`); the caller adds its size and the token pair. (US-07-05-web)
- A value shown with its badges on one row (a Details value plus status or Overdue badges) uses `.inline-row` (`components.css`: `flex flex-wrap items-center gap-2`), so it wraps at 320 px instead of overflowing. (US-03-12-web)
- A text link with an icon beside its label uses .icon-link (components.css: link inline-flex items-center gap-1 text-sm). Page section tabs are links in .tab-bar, each .tab-link, the selected one aria-current="page". (US-06-19-web)
- A section heading row with a figure on its baseline (a count, a range total) uses `.split-row` (`components.css`: `flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1`); callers add text size. A lock badge is `LockBadge` (`components/ui/lock-badge/`; `canWrap` lets its label wrap inside a narrow table cell, US-05-18-web), the Finalized one `FinalizedBadge` (`common.finalized`). (US-05-04-web) A Goal status badge is `GoalStatusBadge` (`components/ui/goal-status-badge/`, `status: 'active' | 'completed'`; Completed `badge-info` with the check icon), also as the reason of a Completed Goal's read-only Contribution row (D-05-25). (US-05-17-web)
- A section heading row with an action beside it (Update Progress, Add Contribution) uses
  `.section-heading-row` (`components.css`: `flex flex-wrap items-center justify-between gap-3`);
  the action takes `w-full xs:w-auto` when it must fill the row below 360 px. (US-05-02-web)
- A muted hint line with a leading icon (the Completed locks of Goal Details) uses `.hint-line` (`components.css`: `flex items-start gap-2 text-sm text-muted-foreground`); its icon uses `.line-icon` (next bullet). (US-06-15-web) (US-04-12-web)
- A notice line above a form's actions (the day-total warning, the cross-week line) uses `.notice-line` (`components.css`: `flex items-start gap-3 rounded-lg border p-3 text-sm`). The caller adds the tone pair (`border-warning bg-warning-soft`, `border-info bg-info-soft`) and an icon, inside an always-mounted polite `role="status"` with `empty:-mt-5`. (US-04-13-web) The leading icon of a notice line or a hint line uses `.line-icon` (`components.css`: `mt-0.5 size-4 shrink-0`); the caller adds the tone color (`text-warning`, `text-success`, `text-info`) or none, and the icon takes the color of its line. (US-06-28-web)
- A value shown as text where a field would be (a Goal's Project on Edit Goal, the fixed Goal of Add Contribution) sits in `.readonly-field` (`components.css`: `flex gap-2 rounded-md bg-muted px-3 py-2 text-sm`); the caller adds `min-h-10`, its alignment, and `focus-ring` when it takes focus. (US-04-12-web)
- A state that replaces the whole page (404, 403, Error) uses `PageStateBlock` (`components/ui`: icon,
  optional code, `h1`, sentence, at most two actions it sizes full width below `sm`): a `.card`
  in the shell, `bare` inside `AuthFrame` (`components/layout`) without the shell. A state of
  one section (Empty, load Error) uses `StateBlock`. Both share `.state-block` (layout, `size-7`
  icon); callers add padding. A signed-in segment's page column is `.page-column`.
  (US-00-09-web)
- A page header is `PageHeader` (`components/ui/page-header/`: back link, `h1` `id={PAGE_TITLE_ID}` with `tabIndex={-1}`, badges, actions). A Details row is `DetailRow`, a stored description `DescriptionText`, a Priority badge `PriorityBadge`; Priority labels and hints are the top-level `priorityOptions` messages. (US-03-02-web)
- A lasting notice uses `Banner` (`components/ui/banner/`): `tone="info"` (default, `role="status"`) or `tone="warning"` (`role="alert"`, `TriangleAlert`, e.g. a conflict); `tone="destructive"` (`role="alert"`, `CircleAlert`, `border-destructive bg-card`) for a failure shown inside a dialog, or on the page where design README says so (US-08-10-web); `description` is optional (title only). (US-02-03-web, US-02-04-web, US-02-05-web) An optional `action` (one link, e.g. "Go to the project") sits under the description; title and description wrap with `wrap-anywhere`. (US-03-02-web)
- The list of consequences in a confirmation dialog uses `.consequence-list` (`components.css`: disc list, `space-y-1`, `pl-5`, `text-sm text-foreground`). (US-03-07-web)
- A loading placeholder uses `.skeleton` (`components.css`) and the caller sets its size. (US-02-03-web)
- A data table uses the shared classes in `components.css`:
  - `card data-table-card` around `table.data-table`, with header row `.data-table-head`.
  - Body rows `group data-table-row`, skeleton rows `.data-table-skeleton-row`.
  - Under the name, the muted line `.data-table-meta` (the caller adds its breakpoint). Figures shown under the name below a breakpoint (a hidden Date or Duration) use `.data-table-figures` (`text-xs text-muted-foreground tabular-nums`; the caller adds the breakpoint). (US-05-18-web) The name and its badges sit in `.data-table-tags`, the row actions in `.data-table-actions`.
  - Column widths, paddings and hide classes stay in the table's JSX. (US-03-04-web)
  - A table inside a section card (Weekly Attention By goal and Goal progress) takes `.data-table` only, without `.data-table-card`, `.data-table-head` and `.data-table-row`: a frame, row rules or a row hover would compete with the colours of its cells. (US-08-05-web, US-08-14-web)
  - A row the api marks for attention takes `cn('group data-table-row', 'bg-warning-soft hover:bg-warning-soft')` and, in its row header after the state badge, an `aria-hidden` `TriangleAlert` (`size-4 shrink-0 text-warning-text`) with an `sr-only` label; colour is never the only cue (NFR-005). (US-06-20-web)
- A page form sits in `card form-card` (`components.css`; two classes, since `@apply` takes utilities only); a form reused elsewhere renders no surface (§8). (US-03-01-web) A stacked card section of a details page (heading, then content, `gap-4`) is `card section-card` (`components.css`: `flex flex-col gap-4 p-6`, declared after `.card`); `DetailsSkeleton` cards use it too. (US-04-11-web) A page form with a banner above its card sits in `.form-column` (`components.css`: the `max-w-3xl` column, `gap-6`); the banner is a sibling of the card, never inside the form. (US-03-03-web)
- A fieldset of related controls (Priority, Duration) uses `.field-group` and its legend `.field-group-legend` (`components.css`). (US-04-04-web)
- A progress value is the text plus a decorative `ProgressBar` (`components/ui/progress-bar/`: native `<progress max=100>`, `aria-hidden`, class `.progress-bar` in `components.css`; `size="sm"` adds `.progress-bar-sm` for a table row, `className` sets placement only); no inline width. A details page's Loading state is `DetailsSkeleton` (`components/ui/details-skeleton/`) with its own bar sizes. (US-03-02-web, D-03-18)
- A user-authored name in an auto-layout table cell, or in a flex or `inline-flex` item such as a back link or a dialog title or description, uses `wrap-anywhere`. Do not use `break-words`: it leaves the min-content width at the longest word. With `wrap-anywhere` an unbroken name wraps instead of widening the page at 320 px (NFR-006). (US-02-09-web, US-00-16-web) Skeleton bars in a shrinking cell use percentage widths below `sm` (`w-3/4 sm:w-40`). A fixed width sets the column's min-content. (US-02-09-web)
- Below 360 px use `xs:` (`--breakpoint-xs: 22.5rem`, `theme.css`). The app header switches the language control at `xs` and uses its narrow paddings below `sm` (header `px-2`, profile `px-0`; the logo link is `px-0` below `sm`, US-00-16-web). The Menu button is `shrink-0`. Below `xs` the logo link shows only the mark: `LogoMark isCompactBelowXs` keeps the name as `sr-only xs:not-sr-only`, so the link name stays; auth and error pages keep the full logo. (US-03-03-web) (US-00-13-web)
