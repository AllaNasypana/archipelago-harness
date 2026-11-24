import type { VerifyViewer } from '../types';
import { verifyEmailView } from './verify-email-view';

const signedOut: VerifyViewer = { isSignedIn: false, isEmailVerified: false };
const unverified: VerifyViewer = { isSignedIn: true, isEmailVerified: false };
const verified: VerifyViewer = { isSignedIn: true, isEmailVerified: true };
const TOKEN = 'abc';

describe('verifyEmailView', () => {
  it.each([
    ['signed out', signedOut],
    ['signed in unverified', unverified],
    ['signed in verified', verified],
  ])(
    'shows ready with verify while a token is present and nothing is posted, %s (AC-1)',
    (_n, viewer) => {
      expect(verifyEmailView(TOKEN, undefined, viewer)).toEqual({
        view: 'ready',
        action: 'verify',
      });
    },
  );

  it.each([
    ['signed out', signedOut, 'invalid', 'login'],
    ['signed in unverified', unverified, 'invalid', 'account'],
    ['signed in verified', verified, 'already_verified', 'continue'],
  ])('treats a missing token with no outcome as invalid, %s (AC-2)', (_n, viewer, view, action) => {
    expect(verifyEmailView(undefined, undefined, viewer)).toEqual({ view, action });
  });

  it.each([
    ['signed out', signedOut, 'login'],
    ['signed in unverified', unverified, 'continue'],
    ['signed in verified', verified, 'continue'],
  ])('shows verified with the action by session, %s (AC-4)', (_n, viewer, action) => {
    expect(verifyEmailView(TOKEN, 'verified', viewer)).toEqual({ view: 'verified', action });
  });

  describe.each(['expired', 'invalid'] as const)('outcome %s', (outcome) => {
    it.each([
      ['signed out', signedOut, outcome, 'login'],
      ['signed in unverified', unverified, outcome, 'account'],
      ['signed in verified', verified, 'already_verified', 'continue'],
    ])('%s (US-01-08-web AC-5)', (_n, viewer, view, action) => {
      expect(verifyEmailView(TOKEN, outcome, viewer)).toEqual({ view, action });
    });
  });

  it.each([
    ['signed out', signedOut],
    ['signed in unverified', unverified],
    ['signed in verified', verified],
  ])('shows server_error with retry, %s (AC-6)', (_n, viewer) => {
    expect(verifyEmailView(TOKEN, 'server_error', viewer)).toEqual({
      view: 'server_error',
      action: 'retry',
    });
  });

  it('never shows already_verified to a signed-out viewer even with isEmailVerified true (AC-5)', () => {
    const impossible: VerifyViewer = { isSignedIn: false, isEmailVerified: true };

    expect(verifyEmailView(TOKEN, 'expired', impossible)).toEqual({
      view: 'expired',
      action: 'login',
    });
  });

  it('lets the outcome win over a missing token (AC-4)', () => {
    expect(verifyEmailView(undefined, 'verified', signedOut)).toEqual({
      view: 'verified',
      action: 'login',
    });
  });
});
