import { getExpectedAttention } from './get-expected-attention';

const fetchMock = vi.fn<typeof fetch>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const called = () => new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');
const A = '0f8fad5b-d9cb-469f-a165-70867728950e';
const B = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const C = '1b4e28ba-2fa1-41d2-883f-0016d3cca427';
const items = (...pairs: [string, number][]) => ({
  items: pairs.map(([goalId, expectedAttention]) => ({ goalId, expectedAttention })),
});
const failed = { kind: 'failed' };

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getExpectedAttention request (US-06-05-web AC-1, AC-2)', () => {
  it('GETs the same-origin route once with one goalId per row, in row order (AC-1)', async () => {
    reply(200, items([B, 60], [A, 40]));

    await getExpectedAttention([B, A]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(init?.method ?? 'GET').toBe('GET');
    expect(called().pathname).toBe('/api/focus/expected-attention');
    expect(called().searchParams.getAll('goalId')).toEqual([B, A]);
    expect([...called().searchParams.keys()]).toEqual(['goalId', 'goalId']);
  });

  it('maps a 200 to the api numbers, as sent, in answer order (AC-1)', async () => {
    reply(200, items([A, 50], [B, 27], [C, 23]));

    await expect(getExpectedAttention([A, B, C])).resolves.toEqual({
      kind: 'expected',
      items: [
        { goalId: A, expectedAttention: 50 },
        { goalId: B, expectedAttention: 27 },
        { goalId: C, expectedAttention: 23 },
      ],
    });
  });

  it('accepts an echo in another letter case (AC-2)', async () => {
    reply(200, items([A.toUpperCase(), 100]));

    await expect(getExpectedAttention([A])).resolves.toMatchObject({ kind: 'expected' });
  });

  it.each([
    ['the same IDs in another order', items([B, 40], [A, 60])],
    ['a missing item', items([A, 100])],
    ['an extra item', items([A, 40], [B, 40], [C, 20])],
    ['another Goal', items([A, 50], [C, 50])],
    ['no item', items()],
  ])('is failed for a 200 with %s (AC-2)', async (_name, body) => {
    reply(200, body);

    await expect(getExpectedAttention([A, B])).resolves.toEqual(failed);
  });

  it.each([
    ['a null body', null],
    ['a text body', 'x'],
    ['no items key', {}],
    ['items that is no array', { items: {} }],
    ['an item that is null', { items: [null] }],
    ['a numeric goalId', { items: [{ goalId: 1, expectedAttention: 100 }] }],
    ['a text number', { items: [{ goalId: A, expectedAttention: '100' }] }],
    ['a fractional number', { items: [{ goalId: A, expectedAttention: 33.3 }] }],
    ['no number', { items: [{ goalId: A }] }],
  ])('is failed for a 200 body with %s (AC-5)', async (_name, body) => {
    reply(200, body);

    await expect(getExpectedAttention([A])).resolves.toEqual(failed);
  });

  it('is failed for a 200 with an unreadable body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(getExpectedAttention([A])).resolves.toEqual(failed);
  });

  it.each([
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 401 session_expired', 401, { code: 'session_expired' }],
    ['a 401 session_invalid', 401, { code: 'session_invalid' }],
    ['a 401 session_missing', 401, { code: 'session_missing' }],
    ['a 403', 403, { code: 'forbidden' }],
    ['a 404', 404, { code: 'goal_not_found' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 with no body', 500, undefined],
  ])('is failed for %s, without a retry (AC-5)', async (_name, status, body) => {
    reply(status, body);

    await expect(getExpectedAttention([A])).resolves.toEqual(failed);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a network error', new TypeError('network')],
    ['a timeout', new DOMException('timed out', 'TimeoutError')],
  ])('is failed, not a rejection, on %s (AC-5)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    await expect(getExpectedAttention([A])).resolves.toEqual(failed);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
