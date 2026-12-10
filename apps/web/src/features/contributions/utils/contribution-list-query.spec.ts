import { getContributionListPage } from '../requests/get-contribution-list-page';
import type { ContributionListPage } from '../types';
import {
  ContributionListReadError,
  contributionListQueryKey,
  contributionListQueryOptions,
} from './contribution-list-query';

vi.mock('../requests/get-contribution-list-page', () => ({ getContributionListPage: vi.fn() }));

const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const request = vi.mocked(getContributionListPage);
const page = (nextCursor: string | null): ContributionListPage => ({ items: [], nextCursor });
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const run = (pageParam: string | null, filters = {}) =>
  (
    contributionListQueryOptions(filters, redirectIfEnded).queryFn as (context: {
      pageParam: string | null;
    }) => Promise<ContributionListPage>
  )({ pageParam });

beforeEach(() => request.mockReset());

describe('contributionListQueryKey (US-04-09-web AC-5)', () => {
  it('is the list prefix and {} with no filter, never the shown week (AC-5, ADR-019)', () => {
    expect(contributionListQueryKey({})).toEqual(['contributions', 'list', {}]);
    expect(contributionListQueryOptions({}, redirectIfEnded).queryKey).toEqual([
      'contributions',
      'list',
      {},
    ]);
  });

  it('holds the parsed filters and never a cursor (AC-5)', () => {
    const filters = { from: '2026-12-01', to: '2026-12-09', projectId: ID, goalId: ID };

    expect(contributionListQueryKey(filters)).toEqual(['contributions', 'list', filters]);
    expect(contributionListQueryOptions(filters, redirectIfEnded).queryKey).toEqual([
      'contributions',
      'list',
      filters,
    ]);
  });

  it('keeps the list prefix so the Add dialog invalidation still matches (AC-5)', () => {
    expect(contributionListQueryKey({ from: '2026-12-01' }).slice(0, 2)).toEqual([
      'contributions',
      'list',
    ]);
  });
});

describe('contributionListQueryOptions', () => {
  it('starts from no cursor and follows nextCursor, null at the end (AC-2)', () => {
    const options = contributionListQueryOptions({}, redirectIfEnded);

    expect(options.initialPageParam).toBeNull();
    const next = options.getNextPageParam as (last: ContributionListPage) => string | null;
    expect(next(page('C1'))).toBe('C1');
    expect(next(page(null))).toBeNull();
  });

  it('returns the page of a page outcome, asking for the page param with the redirect handler (AC-2)', async () => {
    request.mockResolvedValue({ kind: 'page', page: page('C2') });

    await expect(run('C1')).resolves.toEqual(page('C2'));
    expect(request).toHaveBeenCalledWith({}, 'C1', redirectIfEnded);
  });

  it('passes the filters to the request with the page param (AC-1, AC-5)', async () => {
    request.mockResolvedValue({ kind: 'page', page: page(null) });
    const filters = { from: '2026-12-01', projectId: ID };

    await run(null, filters);

    expect(request).toHaveBeenCalledWith(filters, null, redirectIfEnded);
  });

  it.each([
    ['no filter', {}, true],
    ['one date', { from: '2026-12-01' }, true],
    ['equal dates', { from: '2026-12-01', to: '2026-12-01' }, true],
    ['an ordered pair', { from: '2026-12-01', to: '2026-12-09' }, true],
    ['a reversed pair', { from: '2026-12-09', to: '2026-12-01' }, false],
  ])('is enabled only for an ordered range: %s (AC-3, AC-4)', (_name, filters, enabled) => {
    expect(contributionListQueryOptions(filters, redirectIfEnded).enabled).toBe(enabled);
  });

  it.each(['failed', 'session_ended'] as const)(
    'throws a ContributionListReadError(%s) for that outcome (AC-3, AC-4)',
    async (kind) => {
      request.mockResolvedValue({ kind });

      const error = await run(null).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ContributionListReadError);
      expect((error as ContributionListReadError).kind).toBe(kind);
    },
  );
});
