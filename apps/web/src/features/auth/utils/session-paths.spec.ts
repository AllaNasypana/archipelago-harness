import { isAuthPath, isPublicPath } from './session-paths';

describe('isPublicPath', () => {
  it.each([
    ['/', true],
    ['/login', true],
    ['/register', true],
    ['/dashboard', false],
    ['/login/x', false],
    ['/Login', false],
    ['', false],
  ])('%j → %s (AC-5)', (path, expected) => {
    expect(isPublicPath(path)).toBe(expected);
  });
});

describe('isAuthPath', () => {
  it.each([
    ['/login', true],
    ['/register', true],
    ['/', false],
    ['/dashboard', false],
  ])('%j → %s (AC-5)', (path, expected) => {
    expect(isAuthPath(path)).toBe(expected);
  });
});

describe('/welcome path classes', () => {
  it('is neither public nor an auth path: it needs a session and keeps signed-in users (AC-5)', () => {
    expect(isPublicPath('/welcome')).toBe(false);
    expect(isAuthPath('/welcome')).toBe(false);
  });
});

describe('/session-expired path classes', () => {
  it.each([
    ['/session-expired', true],
    ['/session-expired/x', false],
  ])('%j is public and an auth path: %s (AC-6)', (path, expected) => {
    expect(isPublicPath(path)).toBe(expected);
    expect(isAuthPath(path)).toBe(expected);
  });
});

describe('/terms and /privacy path classes (US-01-03-web AC-7)', () => {
  it.each([
    ['/terms', true],
    ['/privacy', true],
    ['/terms/x', false],
    ['/privacy/x', false],
  ])('%j is public: %s', (path, expected) => {
    expect(isPublicPath(path)).toBe(expected);
  });

  it.each(['/terms', '/privacy'])('%j is not an auth path', (path) => {
    expect(isAuthPath(path)).toBe(false);
  });
});

describe('/verify-email path classes (US-01-06-web AC-1)', () => {
  it.each([
    ['/verify-email', true],
    ['/verify-email/x', false],
    ['/Verify-Email', false],
  ])('%j is public: %s', (path, expected) => {
    expect(isPublicPath(path)).toBe(expected);
  });

  it('is not an auth path, so a session cookie does not redirect it (AC-1)', () => {
    expect(isAuthPath('/verify-email')).toBe(false);
  });
});

describe('/forgot-password path classes (US-01-09-web AC-7)', () => {
  it.each([
    ['/forgot-password', true],
    ['/forgot-password/x', false],
    ['/Forgot-Password', false],
  ])('%j is public and an auth path: %s', (path, expected) => {
    expect(isPublicPath(path)).toBe(expected);
    expect(isAuthPath(path)).toBe(expected);
  });
});

describe('/reset-password path classes (US-01-10-web AC-5)', () => {
  it('is public at exactly /reset-password (AC-5)', () => {
    expect(isPublicPath('/reset-password')).toBe(true);
    expect(isPublicPath('/reset-password/x')).toBe(false);
    expect(isPublicPath('/Reset-Password')).toBe(false);
  });

  it('is public but not an auth path, so a session cookie does not redirect it (AC-5)', () => {
    expect(isPublicPath('/reset-password')).toBe(true);
    expect(isAuthPath('/reset-password')).toBe(false);
  });
});
