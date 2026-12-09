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
const run = (pageParam: string | null) =>
  (
    contributionListQueryOptions(redirectIfEnded).queryFn as (context: {
      pageParam: string | null;
    }) => Promise<ContributionListPage>
  )({ pageParam });

beforeEach(() => request.mockReset());

describe('contributionListQueryKey', () => {
  it('is the list prefix and a fixed empty filters object, never a cursor (AC-2, ADR-019)', () => {
    expect(contributionListQueryKey()).toEqual(['contributions', 'list', {}]);
    expect(contributionListQueryOptions(redirectIfEnded).queryKey).toEqual([
      'contributions',
      'list',
      {},
    ]);
  });
});

describe('contributionListQueryOptions', () => {
  it('starts from no cursor and follows nextCursor, null at the end (AC-2)', () => {
    const options = contributionListQueryOptions(redirectIfEnded);

    expect(options.initialPageParam).toBeNull();
    const next = options.getNextPageParam as (last: ContributionListPage) => string | null;
    expect(next(page('C1'))).toBe('C1');
    expect(next(page(null))).toBeNull();
  });

  it('returns the page of a page outcome, asking for the page param with the redirect handler (AC-2)', async () => {
    request.mockResolvedValue({ kind: 'page', page: page('C2') });

    await expect(run('C1')).resolves.toEqual(page('C2'));
    expect(request).toHaveBeenCalledWith('C1', redirectIfEnded);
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
