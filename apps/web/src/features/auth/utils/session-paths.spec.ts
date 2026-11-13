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
