import { postCreateProject } from './post-create-project';

const values = { name: 'Health', priority: 'P1', description: 'Notes' } as const;
const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();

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

describe('postCreateProject', () => {
  it('posts the values as JSON to the same-origin BFF route (AC-3, AC-6)', async () => {
    reply(201, { id: 'p1', name: 'Health' });

    await postCreateProject(values, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/projects');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(values);
  });

  it('maps a 201 with id and name to created (AC-3)', async () => {
    reply(201, { id: 'p1', name: 'Health' });

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({
      kind: 'created',
      project: { id: 'p1', name: 'Health' },
    });
  });

  it.each([
    ['no id', { name: 'Health' }],
    ['no name', { id: 'p1' }],
    ['a numeric id', { id: 1, name: 'Health' }],
    ['a non-object body', 'ok'],
  ])('maps a 201 with %s to unexpected (AC-5)', async (_name, body) => {
    reply(201, body);

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('maps a 201 with an unreadable body to unexpected (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('maps a 409 project_name_taken to field_errors (AC-4)', async () => {
    reply(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } });

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { name: ['project_name_taken'] },
    });
  });

  it('maps a 400 validation_failed to field_errors (AC-2)', async () => {
    reply(400, { code: 'validation_failed', fieldErrors: { priority: ['is_in'] } });

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { priority: ['is_in'] },
    });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-5)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postCreateProject(values, redirectIfEnded)).toEqual({ kind: 'session_ended' });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-5)', async () => {
    reply(401, { code: 'something_else' });

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-5)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await postCreateProject(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 500',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 500 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('resolves to unexpected for %s and never rejects (AC-5)', async (_name, arrange) => {
    arrange();

    await expect(postCreateProject(values, redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
