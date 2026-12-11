import { navItems } from './nav-items';

describe('navItems', () => {
  it('has no item pointing to /welcome: nothing re-offers it (AC-4)', () => {
    expect(navItems.filter((item) => item.path.includes('welcome'))).toEqual([]);
  });
});
