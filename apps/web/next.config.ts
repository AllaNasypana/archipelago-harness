import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    globalNotFound: true,
    authInterrupts: true,
  },
  // The emailed links carry a one-time token; the pages must never leak it in a Referer
  // (US-01-06-web AC-7, US-01-10-web AC-5).
  async headers() {
    return [
      {
        source: '/:locale/verify-email',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      {
        source: '/:locale/reset-password',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
    ];
  },
  // The dev server logs request URLs; the callback's query holds the Google `code` and `state`
  // (US-01-11-web AC-6). Development only: Next.js logs no request URLs in production.
  logging: {
    incomingRequests: { ignore: [/\/api\/auth\/google\/callback/] },
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
