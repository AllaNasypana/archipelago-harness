import { act, render, screen, within } from '@testing-library/react';
import { Activity } from 'react';
import type { Locale } from '@/features/i18n';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { TestProviders } from '@/test/render-with-i18n';
import type { DashboardRead } from '../../types';
import { DashboardReadReporter } from '../dashboard-gate/dashboard-read-reporter';
import { UpdatedNotice } from './index';

const router = vi.hoisted(() => ({ bfcacheId: '', period: null as string | null }));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ bfcacheId: router.bfcacheId, refresh, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(router.period ? { period: router.period } : {}),
}));

const TEXT = {
  en: 'Updated. The values include your latest changes.',
  uk: 'Оновлено. Значення враховують ваші останні зміни.',
} as const;

let ids = 0;
/** Each case has its own week, so no case meets the values of another. */
let weekStart = '';
const answer = (snapshot: string): DashboardRead => ({
  id: `notice-${(ids += 1)}`,
  week: { weekStart, snapshot },
});
const entry = () => (router.bfcacheId = `notice-entry-${(ids += 1)}`);

type PageState = { read?: DashboardRead; mode?: 'visible' | 'hidden'; locale?: Locale };

function page({ read, mode = 'visible', locale = 'en' }: PageState) {
  return (
    <TestProviders locale={locale}>
      <Activity mode={mode}>
        <UpdatedNotice />
        {read ? <DashboardReadReporter key={router.period ?? 'current'} read={read} /> : null}
      </Activity>
    </TestProviders>
  );
}
function open(state: PageState, reactStrictMode = false) {
  const view = render(page(state), { reactStrictMode });
  let shown = state;
  return {
    unmount: () => act(async () => view.unmount()),
    set: async (next: PageState) => {
      shown = { ...shown, ...next };
      await act(async () => view.rerender(page(shown)));
    },
  };
}
const save = () => act(async () => reportDashboardSave());
const region = () => screen.getByRole('status');
const advance = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));

/** The week shown as `a`, the page left, a save, and a new entry: the return by a link. */
async function leaveAndSave(locale: Locale = 'en') {
  const before = open({ read: answer('a'), locale });
  await before.unmount();
  await save();
  entry();
}
async function returnWithLine() {
  await leaveAndSave();
  const view = open({ read: answer('b') });
  expect(region().textContent).toBe(TEXT.en);
  return view;
}

beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockReset();
  router.period = null;
  weekStart = `week-${(ids += 1)}`;
  entry();
});
afterEach(() => vi.useRealTimers());

describe('UpdatedNotice: the line (US-07-08-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'in %s puts the line into the status region that was there, for 5 seconds',
    async (locale) => {
      await leaveAndSave(locale);
      const view = open({ locale });
      const status = region();
      expect(status).toBeEmptyDOMElement();

      await view.set({ read: answer('b') });

      expect(region()).toBe(status);
      expect(status.textContent).toBe(TEXT[locale]);
      expect(within(status).queryByRole('button')).toBeNull();
      expect(within(status).queryByRole('link')).toBeNull();
      await advance(4999);
      expect(status.textContent).toBe(TEXT[locale]);
      await advance(1);
      expect(status).toBeEmptyDOMElement();
    },
  );

  it('keeps the line and its 5 seconds over a re-read with no unused save', async () => {
    const view = await returnWithLine();
    await advance(2000);

    await view.set({ read: answer('c') });

    await advance(2999);
    expect(region().textContent).toBe(TEXT.en);
    await advance(1);
    expect(region()).toBeEmptyDOMElement();
  });
});

describe('UpdatedNotice: the end of the line (US-07-08-web AC-4)', () => {
  it('removes it on a change of period, and it does not come back', async () => {
    const view = await returnWithLine();

    router.period = 'previous';
    await view.set({ read: answer('p') });
    expect(region()).toBeEmptyDOMElement();
    router.period = null;
    await view.set({ read: answer('c') });

    expect(region()).toBeEmptyDOMElement();
  });

  it('gives no line for the next read after a change of period before any answer', async () => {
    const view = open({ read: answer('a') });
    await save();

    router.period = 'previous';
    await view.set({ read: undefined });
    router.period = null;
    await view.set({});
    await view.set({ read: answer('b') });
    await view.set({ read: answer('c') });

    expect(region()).toBeEmptyDOMElement();
  });

  it.each([false, true])(
    'is gone after a hide and a show by Activity, with Strict Mode %s',
    async (strict) => {
      await leaveAndSave();
      const view = open({ read: answer('b') }, strict);
      expect(region().textContent).toBe(TEXT.en);

      await view.set({ mode: 'hidden' });
      await view.set({ mode: 'visible' });

      expect(region()).toBeEmptyDOMElement();
    },
  );
});

describe('UpdatedNotice in Strict Mode (US-07-08-web AC-2, AC-4)', () => {
  it.each([
    ['together with the notice', false],
    ['after the notice', true],
  ])('keeps the line for 5 seconds for a body mounted %s', async (_name, isLater) => {
    await leaveAndSave();
    const read = answer('b');
    const view = open({ read: isLater ? undefined : read }, true);
    if (isLater) await view.set({ read });

    await advance(4999);
    expect(region().textContent).toBe(TEXT.en);
    await advance(1);
    expect(region()).toBeEmptyDOMElement();
    await view.set({ read: answer('c') });
    expect(region()).toBeEmptyDOMElement();
  });

  it('asks once for a new read when the read it mounts with is outdated (AC-1)', async () => {
    const before = open({ read: answer('a') });
    await before.unmount();
    await save();

    open({ read: answer('a') }, true);
    await advance(0);

    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
