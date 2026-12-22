import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { setLocaleCookie } from '../actions/set-locale-cookie';
import { getMessages } from '../utils/messages';
import { I18nProvider } from '../components/i18n-provider';
import type { LocaleControl } from '../types';
import { clearLocaleFocus, markLocaleFocus } from '../utils/pending-locale-focus';
import { useLocaleToggle } from './use-locale-toggle';

const push = vi.hoisted(() => vi.fn());
const path = vi.hoisted(() => ({ value: '/en/projects/create' }));
vi.mock('next/navigation', () => ({
  usePathname: () => path.value,
  useRouter: () => ({ push }),
}));
vi.mock('../actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));
vi.mock('../utils/pending-locale-focus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../utils/pending-locale-focus')>();
  return { ...actual, markLocaleFocus: vi.fn(actual.markLocaleFocus) };
});

function renderToggle(locale: 'en' | 'uk' = 'en', kind: LocaleControl = 'toggle') {
  const guard = fakeLeaveGuard({ request: vi.fn() });
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Guard>{children}</Guard>
    </I18nProvider>
  );
  return { guard, ...renderHook(() => useLocaleToggle(kind), { wrapper }) };
}

beforeEach(() => {
  path.value = '/en/projects/create';
  window.history.replaceState({}, '', '/en/projects/create');
  push.mockReset();
  clearLocaleFocus();
  vi.mocked(markLocaleFocus).mockClear();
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

describe('useLocaleToggle keeps the query of a wizard step (US-06-14-web AC-6)', () => {
  it('pushes the other locale with the same ids in the query', async () => {
    path.value = '/en/onboarding/goal';
    window.history.replaceState({}, '', '/en/onboarding/goal?project=p-1&goal=g-1');
    const { guard, result } = renderToggle();

    await act(async () => result.current.handleSelect('uk'));
    vi.mocked(guard.request).mock.calls[0]?.[0]();

    await waitFor(() =>
      expect(push).toHaveBeenCalledExactlyOnceWith('/uk/onboarding/goal?project=p-1&goal=g-1'),
    );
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

describe('useLocaleToggle remembers the control for the new page (AC-1..AC-4)', () => {
  it.each(['toggle', 'menu'] as const)(
    'marks { kind: %s, locale: next } after the cookie and just before push',
    async (kind) => {
      const { guard, result } = renderToggle('en', kind);
      await act(async () => result.current.handleSelect('uk'));
      expect(markLocaleFocus).not.toHaveBeenCalled();

      vi.mocked(guard.request).mock.calls[0]?.[0]();

      await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
      expect(markLocaleFocus).toHaveBeenCalledExactlyOnceWith({ kind, locale: 'uk' });
      const mark = vi.mocked(markLocaleFocus).mock.invocationCallOrder[0] as number;
      expect(vi.mocked(setLocaleCookie).mock.invocationCallOrder[0]).toBeLessThan(mark);
      expect(mark).toBeLessThan(push.mock.invocationCallOrder[0] as number);
    },
  );

  it('marks the target even when saving the cookie fails', async () => {
    vi.mocked(setLocaleCookie).mockRejectedValue(new Error('network'));
    const { guard, result } = renderToggle('uk', 'menu');
    await act(async () => result.current.handleSelect('en'));

    vi.mocked(guard.request).mock.calls[0]?.[0]();

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(markLocaleFocus).toHaveBeenCalledExactlyOnceWith({ kind: 'menu', locale: 'en' });
  });

  it('marks nothing and does not navigate for the active locale', async () => {
    const { result } = renderToggle();

    await act(async () => result.current.handleSelect('en'));

    expect(markLocaleFocus).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
