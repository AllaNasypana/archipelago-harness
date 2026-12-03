import { DESCRIPTION_MAX, descriptionLength } from './description-length';

it('exports the 1000-unit Description limit (R2)', () => {
  expect(DESCRIPTION_MAX).toBe(1000);
});

describe('descriptionLength', () => {
  it.each([
    ['empty', '', 0],
    ['only blanks', ' \n\t ', 0],
    ['surrounding spaces ignored', '  ab  ', 2],
    ['a trailing line break ignored', 'ab\n', 2],
    ['inner spaces counted', 'a  b', 4],
    ['an emoji is two UTF-16 units', '😀', 2],
    ['the upper bound', 'a'.repeat(1000), 1000],
    ['one over the bound', 'a'.repeat(1001), 1001],
    ['trim before counting', ` ${'a'.repeat(1000)}\n`, 1000],
  ])('%s (AC-1)', (_name, raw, expected) => {
    expect(descriptionLength(raw)).toBe(expected);
  });
});
