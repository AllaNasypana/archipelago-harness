import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { TestProviders } from '@/test/render-with-i18n';
import type { Locale } from '@/features/i18n';
import { useFirstGoalStep } from './use-first-goal-step';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

function renderStep(locale: Locale) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders locale={locale}>{children}</TestProviders>
  );
  return renderHook(() => useFirstGoalStep(), { wrapper });
}

beforeEach(() => {
  push.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(['en', 'uk'] as const)(
  'useFirstGoalStep in %s (US-06-14-web AC-2, AC-3)',
  (locale) => {
    it('marks its entry with both ids, then pushes step 3 once (AC-2, AC-3)', () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const { result } = renderStep(locale);

      result.current.handleCreated({ id: 'g-1', projectId: 'p-1', name: 'Run' });

      expect(replaceState).toHaveBeenCalledExactlyOnceWith(
        { _N: true },
        '',
        `/${locale}/onboarding/goal?project=p-1&goal=g-1`,
      );
      expect(push).toHaveBeenCalledExactlyOnceWith(
        `/${locale}/onboarding/weekly-focus?project=p-1&goal=g-1`,
      );
      expect(replaceState.mock.invocationCallOrder[0]).toBeLessThan(
        push.mock.invocationCallOrder[0] as number,
      );
    });

    it('uses the Project of the created Goal, not another one (AC-3)', () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const { result } = renderStep(locale);

      result.current.handleCreated({ id: 'g-1', projectId: 'p-2', name: 'Run' });

      expect(replaceState).toHaveBeenCalledExactlyOnceWith(
        { _N: true },
        '',
        `/${locale}/onboarding/goal?project=p-2&goal=g-1`,
      );
      expect(push).toHaveBeenCalledExactlyOnceWith(
        `/${locale}/onboarding/weekly-focus?project=p-2&goal=g-1`,
      );
    });
  },
);
