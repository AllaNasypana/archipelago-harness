// @vitest-environment node
import { NextRequest } from 'next/server';
import { listPastWeeks } from '@/lib/api/list-past-weeks';
import { GET } from './route';

vi.mock('@/lib/api/list-past-weeks', () => ({ listPastWeeks: vi.fn() }));

const list = vi.mocked(listPastWeeks);
const page = {
  items: [
    {
      weekStart: '2026-11-23',
      weekEnd: '2026-11-29',
      timeZone: 'Europe/Kyiv',
      status: 'pending' as const,
      finalizedAt: null,
    },
  ],
  nextCursor: 'CUR-2',
  firstWeekEnd: '2026-11-29',
};
const get = (query = '') =>
  GET(new NextRequest(`http://localhost:3000/api/reflections/weeks${query}`));

beforeEach(() => {
  list.mockReset().mockResolvedValue({ ok: true, data: page });
});

describe('GET /api/reflections/weeks (AC-1, AC-2, AC-3)', () => {
  it('answers 200 with the page, no-store (AC-1, AC-3)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(page);
    expect(list).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('forwards the cursor only, not limit or week (AC-2)', async () => {
    await get('?cursor=CUR-2&limit=100&week=2026-11-23');

    expect(list).toHaveBeenCalledExactlyOnceWith('CUR-2');
  });

  it.each([
    ['an empty cursor', '?cursor='],
    ['a repeated cursor', '?cursor=a&cursor=b'],
  ])('answers 400 invalid_cursor for %s without a read (AC-2)', async (_name, query) => {
    const response = await get(query);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
    expect(list).not.toHaveBeenCalled();
  });
});
