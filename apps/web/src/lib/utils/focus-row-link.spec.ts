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

describe('focusRowLink with a row that has no link (US-05-04-web AC-2, C1)', () => {
  function plainTable() {
    const root = document.createElement('div');
    root.innerHTML = `<table><thead><tr><th scope="col">Date</th></tr></thead><tbody>
      <tr><th scope="row" tabindex="-1">Zero</th><td>x</td></tr>
      <tr><th scope="row" tabindex="-1">One</th><td>x</td></tr>
      <tr><th scope="row" tabindex="-1">Two</th><td>x</td></tr></tbody></table>`;
    document.body.append(root);
    return root;
  }

  it('focuses the row header of body row 2, never the column header (AC-2)', () => {
    const root = plainTable();

    focusRowLink(root, 2);

    expect(document.activeElement).toBe(root.querySelectorAll('tbody th[scope="row"]')[2]);
  });

  it('prefers the first link of the row over its row header (AC-2)', () => {
    const root = table();

    focusRowLink(root, 1);

    expect(document.activeElement?.textContent).toBe('One');
    expect(document.activeElement?.tagName).toBe('A');
  });

  it('does nothing for a missing row of a table with no link (AC-2)', () => {
    const root = plainTable();
    const before = document.activeElement;

    focusRowLink(root, 3);

    expect(document.activeElement).toBe(before);
  });
});
