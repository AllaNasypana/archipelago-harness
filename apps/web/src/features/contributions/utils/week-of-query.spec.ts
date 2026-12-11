import { weekOfQueryOptions } from './week-of-query';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('weekOfQueryOptions (US-04-13-web AC-1)', () => {
  it('keys the read by the date under weeks/of, outside the contributions prefix (AC-1)', () => {
    const { queryKey } = weekOfQueryOptions('2026-12-09');

    expect(queryKey).toEqual(['weeks', 'of', '2026-12-09']);
    expect(queryKey[0]).not.toBe('contributions');
  });

  it('is enabled for a date and disabled for an empty one (AC-1)', () => {
    expect(weekOfQueryOptions('2026-12-09').enabled).toBe(true);
    expect(weekOfQueryOptions('').enabled).toBe(false);
  });

  it('reads the week of its date through the same-origin route (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ weekStart: '2026-12-07', weekEnd: '2026-12-13' }), {
        status: 200,
      }),
    );

    await expect(weekOfQueryOptions('2026-12-09').queryFn()).resolves.toEqual({
      kind: 'week',
      week: { weekStart: '2026-12-07', weekEnd: '2026-12-13' },
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/weeks/of?date=2026-12-09');
  });
});
