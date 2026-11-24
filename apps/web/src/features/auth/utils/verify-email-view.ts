import type { VerifyEmailAction, VerifyEmailView, VerifyOutcome, VerifyViewer } from '../types';

/** The view and its one action. A missing token with nothing posted counts as `invalid` (AC-2). */
export function verifyEmailView(
  token: string | undefined,
  outcome: VerifyOutcome | undefined,
  viewer: VerifyViewer,
): { view: VerifyEmailView; action: VerifyEmailAction } {
  const result = outcome ?? (token === undefined ? 'invalid' : undefined);
  const byViewer: VerifyEmailAction = viewer.isSignedIn ? 'continue' : 'login';

  if (result === undefined) return { view: 'ready', action: 'verify' };
  if (result === 'server_error') return { view: 'server_error', action: 'retry' };
  if (result === 'verified') return { view: 'verified', action: byViewer };
  if (viewer.isSignedIn && viewer.isEmailVerified) {
    return { view: 'already_verified', action: 'continue' };
  }
  return { view: result, action: viewer.isSignedIn ? 'account' : 'login' };
}
