// @vitest-environment node
import { getWorkspaceRevision } from './get-workspace-revision';
import { getUnrenewedAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getUnrenewedAccessToken: vi.fn() }));

const liveToken = vi.mocked(getUnrenewedAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getWorkspaceRevision (AC-6)', () => {
  it('returns the revision of the api answer (AC-6)', async () => {
    fetchMock.mockResolvedValue(json({ revision: '42' }));

    expect(await getWorkspaceRevision()).toEqual({ ok: true, data: { revision: '42' } });
  });

  it('sends GET /api/v1/workspace/revision with a Bearer token, no-store, a 5000 ms timeout, no body and no client IP (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json({ revision: '1' }));

    await getWorkspaceRevision();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/workspace/revision');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('x-client-ip')).toBeNull();
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('takes no argument (AC-6)', () => {
    expect(getWorkspaceRevision).toHaveLength(0);
  });

  it('returns only the revision when the body carries extras (AC-6)', async () => {
    fetchMock.mockResolvedValue(json({ revision: '7', workspaceId: 'W', extra: 1 }));

    expect(await getWorkspaceRevision()).toEqual({ ok: true, data: { revision: '7' } });
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getWorkspaceRevision()).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('returns null without calling the api when the token is due for renewal (SES-02)', async () => {
    liveToken.mockResolvedValue({ ok: true, data: null });

    expect(await getWorkspaceRevision()).toEqual({ ok: true, data: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getWorkspaceRevision()).toEqual({ ok: false, status, error: { code } });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for an api %s (AC-6)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await getWorkspaceRevision()).toMatchObject(unexpected);
  });

  it.each([
    ['a number revision', { revision: 42 }],
    ['an empty revision', { revision: '' }],
    ['a revision "1a"', { revision: '1a' }],
    ['a signed revision', { revision: '-1' }],
    ['a revision with a trailing newline', { revision: '1\n' }],
    ['a null revision', { revision: null }],
    ['a missing revision', {}],
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', '42'],
  ])('returns unexpected for a 200 with %s (AC-6)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await getWorkspaceRevision()).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getWorkspaceRevision()).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-6)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getWorkspaceRevision()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(json({ revision: '1' })).mockRejectedValueOnce(new Error('x'));

    await getWorkspaceRevision();
    await getWorkspaceRevision();

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
