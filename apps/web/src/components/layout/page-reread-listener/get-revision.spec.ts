import { getRevision } from './get-revision';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getRevision (AC-7)', () => {
  it('reads the revision from the BFF with no-store and returns the string (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ revision: '42' }));

    expect(await getRevision()).toBe('42');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(url).toBe('/api/workspace/revision');
    expect(init?.cache).toBe('no-store');
  });

  it.each([
    ['401 session_missing', json({ code: 'session_missing' }, 401)],
    ['401 session_expired', json({ code: 'session_expired' }, 401)],
    ['401 session_invalid', json({ code: 'session_invalid' }, 401)],
    ['500 unexpected', json({ code: 'unexpected' }, 500)],
    ['a 200 with a number revision', json({ revision: 42 })],
    ['a 200 with an empty revision', json({ revision: '' })],
    ['a 200 with a revision "1a"', json({ revision: '1a' })],
    ['a 200 with no revision', json({})],
    ['a 200 with a JSON null body', json(null)],
    ['a 200 with unreadable JSON', new Response('<html>', { status: 200 })],
  ])('answers null for %s, without redirecting or logging (AC-7)', async (_name, response) => {
    const href = window.location.href;
    fetchMock.mockResolvedValue(response);

    expect(await getRevision()).toBeNull();

    expect(window.location.href).toBe(href);
    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('answers null and does not reject when the request fails (AC-7)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    await expect(getRevision()).resolves.toBeNull();
  });
});
