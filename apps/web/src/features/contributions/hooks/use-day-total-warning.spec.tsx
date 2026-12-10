import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  formatCalendarDate,
  formatDuration,
  getMessages,
  I18nProvider,
  type Locale,
} from '@/features/i18n';
import { useDayTotalWarning } from './use-day-total-warning';

const DAY = '2026-12-10';
const OTHER = '2026-12-09';
const fetchMock = vi.fn<typeof fetch>();
const total = (totalMinutes: number) =>
  new Response(JSON.stringify({ totalMinutes, count: 1 }), { status: 200 });
const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const sentence = (locale: Locale, date: string, minutes: number) =>
  locale === 'en'
    ? `With this entry, ${formatCalendarDate(locale, date)} adds up to ${formatDuration(locale, minutes)} — more than 24 hours. You can still save it.`
    : `Із цим записом за ${formatCalendarDate(locale, date)} набирається ${formatDuration(locale, minutes)} — це більше ніж 24 години. Зберегти його все одно можна.`;

let client: QueryClient;
function setup(
  date: string,
  hours: string,
  minutes: string,
  locale: Locale = 'en',
  excludeId?: string,
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
  return renderHook(
    (props: { date: string; hours: string; minutes: string }) =>
      useDayTotalWarning(props.date, props.hours, props.minutes, excludeId),
    { wrapper, initialProps: { date, hours, minutes } },
  );
}
const settled = async () => {
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await waitFor(() => expect(client.isFetching()).toBe(0));
};
/** The read of one Date: its answer by the `from` parameter. */
const answers = (byDate: Record<string, () => Response | Promise<Response>>) =>
  fetchMock.mockImplementation(async (input) => {
    const date = new URL(String(input), 'http://localhost').searchParams.get('from') ?? '';
    return (byDate[date] ?? (() => total(0)))();
  });

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useDayTotalWarning (US-04-10-web AC-1, AC-2, AC-3, AC-5, AC-6)', () => {
  it('is null while the total is loading (AC-6)', () => {
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));

    const { result } = setup(DAY, '1', '1');

    expect(result.current).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'gives the %s sentence with the Date and the day total plus the Duration when it is over 24 h (AC-1)',
    async (locale) => {
      answers({ [DAY]: () => total(1380) });

      const { result } = setup(DAY, '1', '1', locale);

      await waitFor(() => expect(result.current).not.toBeNull());
      expect(plain(result.current)).toBe(plain(sentence(locale, DAY, 1441)));
    },
  );

  it.each([
    ['1380 + 60 is 24 h exactly', 1380, '1', '0'],
    ['1380 + 1 min is below', 1380, '', '1'],
    ['0 + 24 h is 24 h exactly', 0, '24', ''],
  ])('is null for %s (AC-2)', async (_name, dayTotal, hours, minutes) => {
    answers({ [DAY]: () => total(dayTotal) });

    const { result } = setup(DAY, hours, minutes);

    await settled();
    expect(result.current).toBeNull();
  });

  it('shows at 1441 and goes at 1440 as the Duration changes (AC-2)', async () => {
    answers({ [DAY]: () => total(1380) });
    const { result, rerender } = setup(DAY, '1', '1');
    await waitFor(() => expect(result.current).not.toBeNull());

    rerender({ date: DAY, hours: '1', minutes: '' });

    expect(result.current).toBeNull();
  });

  it.each([
    ['empty Hours and Minutes', '', ''],
    ['a zero Duration', '0', '0'],
    ['Minutes 60', '1', '60'],
    ['24 h 01 min', '24', '01'],
    ['Hours over 24', '25', ''],
    ['a non-digit', '1a', ''],
  ])('is null for %s whatever the total (AC-3)', async (_name, hours, minutes) => {
    answers({ [DAY]: () => total(1440) });

    const { result } = setup(DAY, hours, minutes);

    await settled();
    expect(result.current).toBeNull();
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a 401 session_expired', () => reply(401, { code: 'session_expired' })],
    ['a 401 session_invalid', () => reply(401, { code: 'session_invalid' })],
    ['a 401 session_missing', () => reply(401, { code: 'session_missing' })],
    ['a malformed 200', () => reply(200, { totalMinutes: 'x' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
  ])('is null for %s (AC-5)', async (_name, answer) => {
    answers({ [DAY]: answer });

    const { result } = setup(DAY, '1', '1');

    await settled();
    expect(result.current).toBeNull();
  });

  it('is null for a new Date until its own total arrives, never the previous total (AC-6)', async () => {
    let finish: (response: Response) => void = () => {};
    answers({
      [DAY]: () => total(1400),
      [OTHER]: () => new Promise<Response>((resolve) => (finish = resolve)),
    });
    const { result, rerender } = setup(DAY, '1', '1');
    await waitFor(() => expect(result.current).not.toBeNull());

    rerender({ date: OTHER, hours: '1', minutes: '1' });

    expect(result.current).toBeNull();
    await act(async () => finish(total(1500)));
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(plain(result.current)).toBe(plain(sentence('en', OTHER, 1561)));
  });

  it('shows a cached Date at once when it is chosen again (AC-6)', async () => {
    answers({ [DAY]: () => total(1400), [OTHER]: () => total(0) });
    const { result, rerender } = setup(DAY, '1', '1');
    await waitFor(() => expect(result.current).not.toBeNull());
    rerender({ date: OTHER, hours: '1', minutes: '1' });
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(result.current).toBeNull();

    rerender({ date: DAY, hours: '1', minutes: '1' });

    expect(plain(result.current)).toBe(plain(sentence('en', DAY, 1461)));
  });

  it('reads nothing for an empty Date (AC-1)', async () => {
    const { result } = setup('', '1', '1');

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve));
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });
});

