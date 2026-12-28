import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8');
const utilities = readFileSync(resolve(process.cwd(), 'src/styles/utilities.css'), 'utf8');

/** The body of `@utility <name> { ... }`. */
function utilityBody(name: string): string {
  const match = utilities.match(new RegExp(`@utility ${name}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!match) throw new Error(`@utility ${name} not found`);
  return match[1];
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(entry.name) && !/\.(int-)?spec\./.test(entry.name) ? [path] : [];
  });
}

function token(name: string): string {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`token --${name} not found`);
  return match[1].toLowerCase();
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('contrastRatio helper', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
  });
});

describe('theme tokens', () => {
  it('uses the AA-safe orange for --primary and the softer #cf6a36 for --ring (AC-2)', () => {
    expect(token('primary')).toBe('#c2410c');
    expect(token('ring')).toBe('#cf6a36');
  });

  it('button label on primary has contrast >= 4.5 (AC-4)', () => {
    expect(contrastRatio(token('primary-foreground'), token('primary'))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it('required asterisk (primary on card) has contrast >= 4.5 (AC-6)', () => {
    expect(contrastRatio(token('primary'), token('card'))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('two oranges (US-00-05-web AC-1)', () => {
  it('defines --accent-bright #ff5a00 and its utility color (AC-1)', () => {
    expect(token('accent-bright')).toBe('#ff5a00');
    expect(css).toMatch(/--color-accent-bright:\s*var\(--accent-bright\)/);
  });

  it('keeps --primary #c2410c and makes --ring #cf6a36, different from --primary (AC-2)', () => {
    expect(token('primary')).toBe('#c2410c');
    expect(token('ring')).toBe('#cf6a36');
    expect(token('ring')).not.toBe(token('primary'));
  });

  // Not listed: the decorative state icons (aria-hidden, the heading names the state) on
  // success-soft (2.99:1) and warning-soft (2.97:1); WCAG 1.4.11 exempts them (US-01-06-web).
  it.each([
    ['primary-foreground', 'primary', 4.5],
    ['primary', 'card', 4.5],
    ['primary', 'primary-soft', 4.5],
    ['foreground', 'primary-soft', 4.5],
    ['accent-foreground', 'primary-soft', 4.5],
    ['primary', 'background', 4.5],
    ['destructive', 'card', 4.5],
    ['foreground', 'success-soft', 4.5],
    ['foreground', 'info-soft', 4.5],
    // The review link of the past-week banner, at rest and pressed (US-08-12-web AC-1).
    ['primary', 'info-soft', 4.5],
    ['primary-active', 'info-soft', 4.5],
    ['info', 'info-soft', 3],
    ['muted-foreground', 'card', 3],
    ['success', 'card', 3],
    ['primary', 'success-soft', 4.5],
    ['muted-foreground', 'success-soft', 3],
    ['input', 'card', 3],
    ['accent-bright', 'card', 3],
    ['ring', 'card', 3],
    ['ring', 'background', 3],
    ['ring', 'primary-soft', 3],
    ['ring', 'popover', 3],
    ['ring', 'accent', 3],
    ['ring', 'muted', 3],
    ['ring', 'secondary', 3],
    ['ring', 'success-soft', 3],
    ['ring', 'info-soft', 3],
    ['ring', 'warning-soft', 3],
    // Warning text of badges and row icons (US-03-12-web AC-5, D-03-35; US-06-20-web).
    ['warning-text', 'warning-soft', 4.5],
    // Interaction states (web-patterns §9a).
    ['primary-foreground', 'primary-hover', 4.5],
    ['primary-foreground', 'primary-active', 4.5],
    ['primary-active', 'card', 4.5],
    ['primary-active', 'background', 4.5],
    ['foreground', 'muted', 4.5],
    ['foreground', 'pressed', 4.5],
    ['destructive-active', 'card', 4.5],
    // The filled destructive button (US-04-08-web AC-3): rest and hover / pressed.
    ['primary-foreground', 'destructive', 4.5],
    ['primary-foreground', 'destructive-active', 4.5],
    // Create Project page (US-02-01-web): Priority cards, counter, errors, hover border.
    ['foreground', 'card', 4.5],
    ['muted-foreground', 'card', 4.5],
    ['muted-foreground', 'background', 4.5],
    ['destructive', 'background', 4.5],
    ['input', 'muted', 3],
    ['destructive', 'muted', 3],
    // The toned Δ of the Dashboard comparison, at rest and on a hovered row (US-07-02-web AC-1).
    ['info', 'card', 4.5],
    ['info', 'muted', 4.5],
    ['warning-text', 'card', 4.5],
    ['warning-text', 'muted', 4.5],
  ] as const)('%s on %s reaches %s:1 (AC-1)', (foreground, background, threshold) => {
    expect(contrastRatio(token(foreground), token(background))).toBeGreaterThanOrEqual(threshold);
  });

  it('draws the logo mark in accent-bright, not primary (AC-1)', () => {
    const logo = readFileSync(
      resolve(process.cwd(), 'src/components/layout/logo-mark/index.tsx'),
      'utf8',
    );

    expect(logo).toContain('text-accent-bright');
    expect(logo).not.toContain('text-primary');
  });

  it('uses accent-bright only in the field-focus utility and the logo (AC-1)', () => {
    const users = sourceFiles(resolve(process.cwd(), 'src'))
      .filter((file) => readFileSync(file, 'utf8').includes('accent-bright'))
      .map((file) => file.slice(resolve(process.cwd(), 'src').length + 1))
      .sort();

    expect(users).toEqual([
      'components/layout/logo-mark/index.tsx',
      'styles/theme.css',
      'styles/utilities.css',
    ]);
  });
});

describe('focus-ring utility (US-00-19-web AC-1)', () => {
  it('draws a 2px --ring ring with a 1px offset and keeps outline-hidden (AC-1)', () => {
    const body = utilityBody('focus-ring');

    expect(body).toContain('focus-visible:ring-2');
    expect(body).toContain('focus-visible:ring-ring');
    expect(body).toContain('focus-visible:ring-offset-1');
    expect(body).toContain('focus-visible:outline-hidden');
    expect(body).not.toContain('ring-offset-2');
  });
});

describe('field and link utilities (US-00-05-web AC-2, AC-3)', () => {
  it('sets the resting input border to #868e96, at least 3:1 on white (AC-2)', () => {
    expect(token('input')).toBe('#868e96');
    expect(contrastRatio(token('input'), token('card'))).toBeGreaterThanOrEqual(3.32);
  });

  it('field-focus draws a 2px accent-bright border, destructive when invalid (AC-2)', () => {
    const body = utilityBody('field-focus');

    expect(body).toContain('border-accent-bright');
    expect(body).toContain('focus-visible:');
    expect(body).toContain('group-has-[button:focus-visible]:');
    expect(body).toMatch(/border-2|border-\[2px\]/);
    expect(body).toMatch(/aria-invalid[^\s]*border-destructive/);
  });

  it('field-focus adds no ring, outline or shadow and only shifts the left padding (AC-2)', () => {
    const body = utilityBody('field-focus');

    expect(body).not.toMatch(/\bring|shadow/);
    expect(body.replace(/outline-none/g, '')).not.toContain('outline');
    expect(body).toContain('pl-[calc(0.75rem-1px)]');
    expect(body).not.toMatch(/\bp[xr]-|pr-\[/);
  });

  it('link is primary at rest and on hover, underlines on hover, keeps the focus ring (AC-3)', () => {
    const body = utilityBody('link');

    expect(body).toContain('text-primary');
    expect(body).toContain('hover:underline');
    expect(body).toContain('focus-ring');
    expect(body).not.toMatch(/hover:text-/);
  });
});

describe('state-block and page-column classes (US-00-09-web AC-1, AC-5, AC-6)', () => {
  const components = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8');
  const read = (path: string) => readFileSync(resolve(process.cwd(), 'src', path), 'utf8');

  it('defines .state-block as a centered column without padding (AC-5)', () => {
    const body = components.match(/\.state-block\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(body).toMatch(/flex/);
    expect(body).toMatch(/flex-col/);
    expect(body).toMatch(/items-center/);
    expect(body).toMatch(/text-center/);
    expect(body).not.toMatch(/\bp[xy]?-\d/);
  });

  it('sizes the status icon svg inside .state-block at size-7 (AC-6)', () => {
    expect(components).toMatch(/\.state-block\s+\.status-icon\s*>\s*svg\s*\{[^}]*size-7/);
  });

  it('defines .page-column as the 6xl centered column (AC-1)', () => {
    const body = components.match(/\.page-column\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(body).toMatch(/mx-auto/);
    expect(body).toMatch(/max-w-6xl/);
    expect(body).toMatch(/gap-6/);
  });

  it.each([
    'app/[locale]/(protected)/[...rest]/layout.tsx',
    'app/[locale]/(protected)/projects/layout.tsx',
  ])('%s uses .page-column instead of a copied string (AC-1, AC-6)', (path) => {
    const source = read(path);

    expect(source).toContain('page-column');
    expect(source).not.toContain('max-w-6xl');
  });

  it.each(['components/ui/state-block/index.tsx', 'components/ui/page-state-block/index.tsx'])(
    '%s uses .state-block and no size-7 on the icon (AC-6)',
    (path) => {
      const source = read(path);

      expect(source).toContain("'state-block");
      expect(source).not.toContain('size-7');
    },
  );
});

describe('warning badge text (US-03-12-web AC-5)', () => {
  const components = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8');

  it('keeps --warning #d97706 and adds the separate --warning-text token (AC-5)', () => {
    expect(token('warning')).toBe('#d97706');
    expect(token('warning-text')).not.toBe(token('warning'));
    expect(css).toMatch(/--color-warning-text:\s*var\(--warning-text\)/);
  });

  it('colors .badge-warning text with warning-text, not warning (AC-5)', () => {
    const body = components.match(/\.badge-warning\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(body).toContain('text-warning-text');
    expect(body).not.toMatch(/text-warning(?!-)/);
  });

  it('defines .inline-row as a wrapping, centered row with gap-2 (US-03-12-web AC-3)', () => {
    const body = components.match(/\.inline-row\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(body).toMatch(/\bflex\b/);
    expect(body).toContain('flex-wrap');
    expect(body).toContain('items-center');
    expect(body).toContain('gap-2');
  });
});

describe('header breakpoint (US-00-13-web AC-3)', () => {
  it('defines --breakpoint-xs as 22.5rem (360 px)', () => {
    expect(css).toMatch(/--breakpoint-xs:\s*22\.5rem/);
  });
});

describe('data table meta line (NFR-006)', () => {
  const components = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8');

  it('wraps an unbroken user-authored value instead of widening the table', () => {
    const body = components.match(/\.data-table-meta\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(body).toContain('wrap-anywhere');
    expect(body).not.toContain('break-words');
  });
});

describe('range-slider utility (US-05-09-web AC-1, AC-2; US-05-11-web AC-1, AC-2)', () => {
  /** The nested `&<selector> { ... }` block of the utility body. */
  function block(selector: string): string {
    const match = utilityBody('range-slider').match(
      new RegExp(`&${selector}\\s*\\{([\\s\\S]*?)\\}`),
    );
    if (!match) throw new Error(`${selector} block not found`);
    return match[1];
  }

  it('replaces the native drawing, shows the focus ring and is 24 px tall (AC-1, AC-2)', () => {
    const body = utilityBody('range-slider');

    expect(body).toContain('focus-ring');
    expect(body).toContain('appearance-none');
    expect(body).toContain('h-6');
    expect(body).toContain('bg-transparent');
  });

  it('takes no pointer events and no 60% on the input itself (US-05-11-web AC-1, AC-2)', () => {
    const body = utilityBody('range-slider');

    expect(body).toContain('disabled:pointer-events-none');
    expect(body).not.toContain('disabled:opacity-60');
  });

  it.each(['::-webkit-slider-thumb', '::-moz-range-thumb'])(
    'draws the disabled %s as a solid --input circle (US-05-11-web AC-2)',
    (selector) => {
      expect(block(`:disabled${selector}`)).toContain('bg-input');
    },
  );

  it.each(['::-webkit-slider-runnable-track', '::-moz-range-track'])(
    'draws the %s as a transparent track over the ProgressBar fill (AC-2)',
    (selector) => {
      expect(block(selector)).toContain('bg-transparent');
      expect(block(selector)).not.toContain('bg-input');
    },
  );

  it.each(['::-webkit-slider-thumb', '::-moz-range-thumb'])(
    'draws the %s as a --primary circle (AC-2)',
    (selector) => {
      const thumb = block(selector);

      expect(thumb).toContain('bg-primary');
      expect(thumb).toContain('rounded-full');
    },
  );

  it('has no ::-moz-range-progress fill, no hex colour and no !important (AC-2)', () => {
    const body = utilityBody('range-slider');

    expect(body).not.toContain('::-moz-range-progress');
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(body).not.toContain('!important');
  });
});

describe('line-icon box (US-06-28-web AC-2)', () => {
  const components = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8');
  const rules = [
    ...components.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g),
  ].map(([, selector, body]) => ({ selector: selector.trim(), body: body.trim() }));

  it('defines .line-icon as the icon box alone, with no tone (AC-2)', () => {
    const body = rules.find((rule) => rule.selector === '.line-icon')?.body;

    expect(body).toBe('@apply mt-0.5 size-4 shrink-0;');
  });

  it('applies the box in no other rule of components.css (AC-2)', () => {
    const boxes = rules.filter((rule) => {
      const classes = rule.body.split(/[\s;]+/);
      return ['mt-0.5', 'size-4', 'shrink-0'].every((name) => classes.includes(name));
    });

    expect(boxes.map((rule) => rule.selector)).toEqual(['.line-icon']);
  });

  it('keeps neither of the two replaced classes under src (AC-2)', () => {
    const users = sourceFiles(resolve(process.cwd(), 'src'))
      .filter((file) => /notice-line-icon|warning-icon/.test(readFileSync(file, 'utf8')))
      .map((file) => file.slice(resolve(process.cwd(), 'src').length + 1));

    expect(users).toEqual([]);
  });
});

describe('chart tokens (US-08-04-web AC-3)', () => {
  it.each([
    ['chart-1', '#257de0'],
    ['chart-2', '#f47230'],
    ['chart-3', '#00b894'],
    ['chart-4', '#f2a600'],
    ['chart-5', '#ee7fac'],
    ['chart-6', '#008a17'],
    ['chart-7', '#6a4ce2'],
    ['chart-8', '#ec4647'],
    ['chart-9', '#5c3b1e'],
    ['chart-10', '#123f8c'],
    ['chart-11', '#8a1250'],
    ['chart-other', '#868e96'],
    ['chart-step-1', '#cce3fd'],
    ['chart-step-2', '#9dc8f7'],
    ['chart-step-3', '#6aabf1'],
    ['chart-step-4', '#2370cd'],
    ['chart-step-5', '#0f4a96'],
  ])('defines --%s as %s with its utility colour (AC-3)', (name, value) => {
    expect(css).toMatch(new RegExp(`--${name}:\\s*${value};`, 'i'));
    expect(css).toMatch(new RegExp(`--color-${name}:\\s*var\\(--${name}\\);`));
  });

  it('draws Other goals at 3:1 or more on the card (AC-3)', () => {
    expect(css).toMatch(/--chart-other:/);
    expect(contrastRatio(token('chart-other'), token('card'))).toBeGreaterThanOrEqual(3);
  });
});

describe('grid step contrast (US-08-05-web AC-1)', () => {
  it.each([
    ['foreground', 'chart-step-1'],
    ['foreground', 'chart-step-2'],
    ['foreground', 'chart-step-3'],
    ['primary-foreground', 'chart-step-4'],
    ['primary-foreground', 'chart-step-5'],
  ])('draws --%s on --%s at 4.5:1 or more (AC-1)', (text, surface) => {
    expect(contrastRatio(token(text), token(surface))).toBeGreaterThanOrEqual(4.5);
  });
});
