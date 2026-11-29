import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { setLocaleCookie } from '../actions/set-locale-cookie';
import { getMessages } from '../utils/messages';
import { I18nProvider } from '../components/i18n-provider';
import { useLocaleToggle } from './use-locale-toggle';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  usePathname: () => '/en/projects/create',
  useRouter: () => ({ push }),
}));
vi.mock('../actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

function renderToggle(locale: 'en' | 'uk' = 'en') {
  const guard = fakeLeaveGuard({ request: vi.fn() });
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Guard>{children}</Guard>
    </I18nProvider>
  );
  return { guard, ...renderHook(() => useLocaleToggle(), { wrapper }) };
}

beforeEach(() => {
  window.history.replaceState({}, '', '/en/projects/create');
  push.mockReset();
  vi.mocked(setLocaleCookie).mockReset().mockResolvedValue(undefined);
});

describe('useLocaleToggle with the leave guard (AC-3)', () => {
  it('writes no cookie and does not navigate until the guard lets the switch through', async () => {
    const { guard, result } = renderToggle();

    await act(async () => result.current.handleSelect('uk'));

    expect(guard.request).toHaveBeenCalledTimes(1);
    expect(setLocaleCookie).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();

    vi.mocked(guard.request).mock.calls[0]?.[0]();

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/uk/projects/create'));
    expect(setLocaleCookie).toHaveBeenCalledExactlyOnceWith('uk');
    expect(vi.mocked(setLocaleCookie).mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0] as number,
    );
  });

  it('does not ask for the active locale, only for a real switch', async () => {
    const { guard, result } = renderToggle();

    await act(async () => result.current.handleSelect('en'));
    expect(guard.request).not.toHaveBeenCalled();

    await act(async () => result.current.handleSelect('uk'));
    expect(guard.request).toHaveBeenCalledTimes(1);
  });
});

describe('useLocaleToggle menu labels (AC-3)', () => {
  it.each([
    ['en', 'EN', 'Language: EN'],
    ['uk', 'УКР', 'Мова: УКР'],
  ] as const)('in %s returns activeLabel %s and menuName %s', (locale, activeLabel, menuName) => {
    const { result } = renderToggle(locale);

    expect(result.current.activeLabel).toBe(activeLabel);
    expect(result.current.menuName).toBe(menuName);
  });

  it('keeps label and options as before', () => {
    const { result } = renderToggle();

    expect(result.current.label).toBe('Language');
    expect(result.current.options).toEqual([
      { locale: 'en', label: 'EN', isActive: true },
      { locale: 'uk', label: 'УКР', isActive: false },
    ]);
  });
});
