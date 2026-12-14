import { hashKey } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { dropAllMarks, markPending, settleMark } from '@/lib/utils/page-reread-store';
import { useBackgroundFailure } from './use-background-failure';

const KEY = ['background-failure-test', 'a'] as const;
const hash = hashKey(KEY);
const AT = { dataUpdatedAt: 100, errorUpdateCount: 0 };

const render = (result = AT) =>
  renderHook(({ current }) => useBackgroundFailure(KEY, current), {
    initialProps: { current: result },
  });

afterEach(() => {
  dropAllMarks();
});

describe('useBackgroundFailure (AC-4, AC-5)', () => {
  it('is false when no mark exists (AC-4)', () => {
    expect(render().result.current).toBe(false);
  });

  it('is false for a mark of another key (AC-4)', () => {
    markPending(hashKey(['other']), AT);

    expect(render({ dataUpdatedAt: 200, errorUpdateCount: 1 }).result.current).toBe(false);
  });

  it.each([
    ['the error count', { dataUpdatedAt: 100, errorUpdateCount: 1 }],
    ['the data time', { dataUpdatedAt: 200, errorUpdateCount: 0 }],
  ])('is true when a pending mark sees %s changed (AC-4)', (_name, current) => {
    markPending(hash, AT);

    expect(render(current).result.current).toBe(true);
  });

  it('is false when a pending mark sees both values unchanged (AC-4)', () => {
    markPending(hash, AT);

    expect(render(AT).result.current).toBe(false);
  });

  it('is true when a settled mark matches both values, and false after a later settle (AC-5)', () => {
    const settled = { dataUpdatedAt: 100, errorUpdateCount: 1 };
    settleMark(hash, settled);
    const view = render(settled);
    expect(view.result.current).toBe(true);

    view.rerender({ current: { dataUpdatedAt: 100, errorUpdateCount: 2 } });
    expect(view.result.current).toBe(false);

    view.rerender({ current: { dataUpdatedAt: 300, errorUpdateCount: 1 } });
    expect(view.result.current).toBe(false);
  });

  it('follows the store: a mark set after the first render shows on the next (AC-4)', () => {
    const view = render({ dataUpdatedAt: 100, errorUpdateCount: 1 });
    expect(view.result.current).toBe(false);

    act(() => markPending(hash, AT));

    expect(view.result.current).toBe(true);
  });
});
