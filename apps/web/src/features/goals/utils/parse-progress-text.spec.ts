import { progressVectors } from '@archipelago/shared/validation-vectors';
import { parseProgressText } from './parse-progress-text';

describe('parseProgressText (US-05-02-web AC-2, AC-5, ADR-004)', () => {
  it.each(progressVectors.progress.accept.map((vector) => [vector.note, vector] as const))(
    'gives the value for the shared accept vector "%s"',
    (_note, vector) => {
      expect(parseProgressText(String(vector.value))).toBe(vector.value);
    },
  );

  it.each(progressVectors.progress.reject.map((vector) => [vector.note, vector] as const))(
    'gives null for the shared reject vector "%s"',
    (_note, vector) => {
      expect(parseProgressText(String(vector.value))).toBeNull();
    },
  );

  it.each([
    ['', null],
    ['1.5', null],
    ['-1', null],
    ['1e2', null],
    [' 5', null],
    ['5 ', null],
    ['0x10', null],
    ['101', null],
    ['1000', null],
    ['abc', null],
    ['+5', null],
    ['５', null],
    ['0', 0],
    ['100', 100],
    ['040', 40],
    ['007', 7],
    ['000', 0],
  ])('reads "%s" as %s with nothing rounded', (text, expected) => {
    expect(parseProgressText(text)).toBe(expected);
  });
});
