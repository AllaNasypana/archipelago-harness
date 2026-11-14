import { parseSidebarCollapsed } from './sidebar-cookie';

describe('parseSidebarCollapsed', () => {
  it('is true only for "1" (AC-2)', () => {
    expect(parseSidebarCollapsed('1')).toBe(true);
  });

  it.each([['0'], [undefined], [''], ['true'], [' 1'], ['1 '], ['2'], ['yes']])(
    'is false for %j (AC-2)',
    (value) => {
      expect(parseSidebarCollapsed(value)).toBe(false);
    },
  );
});
