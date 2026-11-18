'use client';

import { use } from 'react';
import { loginQuerySchema } from '../schemas/login-query-schema';

export function useSignedOutNotice(
  query: Promise<Record<string, string | string[] | undefined>>,
): boolean {
  return loginQuerySchema.parse(use(query))['signed-out'] === '1';
}
