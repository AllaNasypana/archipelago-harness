import { isRevision } from './is-revision';

describe('isRevision (AC-6, AC-7)', () => {
  it.each(['0', '123', '12345678901234567890'])('accepts the digits %s (AC-6)', (value) => {
    expect(isRevision(value)).toBe(true);
  });

  it.each([
    ['an empty string', ''],
    ['a letter', '1a'],
    ['a leading space', ' 1'],
    ['a trailing newline', '1\n'],
    ['a minus sign', '-1'],
    ['a decimal point', '1.0'],
    ['a number', 1],
    ['null', null],
    ['undefined', undefined],
  ])('rejects %s (AC-6, AC-7)', (_name, value) => {
    expect(isRevision(value)).toBe(false);
  });
});
