import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { getExpectedAttention } from '../requests/get-expected-attention';
import type { ExpectedAttentionOutcome, ExpectedCell } from '../types';
import { useExpectedAttention } from './use-expected-attention';

vi.mock('../requests/get-expected-attention', () => ({ getExpectedAttention: vi.fn() }));

const request = vi.mocked(getExpectedAttention);
const KEY = ['focus', 'expected-attention'];
const loading: ExpectedCell = { kind: 'loading' };
const unavailable: ExpectedCell = { kind: 'unavailable' };
const value = (percent: number): ExpectedCell => ({ kind: 'value', percent });
const answer = (ids: string[], numbers: number[]): ExpectedAttentionOutcome => ({
  kind: 'expected',
  items: ids.map((goalId, index) => ({ goalId, expectedAttention: numbers[index] ?? 0 })),
});
/** A read the test answers by hand. */
function pending() {
  let resolve!: (outcome: ExpectedAttentionOutcome) => void;
  const promise = new Promise<ExpectedAttentionOutcome>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

let client: QueryClient;
/** Every cell of Goal `a` and `b` this render gave, in render order. */
let seen: [ExpectedCell, ExpectedCell][];
function setup(ids: string[]) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    (props: { ids: string[] }) => {
      const expectedOf = useExpectedAttention(props.ids);
      seen.push([expectedOf('a'), expectedOf('b')]);
      return expectedOf;
    },
    { wrapper, initialProps: { ids } },
  );
}
const settled = () => waitFor(() => expect(client.isFetching()).toBe(0));

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  seen = [];
  request.mockReset();
});

describe('useExpectedAttention (US-06-05-web AC-1, AC-2, AC-4, AC-5)', () => {
  it('reads nothing for no Goal (AC-1)', async () => {
    setup([]);
    await settled();

    expect(request).not.toHaveBeenCalled();
  });

  it('is loading, then gives each Goal its number from one read (AC-1, AC-4)', async () => {
    const read = pending();
    request.mockReturnValue(read.promise);

    const { result } = setup(['a', 'b']);

    expect(result.current('a')).toEqual(loading);
    expect(result.current('b')).toEqual(loading);
    act(() => read.resolve(answer(['a', 'b'], [60, 40])));
    await waitFor(() => expect(result.current('a')).toEqual(value(60)));
    expect(result.current('b')).toEqual(value(40));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(['a', 'b']);
  });

  it('reads again for the same IDs in another order and shows no old number between (AC-2)', async () => {
    request.mockResolvedValueOnce(answer(['a', 'b'], [60, 40]));
    const { result, rerender } = setup(['a', 'b']);
    await waitFor(() => expect(result.current('a')).toEqual(value(60)));
    const read = pending();
    request.mockReturnValueOnce(read.promise);
    const before = seen.length;

    rerender({ ids: ['b', 'a'] });

    expect(result.current('a')).toEqual(loading);
    expect(result.current('b')).toEqual(loading);
    expect(request).toHaveBeenLastCalledWith(['b', 'a']);
    act(() => read.resolve(answer(['b', 'a'], [70, 30])));
    await waitFor(() => expect(result.current('a')).toEqual(value(30)));
    expect(result.current('b')).toEqual(value(70));
    const between = seen.slice(before).filter(([a]) => a.kind === 'value' && a.percent === 60);
    expect(between).toEqual([]);
  });

  it('reads again when a Goal is removed and when one is added (AC-2)', async () => {
    request.mockResolvedValueOnce(answer(['a', 'b'], [60, 40]));
    const { result, rerender } = setup(['a', 'b']);
    await waitFor(() => expect(result.current('a')).toEqual(value(60)));
    request.mockResolvedValueOnce(answer(['a'], [100]));

    rerender({ ids: ['a'] });

    expect(result.current('a')).toEqual(loading);
    await waitFor(() => expect(result.current('a')).toEqual(value(100)));
    expect(request).toHaveBeenLastCalledWith(['a']);
  });

  it('is loading, never the cached numbers, when an earlier selection returns at once (AC-2)', async () => {
    request.mockResolvedValueOnce(answer(['a', 'b'], [60, 40]));
    const { result, rerender } = setup(['a', 'b']);
    await waitFor(() => expect(result.current('a')).toEqual(value(60)));
    const read = pending();
    request.mockReturnValue(read.promise);
    const before = seen.length;

    act(() => rerender({ ids: ['a'] }));
    act(() => rerender({ ids: ['a', 'b'] }));

    expect(result.current('a')).toEqual(loading);
    expect(result.current('b')).toEqual(loading);
    expect(request).toHaveBeenCalledTimes(3);
    expect(request).toHaveBeenLastCalledWith(['a', 'b']);
    expect(seen.slice(before).some(([a]) => a.kind === 'value')).toBe(false);
    act(() => read.resolve(answer(['a', 'b'], [55, 45])));
    await waitFor(() => expect(result.current('a')).toEqual(value(55)));
  });

  it('is loading and reads again when the earlier selection is gone from the cache (AC-2)', async () => {
    request.mockResolvedValueOnce(answer(['a', 'b'], [60, 40]));
    const { result, rerender } = setup(['a', 'b']);
    await waitFor(() => expect(result.current('a')).toEqual(value(60)));
    request.mockResolvedValueOnce(answer(['a'], [100]));
    rerender({ ids: ['a'] });
    await waitFor(() => expect(result.current('a')).toEqual(value(100)));
    act(() => client.removeQueries({ queryKey: [...KEY, ['a', 'b']] }));
    const read = pending();
    request.mockReturnValue(read.promise);

    rerender({ ids: ['a', 'b'] });

    expect(result.current('a')).toEqual(loading);
    expect(request).toHaveBeenLastCalledWith(['a', 'b']);
    act(() => read.resolve(answer(['a', 'b'], [20, 80])));
    await waitFor(() => expect(result.current('b')).toEqual(value(80)));
  });

  it('is loading, not the old numbers, while a refetch of the current key runs (AC-2, AC-4)', async () => {
    request.mockResolvedValueOnce(answer(['a', 'b'], [60, 40]));
    const { result } = setup(['a', 'b']);
    await waitFor(() => expect(result.current('a')).toEqual(value(60)));
    const read = pending();
    request.mockReturnValueOnce(read.promise);

    act(() => {
      void client.refetchQueries({ queryKey: KEY });
    });

    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(result.current('a')).toEqual(loading);
    expect(result.current('b')).toEqual(loading);
    act(() => read.resolve(answer(['a', 'b'], [10, 90])));
    await waitFor(() => expect(result.current('a')).toEqual(value(10)));
    expect(result.current('b')).toEqual(value(90));
  });

  it('is unavailable after a failed read, with one read and no retry (AC-5)', async () => {
    request.mockResolvedValue({ kind: 'failed' });

    const { result } = setup(['a', 'b']);

    await waitFor(() => expect(result.current('a')).toEqual(unavailable));
    expect(result.current('b')).toEqual(unavailable);
    await settled();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('is unavailable when the read itself throws, with one read (AC-5)', async () => {
    request.mockRejectedValue(new Error('boom'));

    const { result } = setup(['a']);

    await waitFor(() => expect(result.current('a')).toEqual(unavailable));
    await settled();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('is unavailable for a Goal the answer has no item for, the others keep theirs (AC-5)', async () => {
    request.mockResolvedValue(answer(['a'], [100]));

    const { result } = setup(['a', 'b']);

    await waitFor(() => expect(result.current('a')).toEqual(value(100)));
    expect(result.current('b')).toEqual(unavailable);
  });
});
