import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { AddContribution } from '@/features/contributions/components/add-contribution';
import { AddContributionTrigger } from '@/features/contributions/components/add-contribution-trigger';
import { useSavedContribution } from '@/features/contributions/hooks/use-saved-contribution';
import type { SavedContribution } from '@/features/contributions/types';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';

export const WEEK = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
export const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
export const OTHER_GOAL = '8d9e6679-7425-40de-944b-e07fc1f90ae7';
export const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
export const PAGE = '/en/contributions';

/** Saved in an earlier week; its week is the api's answer. */
export const OUTSIDE_DATES: SavedContribution = {
  date: '2026-11-30',
  goalId: GOAL,
  projectId: PROJECT,
  week: { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
};
export const OUTSIDE_NO_WEEK: SavedContribution = { ...OUTSIDE_DATES, week: null };
export const IN_CURRENT_WEEK: SavedContribution = {
  ...OUTSIDE_DATES,
  date: '2026-12-09',
  week: { weekStart: '2026-12-07', weekEnd: '2026-12-13' },
};
/** Inside the dates shown, but not the Goal filter `goalId=GOAL`. */
export const OTHER_GOAL_ENTRY: SavedContribution = { ...IN_CURRENT_WEEK, goalId: OTHER_GOAL };

/** The mocked `next/navigation` state of a spec (`vi.hoisted`) and the real `window.location` of it. */
export type Nav = { pathname: string; search: string };
export function setUrl(nav: Nav, pathname: string, search = ''): void {
  nav.pathname = pathname;
  nav.search = search;
  window.history.replaceState({}, '', search ? `${pathname}?${search}` : pathname);
}

/** The real owner and an Add Contribution opener, under a page title; the dialog slot stays empty. */
export function Owner({ locale = 'en', children }: { locale?: Locale; children?: ReactNode }) {
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <AddContribution dialog={null}>
        <main>
          <h1 tabIndex={-1}>Contributions</h1>
          <AddContributionTrigger />
          {children}
        </main>
      </AddContribution>
    </I18nProvider>
  );
}

/** Stands for the form: one button per entry, each reports it as a save would. */
export function Reporter({ entries }: { entries: Record<string, SavedContribution | null> }) {
  const { report } = useSavedContribution();
  return (
    <>
      {Object.entries(entries).map(([name, entry]) => (
        <button key={name} type="button" onClick={() => report(entry)}>
          {`save ${name}`}
        </button>
      ))}
    </>
  );
}

export function renderOwned(ui: ReactNode, locale: Locale = 'en') {
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    ...render(<Owner locale={locale}>{ui}</Owner>),
  };
}
