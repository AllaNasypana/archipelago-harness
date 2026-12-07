import type { ProjectStatusFilter } from '../types';
import {
  ProjectListReadError,
  projectListQueryKey,
  projectListQueryOptions,
} from './project-list-query';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const STATUS: ProjectStatusFilter = 'archived';
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const run = (pageParam: string | null = null) =>
  (projectListQueryOptions(STATUS, redirectIfEnded).queryFn as (c: unknown) => Promise<unknown>)({
    pageParam,
    queryKey: projectListQueryKey(STATUS),
    signal: new AbortController().signal,
    direction: 'forward',
  });

describe('projectListQueryKey', () => {
  it('is ["projects", "list", { status }]: the status only, never a cursor (AC-3)', () => {
    expect(projectListQueryKey('all')).toEqual(['projects', 'list', { status: 'all' }]);
  });

  it('sits under the ["projects"] prefix every Project mutation invalidates (AC-6)', () => {
    expect(projectListQueryKey('active').slice(0, 1)).toEqual(['projects']);
  });

  it('gives each status its own key (AC-3)', () => {
    expect(projectListQueryKey('active')).not.toEqual(projectListQueryKey('archived'));
  });
});

describe('projectListQueryOptions', () => {
  it('starts without a cursor and keys by the status (AC-2, AC-3)', () => {
    const options = projectListQueryOptions(STATUS, redirectIfEnded);

    expect(options.initialPageParam).toBeNull();
    expect(options.queryKey).toEqual(projectListQueryKey(STATUS));
  });

  it('asks for the page after nextCursor, and for none after the last page (AC-2)', () => {
    const next = projectListQueryOptions(STATUS, redirectIfEnded).getNextPageParam as (
      last: unknown,
    ) => unknown;

    expect(next({ items: [], nextCursor: 'CUR-2' })).toBe('CUR-2');
    expect(next({ items: [], nextCursor: null })).toBeNull();
  });

  it('resolves the page and sends the page param as the cursor (AC-2)', async () => {
    const page = { items: [], nextCursor: 'CUR-3' };
    reply(200, page);

    await expect(run('CUR-2')).resolves.toEqual(page);
    const url = new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');
    expect(url.pathname).toBe('/api/projects');
    expect(url.searchParams.get('status')).toBe('archived');
    expect(url.searchParams.get('cursor')).toBe('CUR-2');
  });

  it('throws a session_ended read error when the session ended (AC-4)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    const error = await run().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ProjectListReadError);
    expect(error).toMatchObject({ kind: 'session_ended' });
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a network failure', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])('throws a failed read error for %s (AC-4, AC-6)', async (_name, arrange) => {
    arrange();

    const error = await run().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ProjectListReadError);
    expect(error).toMatchObject({ kind: 'failed' });
  });
});
