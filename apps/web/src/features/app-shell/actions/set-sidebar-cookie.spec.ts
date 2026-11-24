// @vitest-environment node
import { setSidebarCookie } from './set-sidebar-cookie';

const set = vi.fn();

vi.mock('next/headers', () => ({ cookies: async () => ({ set }) }));

afterEach(() => {
  set.mockReset();
  vi.unstubAllEnvs();
});

describe('setSidebarCookie', () => {
  it.each([
    [true, '1'],
    [false, '0'],
  ])(
    'sets sidebar_collapsed for %s to %s for a year on the whole site, SameSite=Lax (AC-2)',
    async (collapsed, value) => {
      await setSidebarCookie(collapsed);

      expect(set).toHaveBeenCalledOnce();
      expect(set).toHaveBeenCalledWith(
        'sidebar_collapsed',
        value,
        expect.objectContaining({ path: '/', sameSite: 'lax', maxAge: 31_536_000 }),
      );
    },
  );

  it('is not HttpOnly: it is a harmless UI preference (AC-2)', async () => {
    await setSidebarCookie(true);

    const options = set.mock.calls[0]?.[2] as Record<string, unknown>;
    expect(options.httpOnly).toBeFalsy();
  });

  it.each([
    ['test', false],
    ['development', false],
    ['production', true],
  ])('sets Secure for NODE_ENV=%s to %s (AC-2)', async (nodeEnv, secure) => {
    vi.stubEnv('NODE_ENV', nodeEnv);

    await setSidebarCookie(true);

    expect(set).toHaveBeenCalledWith('sidebar_collapsed', '1', expect.objectContaining({ secure }));
  });

  it.each([['1'], ['0'], ['true'], [1], [0], [null], [undefined], [{}], [[]]])(
    'sets nothing for untrusted value %j (AC-2)',
    async (value) => {
      await expect(setSidebarCookie(value)).resolves.toBeUndefined();
      expect(set).not.toHaveBeenCalled();
    },
  );
});
