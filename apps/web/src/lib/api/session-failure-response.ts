import 'server-only';
import { endSession } from '@/lib/auth/session';
import { SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { bffErrorResponse, isSessionEnded } from './errors';
import type { ApiFailure } from './types';

/** For protected route handlers: a session that is gone is cleared before the `401` is answered. */
export async function sessionFailureResponse(failure: ApiFailure): Promise<Response> {
  if (isSessionEnded(failure) || failure.error.code === SESSION_MISSING_CODE) await endSession();
  return bffErrorResponse(failure);
}
