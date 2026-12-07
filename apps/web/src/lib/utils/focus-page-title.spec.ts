import { focusPageTitle } from './focus-page-title';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusPageTitle (AC-2, AC-3, AC-6)', () => {
  it('focuses the element with the page-title id', () => {
    const title = document.body.appendChild(document.createElement('h1'));
    title.id = 'page-title';
    title.tabIndex = -1;

    focusPageTitle();

    expect(title).toHaveFocus();
  });

  it('does nothing when there is no page title', () => {
    expect(() => focusPageTitle()).not.toThrow();
  });
});
