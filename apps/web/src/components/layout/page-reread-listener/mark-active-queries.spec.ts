import { QueryClient } from '@tanstack/react-query';
import { isPageRereadQuery } from './mark-active-queries';

const client = new QueryClient();
const queryWith = (meta?: Record<string, unknown>) => {
  const queryKey: readonly unknown[] = ['mark', JSON.stringify(meta)];
  return client.getQueryCache().build(client, { queryKey, meta });
};

describe('isPageRereadQuery (US-06-22-web AC-7)', () => {
  it.each([
    ['has no meta', undefined],
    ['has other meta', { other: true }],
    ['sets pageReread to true', { pageReread: true }],
  ])('is true for a query that %s (AC-7)', (_name, meta) => {
    expect(isPageRereadQuery(queryWith(meta))).toBe(true);
  });

  it('is false for a query with meta.pageReread false (AC-7)', () => {
    expect(isPageRereadQuery(queryWith({ pageReread: false }))).toBe(false);
  });
});
