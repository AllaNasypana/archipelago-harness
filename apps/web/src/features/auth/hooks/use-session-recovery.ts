'use client';

import { use, useState } from 'react';
import { sessionExpiredQuerySchema } from '../schemas/session-expired-query-schema';

export function useSessionRecovery(query: Promise<Record<string, string | string[] | undefined>>) {
  const { reason, returnTo } = sessionExpiredQuerySchema.parse(use(query));
  const [isFormOpen, setIsFormOpen] = useState(false);

  return { reason, returnTo, isFormOpen, openForm: () => setIsFormOpen(true) };
}
