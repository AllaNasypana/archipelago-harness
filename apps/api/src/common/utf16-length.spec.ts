import { validate } from 'class-validator';
import { MaxUtf16Length, MinUtf16Length } from './utf16-length.js';

async function codesOf(value: unknown): Promise<string[]> {
  // Declared per call, so a decorator that is not implemented yet fails the test, not the file load.
  class Bounded {
    @MinUtf16Length(2)
    @MaxUtf16Length(4)
    value!: unknown;
  }
  const bounded = Object.assign(new Bounded(), { value });
  const errors = await validate(bounded);
  return errors.flatMap((error) => Object.keys(error.constraints ?? {}));
}

describe('MinUtf16Length / MaxUtf16Length (api-patterns §7)', () => {
  it.each(['ab', 'abc', 'abcd'])(
    'passes %j, inside the bounds, including both exact bounds (AC-2)',
    async (value) => {
      expect(await codesOf(value)).toEqual([]);
    },
  );

  it('reports min_length one unit below the lower bound (AC-2)', async () => {
    expect(await codesOf('a')).toEqual(['minLength']);
  });

  it('reports max_length one unit above the upper bound (AC-2)', async () => {
    expect(await codesOf('abcde')).toEqual(['maxLength']);
  });

  it('counts a surrogate pair as two units (AC-2)', async () => {
    expect(await codesOf('😀')).toEqual([]);
    expect(await codesOf('😀😀')).toEqual([]);
    expect(await codesOf('😀😀a')).toEqual(['maxLength']);
  });

  it.each([42, null, undefined, {}, ['ab']])(
    'fails the non-string %j on both bounds (AC-2)',
    async (value) => {
      expect((await codesOf(value)).sort()).toEqual(['maxLength', 'minLength']);
    },
  );
});
