// @vitest-environment node
import nextConfig from './next.config';

describe('next.config headers (US-01-06-web AC-7)', () => {
  it('sets Referrer-Policy no-referrer on /:locale/verify-email (AC-7)', async () => {
    const rules = (await nextConfig.headers?.()) ?? [];

    expect(rules).toContainEqual({
      source: '/:locale/verify-email',
      headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
    });
  });

  it('sets Referrer-Policy no-referrer on /:locale/reset-password (US-01-10-web AC-5)', async () => {
    const rules = (await nextConfig.headers?.()) ?? [];

    expect(rules).toContainEqual({
      source: '/:locale/reset-password',
      headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
    });
    expect(rules).toContainEqual({
      source: '/:locale/verify-email',
      headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
    });
  });

  it('keeps the existing flags (AC-7)', () => {
    expect(nextConfig.reactCompiler).toBe(true);
    expect(nextConfig.cacheComponents).toBe(true);
  });
});
