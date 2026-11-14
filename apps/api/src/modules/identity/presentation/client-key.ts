import { isIP } from 'node:net';

const UNKNOWN = 'unknown';
const MAPPED_PREFIX = [0, 0, 0, 0, 0, 0xffff];

/** The 8 hextets of a valid IPv6 text (handles `::` and a dotted-quad tail). */
function hextets(address: string): number[] {
  let text = address;
  const tail = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(text);
  if (tail) {
    const [a, b, c, d] = tail.slice(1).map(Number) as [
      number,
      number,
      number,
      number,
    ];
    text =
      text.slice(0, tail.index) +
      `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head = '', rest] = text.split('::');
  const parse = (part: string): number[] =>
    part === '' ? [] : part.split(':').map((h) => parseInt(h, 16));
  const first = parse(head);
  if (rest === undefined) return first;
  const last = parse(rest);
  return [
    ...first,
    ...Array<number>(8 - first.length - last.length).fill(0),
    ...last,
  ];
}

const hex4 = (value: number): string => value.toString(16).padStart(4, '0');

/**
 * Reduces the trusted `X-Client-Ip` header to a throttle key: an IPv4 address as is, an IPv4-mapped
 * IPv6 address as its IPv4 form, any other IPv6 address as its /64 prefix, anything else `unknown`.
 */
export function clientKeyFrom(header: string | undefined): string {
  const value = header?.trim() ?? '';
  if (value === '' || value.includes('%')) return UNKNOWN;
  const version = isIP(value);
  if (version === 0) return UNKNOWN;
  if (version === 4) return value;

  const parts = hextets(value);
  if (MAPPED_PREFIX.every((part, index) => parts[index] === part)) {
    const high = parts[6]!;
    const low = parts[7]!;
    return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;
  }
  return `${parts.slice(0, 4).map(hex4).join(':')}::/64`;
}