describe('useDayTotalWarning with excludeId (US-04-18-web AC-1, AC-2, AC-3)', () => {
  const ENTRY = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const excluded = (hours: string, minutes: string) => setup(DAY, hours, minutes, 'en', ENTRY);
  const urlOf = (index = 0) =>
    new URL(String(fetchMock.mock.calls[index]?.[0]), 'http://localhost');

  it('reads the day with excludeId and gives the sentence when over 24 h (AC-1)', async () => {
    answers({ [DAY]: () => total(1380) });

    const { result } = excluded('1', '1');

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(urlOf().searchParams.get('excludeId')).toBe(ENTRY);
    expect(plain(result.current)).toBe(plain(sentence('en', DAY, 1441)));
  });

  it('reads without excludeId when none is passed, as the Add dialog does (AC-1)', async () => {
    answers({ [DAY]: () => total(1380) });

    setup(DAY, '1', '1');

    await settled();
    expect(urlOf().searchParams.has('excludeId')).toBe(false);
  });

  it.each([
    ['1380 + 60 is 24 h exactly', 1380, '1', '0'],
    ['0 + 24 h is 24 h exactly', 0, '24', ''],
  ])('is null for %s (AC-2)', async (_name, dayTotal, hours, minutes) => {
    answers({ [DAY]: () => total(dayTotal) });

    const { result } = excluded(hours, minutes);

    await settled();
    expect(result.current).toBeNull();
  });

  it('goes when the Duration drops to 24 h or less (AC-2)', async () => {
    answers({ [DAY]: () => total(1380) });
    const { result, rerender } = excluded('1', '1');
    await waitFor(() => expect(result.current).not.toBeNull());

    rerender({ date: DAY, hours: '1', minutes: '' });

    expect(result.current).toBeNull();
  });

  it.each([
    ['empty Hours and Minutes', '', ''],
    ['Minutes 60', '1', '60'],
    ['Hours over 24', '25', ''],
  ])('is null for %s whatever the total (AC-2)', async (_name, hours, minutes) => {
    answers({ [DAY]: () => total(1440) });

    const { result } = excluded(hours, minutes);

    await settled();
    expect(result.current).toBeNull();
  });

  it('does not reuse the total cached without excludeId for the same Date (AC-2)', async () => {
    answers({ [DAY]: () => total(1380) });
    const add = setup(DAY, '1', '1');
    await waitFor(() => expect(add.result.current).not.toBeNull());
    answers({ [DAY]: () => total(0) });

    const { result } = excluded('1', '1');

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(result.current).toBeNull();
    expect(urlOf(1).searchParams.get('excludeId')).toBe(ENTRY);
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a 401 session_expired', () => reply(401, { code: 'session_expired' })],
    ['a malformed 200', () => reply(200, { totalMinutes: 'x' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
  ])('is null for %s (AC-3)', async (_name, answer) => {
    answers({ [DAY]: answer });

    const { result } = excluded('1', '1');

    await settled();
    expect(result.current).toBeNull();
  });

  it('is null while the total is loading (AC-3)', () => {
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));

    const { result } = excluded('1', '1');

    expect(result.current).toBeNull();
  });

  it('reads another Date also with excludeId (AC-2)', async () => {
    answers({ [DAY]: () => total(0), [OTHER]: () => total(1400) });
    const { result, rerender } = excluded('1', '1');
    await settled();

    rerender({ date: OTHER, hours: '1', minutes: '1' });

    await waitFor(() => expect(result.current).not.toBeNull());
    const reads = fetchMock.mock.calls.map(
      (call) => new URL(String(call[0]), 'http://localhost').searchParams,
    );
    expect(reads.every((query) => query.get('excludeId') === ENTRY)).toBe(true);
  });
});
