import { postCreateGoal } from './post-create-goal';

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const values = {
  name: 'Run',
  projectId: PROJECT_ID,
  priority: 'P1',
  description: null,
  deadline: '2026-06-15',
} as const;
const created = { id: 'g-1', projectId: PROJECT_ID, name: 'Run' };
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

describe('postCreateGoal (AC-3)', () => {
  it('posts the values as JSON to the same-origin BFF route (AC-3, AC-7)', async () => {
    reply(201, created);

    await postCreateGoal(values, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/goals');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(values);
  });

  it('maps a 201 with id, projectId and name to created (AC-3)', async () => {
    reply(201, created);

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({
      kind: 'created',
      goal: created,
    });
  });

  it.each([
    ['no id', { projectId: PROJECT_ID, name: 'Run' }],
    ['no projectId', { id: 'g-1', name: 'Run' }],
    ['no name', { id: 'g-1', projectId: PROJECT_ID }],
    ['a numeric id', { id: 1, projectId: PROJECT_ID, name: 'Run' }],
    ['a non-object body', 'ok'],
  ])('maps a 201 with %s to unexpected (AC-3)', async (_name, body) => {
    reply(201, body);

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('maps a 201 with an unreadable body to unexpected (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('maps a 409 goal_name_taken to field_errors (AC-3)', async () => {
    reply(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } });

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { name: ['goal_name_taken'] },
    });
  });

  it('maps a 409 project_archived to project_archived (AC-3)', async () => {
    reply(409, { code: 'project_archived' });

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({ kind: 'project_archived' });
  });

  it.each([['session_invalid'], ['session_expired'], ['session_missing']])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-3)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postCreateGoal(values, redirectIfEnded)).toEqual({ kind: 'session_ended' });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-3)', async () => {
    reply(401, { code: 'something_else' });

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-3)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['a 403', () => reply(403, { code: 'forbidden' })],
    ['a 404', () => reply(404, { code: 'project_not_found' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 500',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 500 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('resolves to unexpected for %s and never rejects (AC-3)', async (_name, arrange) => {
    arrange();

    await expect(postCreateGoal(values, redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('postCreateGoal goal_deadline_before_today (US-04-21-web AC-4)', () => {
  it('maps a 422 goal_deadline_before_today to field_errors on deadline (AC-4)', async () => {
    reply(422, {
      code: 'goal_deadline_before_today',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });

    expect(await postCreateGoal(values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });
  });
});
