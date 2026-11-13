import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8');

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
  it('uses the AA-safe orange for --primary and --ring (AC-4, AC-6)', () => {
    expect(token('primary')).toBe('#c2410c');
    expect(token('ring')).toBe('#c2410c');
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
