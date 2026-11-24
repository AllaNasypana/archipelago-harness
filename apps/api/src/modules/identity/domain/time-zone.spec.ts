import { resolveTimeZone } from './time-zone.js';

describe('resolveTimeZone (REG-05, D2, A2)', () => {
  it.each(['Europe/Kyiv', 'europe/kyiv', 'UTC', 'Etc/GMT+3'])(
    'returns %j unchanged (AC-6)',
    (value) => {
      expect(resolveTimeZone(value)).toBe(value);
    },
  );

  it.each([
    ['+02:00', 'a UTC-offset form Intl accepts'],
    ['-05:00', 'a negative UTC-offset form'],
    ['', 'empty'],
    [' Europe/Kyiv', 'leading space'],
    ['Europe/Kyiv ', 'trailing space'],
    ['Foo/Bar', 'an unknown name'],
    [42, 'a number'],
    [null, 'null'],
    [undefined, 'missing'],
    [{}, 'an object'],
    [['Europe/Kyiv'], 'an array'],
  ])('falls back to UTC for %j (%s) (AC-6)', (value, _why) => {
    expect(resolveTimeZone(value)).toBe('UTC');
  });
});
