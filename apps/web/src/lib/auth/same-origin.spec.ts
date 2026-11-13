// @vitest-environment node
import { withSameOrigin } from './same-origin';

const APP_ORIGIN = 'http://localhost:3000';
const methods = ['POST', 'PUT', 'PATCH', 'DELETE'];

beforeEach(() => vi.stubEnv('APP_ORIGIN', APP_ORIGIN));
afterEach(() => vi.unstubAllEnvs());

function request(method: string, origin?: string) {
  const headers = origin === undefined ? undefined : { origin };
  return new Request(`${APP_ORIGIN}/api/x`, { method, headers });
}

describe.each(methods)('withSameOrigin on %s', (method) => {
  it.each([
    ['no Origin', undefined],
    ['Origin null', 'null'],
    ['a foreign origin', 'http://evil.com'],
    ['another port', 'http://localhost:3001'],
    ['another scheme', 'https://localhost:3000'],
    ['a trailing slash', 'http://localhost:3000/'],
  ])(
    'rejects %s with 403 origin_not_allowed and skips the handler (AC-4)',
    async (_name, origin) => {
      const handler = vi.fn(async () => new Response('ran'));

      const response = await withSameOrigin(handler)(request(method, origin), {});

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it('runs the handler once for the exact app origin and returns its response (AC-4)', async () => {
    const expected = new Response('ran', { status: 201 });
    const handler = vi.fn(async () => expected);
    const req = request(method, APP_ORIGIN);
    const context = { params: Promise.resolve({}) };

    const response = await withSameOrigin(handler)(req, context);

    expect(handler).toHaveBeenCalledOnce();
    expect(handler).toHaveBeenCalledWith(req, context);
    expect(response).toBe(expected);
  });
});
