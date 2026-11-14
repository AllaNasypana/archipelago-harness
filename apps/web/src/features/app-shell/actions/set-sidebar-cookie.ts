'use server';

import { cookies } from 'next/headers';
import { SIDEBAR_COOKIE, SIDEBAR_COOKIE_MAX_AGE } from '../constants';

/** Remembers the sidebar state for the next server render. Ignores anything that is not a boolean. */
export async function setSidebarCookie(collapsed: unknown): Promise<void> {
  if (typeof collapsed !== 'boolean') return;

  (await cookies()).set(SIDEBAR_COOKIE, collapsed ? '1' : '0', {
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SIDEBAR_COOKIE_MAX_AGE,
  });
}
