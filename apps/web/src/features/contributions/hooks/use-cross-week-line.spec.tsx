import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { formatCalendarRange, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useCrossWeekLine } from './use-cross-week-line';

const STORED = '2026-12-03';
const OTHER = '2026-12-09';
const SAME_WEEK = '2026-12-05';
const WEEKS: Record<string, { weekStart: string; weekEnd: string }> = {
  [STORED]: { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
  [SAME_WEEK]: { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
  [OTHER]: { weekStart: '2026-12-07', weekEnd: '2026-12-13' },
};
const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const dateOf = (input: unknown) =>
  new URL(String(input), 'http://localhost').searchParams.get('date') ?? '';
const answers = (byDate: Record<string, () => Response | Promise<Response>> = {}) =>
  fetchMock.mockImplementation(async (input) => {
    const date = dateOf(input);
    return (byDate[date] ?? (() => json(200, WEEKS[date])))();
  });
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const sentence = (locale: Locale) => {
  const from = formatCalendarRange(locale, '2026-11-30', '2026-12-06');
  const to = formatCalendarRange(locale, '2026-12-07', '2026-12-13');
  return locale === 'en'
    ? `This moves the contribution from the week of ${from} to the week of ${to}. It can be saved while both weeks are open.`
    : `Внесок перейде з тижня ${from} до тижня ${to}. Зберегти його можна, доки обидва тижні відкриті.`;
};

let client: QueryClient;
function setup(storedDate: string, date: string, locale: Locale = 'en') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
  return renderHook(
    (props: { storedDate: string; date: string }) => useCrossWeekLine(props.storedDate, props.date),
    { wrapper, initialProps: { storedDate, date } },
  );
}
const settled = async () => {
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await waitFor(() => expect(client.isFetching()).toBe(0));
};

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  fetchMock.mockReset();
  answers();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useCrossWeekLine (US-04-13-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'names both week ranges, the stored week first, when the chosen Date is in another week (%s) (AC-1)',
    async (locale) => {
      const { result } = setup(STORED, OTHER, locale);

      await waitFor(() => expect(plain(result.current)).toBe(sentence(locale)));
    },
  );

  it('is null for a Date in the stored week (AC-1)', async () => {
    const { result } = setup(STORED, SAME_WEEK);

    await settled();
    expect(result.current).toBeNull();
  });

  it('is null for the stored Date itself and reads the weeks of both dates (AC-1)', async () => {
    const { result } = setup(STORED, STORED);

    await settled();
    expect(result.current).toBeNull();
  });

  it('goes away when the Date returns to the original week (AC-1)', async () => {
    const { result, rerender } = setup(STORED, OTHER);
    await waitFor(() => expect(result.current).not.toBeNull());

    rerender({ storedDate: STORED, date: SAME_WEEK });

    await waitFor(() => expect(result.current).toBeNull());
  });

  it('is null while either read is pending (AC-1)', async () => {
    answers({ [OTHER]: () => new Promise<Response>(() => {}) });
    const { result } = setup(STORED, OTHER);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(result.current).toBeNull();
  });

  it.each([
    ['the chosen Date read fails', { [OTHER]: () => json(500, { code: 'unexpected' }) }],
    ['the stored Date read fails', { [STORED]: () => json(500, { code: 'unexpected' }) }],
    ['a read answers session_expired', { [OTHER]: () => json(401, { code: 'session_expired' }) }],
    ['a read has a bad shape', { [OTHER]: () => json(200, { weekStart: 1 }) }],
    [
      'both reads fail',
      {
        [OTHER]: () => json(500, { code: 'unexpected' }),
        [STORED]: () => json(500, { code: 'unexpected' }),
      },
    ],
  ])('is null, with no retry, when %s (AC-1)', async (_name, byDate) => {
    answers(byDate);
    const { result } = setup(STORED, OTHER);

    await settled();
    expect(result.current).toBeNull();
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it('reads nothing for an empty Date and is null (AC-1)', async () => {
    const { result } = setup(STORED, '');

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(result.current).toBeNull();
    expect(fetchMock.mock.calls.map(([input]) => dateOf(input))).not.toContain('');
  });
});
