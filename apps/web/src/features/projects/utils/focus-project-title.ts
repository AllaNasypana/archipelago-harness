import { PROJECT_TITLE_ID } from '../constants';

/** Moves focus to the Project page title after an action removed its own trigger. */
export function focusProjectTitle(): void {
  document.getElementById(PROJECT_TITLE_ID)?.focus();
}
