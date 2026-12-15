import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { useEditContributionState } from './use-edit-contribution-state';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));
vi.mock('@/lib/utils/focus-page-title', () => ({ focusPageTitle: vi.fn() }));

const messagesOf = (locale: Locale) => getMessages(locale).contributions.edit.stale.title;
const setup = (locale: Locale = 'en') =>
  renderHook(() => useEditContributionState('2026-12-10'), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    ),
  });
const ROW = {
  id: 'c-1',
  version: 4,
  date: '2026-12-03',
  durationMinutes: 150,
  note: null,
  goal: { id: 'g-1', name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const opener = () => ({ currentTarget: document.createElement('button') }) as never;

beforeEach(() => vi.clearAllMocks());

describe('useEditContributionState handleLeft (US-05-19-web AC-6, C1)', () => {
  it.each(['en', 'uk'] as const)(
    'closes the dialog, forgets the opener, focuses the page title and toasts the stale title once in %s (AC-6)',
    (locale) => {
      const { result } = setup(locale);
      act(() => result.current.value.open?.(ROW, opener()));
      expect(result.current.dialog.isOpen).toBe(true);
      expect(result.current.dialog.openerRef.current).not.toBeNull();

      act(() => result.current.handleLeft());

      expect(result.current.dialog.isOpen).toBe(false);
      expect(result.current.dialog.openerRef.current).toBeNull();
      expect(focusPageTitle).toHaveBeenCalledTimes(1);
      expect(showErrorToast).toHaveBeenCalledTimes(1);
      expect(showErrorToast).toHaveBeenCalledWith({
        tone: 'destructive',
        title: messagesOf(locale),
      });
    },
  );

  it('is not the deleted-elsewhere exit: another title than errors.contribution_not_found (AC-6)', () => {
    const { result } = setup();
    act(() => result.current.value.open?.(ROW, opener()));

    act(() => result.current.handleLeft());

    expect(showErrorToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ title: getMessages('en').errors.contribution_not_found }),
    );
  });
});
