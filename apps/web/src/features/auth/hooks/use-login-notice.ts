'use client';

import { use } from 'react';
import { loginQuerySchema } from '../schemas/login-query-schema';
import type { LoginNoticeKind } from '../types';

/** At most one notice: `password-updated` wins over `signed-out`. */
export function useLoginNotice(
  query: Promise<Record<string, string | string[] | undefined>>,
): LoginNoticeKind | null {
  const flags = loginQuerySchema.parse(use(query));
  if (flags['password-updated'] === '1') return 'password-updated';
  return flags['signed-out'] === '1' ? 'signed-out' : null;
}
