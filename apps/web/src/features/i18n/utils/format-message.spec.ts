import { formatMessage } from './format-message';

describe('formatMessage', () => {
  it('replaces a {name} placeholder with the String() of its value (AC-4)', () => {
    expect(formatMessage('Sign In ({seconds}s)', { seconds: 5 })).toBe('Sign In (5s)');
  });

  it('replaces two different placeholders (AC-4)', () => {
    expect(formatMessage('{a} and {b}', { a: 'x', b: 2 })).toBe('x and 2');
  });

  it('keeps an unknown placeholder as it is (AC-4)', () => {
    expect(formatMessage('Wait {seconds} {unit}', { seconds: 3 })).toBe('Wait 3 {unit}');
  });

  it('leaves a template without placeholders unchanged (AC-4)', () => {
    expect(formatMessage('Sign In', { seconds: 3 })).toBe('Sign In');
  });
});
