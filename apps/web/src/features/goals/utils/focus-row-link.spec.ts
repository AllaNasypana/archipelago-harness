import { focusRowLink } from './focus-row-link';

function table() {
  const root = document.createElement('div');
  root.innerHTML = `<table><thead><tr><th><a href="/h">Head</a></th></tr></thead><tbody>
    <tr><th scope="row"><a href="/0">Zero</a></th><td><a href="/0/edit">Edit</a></td></tr>
    <tr><th scope="row"><a href="/1">One</a></th><td><a href="/1/edit">Edit</a></td></tr>
    <tr><th scope="row"><a href="/2">Two</a></th></tr></tbody></table>`;
  document.body.append(root);
  return root;
}
afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusRowLink', () => {
  it.each([
    [0, 'Zero'],
    [2, 'Two'],
  ])('focuses the name link of body row %i (AC-2)', (index, name) => {
    const root = table();

    focusRowLink(root, index);

    expect(document.activeElement).toBe(
      [...root.querySelectorAll('a')].find((link) => link.textContent === name),
    );
  });

  it('does nothing for a missing row or a missing root (AC-2)', () => {
    const root = table();
    const before = document.activeElement;

    focusRowLink(root, 3);
    focusRowLink(null, 0);

    expect(document.activeElement).toBe(before);
  });
});
