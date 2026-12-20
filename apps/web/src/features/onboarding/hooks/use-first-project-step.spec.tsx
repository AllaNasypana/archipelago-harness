import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { TestProviders } from '@/test/render-with-i18n';
import type { Locale } from '@/features/i18n';
import { useFirstProjectStep } from './use-first-project-step';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

function renderStep(locale: Locale) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders locale={locale}>{children}</TestProviders>
  );
  return renderHook(() => useFirstProjectStep(), { wrapper });
}

beforeEach(() => {
  push.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(['en', 'uk'] as const)('useFirstProjectStep in %s (US-06-14-web AC-3)', (locale) => {
  it('marks its entry with the new id, then pushes step 2 once (AC-3)', () => {
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const { result } = renderStep(locale);

    result.current.handleCreated({ id: 'p-1', name: 'Health' });

    expect(replaceState).toHaveBeenCalledExactlyOnceWith(
      { _N: true },
      '',
      `/${locale}/onboarding/project?project=p-1`,
    );
    expect(push).toHaveBeenCalledExactlyOnceWith(`/${locale}/onboarding/goal?project=p-1`);
    expect(replaceState.mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0] as number,
    );
  });
});
