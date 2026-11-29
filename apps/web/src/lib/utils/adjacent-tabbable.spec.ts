import { adjacentTabbable } from './adjacent-tabbable';

function render(html: string) {
  document.body.innerHTML = html;
  const byId = (id: string) => document.getElementById(id) as HTMLElement;
  return { byId };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('adjacentTabbable (AC-1)', () => {
  it('returns the next and the previous tabbable in document order', () => {
    const { byId } = render(
      '<button id="a"></button><button id="b"></button><a id="c" href="/x">c</a>',
    );

    expect(adjacentTabbable(byId('b'), 'next')).toBe(byId('c'));
    expect(adjacentTabbable(byId('b'), 'previous')).toBe(byId('a'));
  });

  it('counts a tabindex="0" element and an enabled input', () => {
    const { byId } = render(
      '<button id="a"></button><div id="b" tabindex="0"></div><input id="c" />',
    );

    expect(adjacentTabbable(byId('a'), 'next')).toBe(byId('b'));
    expect(adjacentTabbable(byId('b'), 'next')).toBe(byId('c'));
  });

  it.each([
    ['disabled', '<button id="x" disabled></button>'],
    ['tabindex="-1"', '<button id="x" tabindex="-1"></button>'],
    ['hidden by the attribute', '<button id="x" hidden></button>'],
    ['display: none', '<button id="x" style="display: none"></button>'],
    ['inside a hidden parent', '<div style="display: none"><button id="x"></button></div>'],
    ['not focusable at all', '<span id="x">text</span>'],
  ])('skips an element that is %s', (_name, skipped) => {
    const { byId } = render(`<button id="a"></button>${skipped}<button id="b"></button>`);

    expect(adjacentTabbable(byId('a'), 'next')).toBe(byId('b'));
    expect(adjacentTabbable(byId('b'), 'previous')).toBe(byId('a'));
  });

  it('returns null after the last tabbable', () => {
    const { byId } = render(
      '<button id="a"></button><button id="b"></button><button disabled></button>',
    );

    expect(adjacentTabbable(byId('b'), 'next')).toBeNull();
  });

  it('returns null before the first tabbable', () => {
    const { byId } = render(
      '<button disabled></button><button id="a"></button><button id="b"></button>',
    );

    expect(adjacentTabbable(byId('a'), 'previous')).toBeNull();
  });
});
