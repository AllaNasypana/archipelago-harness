import { usePathname } from 'next/navigation';
import { renderToStaticMarkup } from 'react-dom/server';
import GlobalError from './global-error';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'font-sans' }),
  Geist_Mono: () => ({ variable: 'font-mono' }),
}));
vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const error = Object.assign(new Error('boom message text'), { digest: 'digest-text-123' });

function renderPage(pathname: string | null) {
  vi.mocked(usePathname).mockReturnValue(pathname as string);
  const html = renderToStaticMarkup(<GlobalError error={error} retry={vi.fn()} />);
  return { html, doc: new DOMParser().parseFromString(html, 'text/html') };
}

describe('global-error', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('follows the URL locale and carries the font class on <html> (AC-3)', () => {
    const { doc } = renderPage('/uk/x');

    expect(doc.documentElement.getAttribute('lang')).toBe('uk');
    expect(doc.documentElement.className).toContain('font-sans');
    expect(doc.querySelector('h1')?.textContent).toBe('Щось пішло не так');
  });

  it('falls back to en for a URL without a supported locale (AC-3)', () => {
    const { doc } = renderPage('/xx/x');

    expect(doc.documentElement.getAttribute('lang')).toBe('en');
    expect(doc.querySelector('h1')?.textContent).toBe('Something went wrong');
  });

  it('shows neither the message nor the digest and logs nothing (AC-4)', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { html } = renderPage('/en/x');

    expect(html).not.toContain('boom message text');
    expect(html).not.toContain('digest-text-123');
    expect(consoleError).not.toHaveBeenCalled();
  });
});
