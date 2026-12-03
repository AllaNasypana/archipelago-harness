import { PAGE_TITLE_ID } from '@/components/ui/page-header';

/** Moves focus to the page title after an action removed its own trigger. */
export function focusPageTitle(): void {
  document.getElementById(PAGE_TITLE_ID)?.focus();
}
