// @vitest-environment node
import { fakeCookies } from '@/test/fake-cookies';
import { readSidebarCollapsed } from './read-sidebar-collapsed';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));

describe('readSidebarCollapsed', () => {
  it.each([
    [{ sidebar_collapsed: '1' }, true],
    [{ sidebar_collapsed: '0' }, false],
    [{ sidebar_collapsed: 'garbage' }, false],
    [{}, false],
    [{ locale: 'uk' }, false],
  ])('reads the sidebar_collapsed cookie %j as %s (AC-2)', async (jar, expected) => {
    state.jar = fakeCookies(jar);

    expect(await readSidebarCollapsed()).toBe(expected);
  });
});
