import { clientKeyFrom } from './client-key.js';

describe('clientKeyFrom (AC-2, A3, D2 option B)', () => {
  it.each([
    ['an IPv4 address', '203.0.113.7', '203.0.113.7'],
    ['an IPv4 address with padding', ' 203.0.113.7 ', '203.0.113.7'],
    [
      'an IPv4 address with tab and newline padding',
      '\t203.0.113.7\n',
      '203.0.113.7',
    ],
    [
      'an IPv4-mapped IPv6 address, dotted',
      '::ffff:203.0.113.7',
      '203.0.113.7',
    ],
    [
      'an IPv4-mapped IPv6 address, hex (F10)',
      '::ffff:cb00:7107',
      '203.0.113.7',
    ],
    [
      'an IPv4-mapped IPv6 address in upper case',
      '::FFFF:CB00:7107',
      '203.0.113.7',
    ],
    [
      'an IPv4-compatible-looking address that is not mapped',
      '::ffff:0:203.0.113.7',
      '0000:0000:0000:0000::/64',
    ],
    ['a NAT64 address', '64:ff9b::1.2.3.4', '0064:ff9b:0000:0000::/64'],
    ['an IPv6 address', '2001:db8::1', '2001:0db8:0000:0000::/64'],
    [
      'an IPv6 address in upper case with a different tail',
      '2001:DB8:0:0:ffff::',
      '2001:0db8:0000:0000::/64',
    ],
    ['the IPv6 loopback', '::1', '0000:0000:0000:0000::/64'],
    ['the IPv6 unspecified address', '::', '0000:0000:0000:0000::/64'],
    [
      'a fully written IPv6 address',
      '2001:0db8:1234:5678:9abc:def0:1234:5678',
      '2001:0db8:1234:5678::/64',
    ],
    [
      'an IPv6 address with short hextets',
      '2001:db8:a:b:c:d:e:f',
      '2001:0db8:000a:000b::/64',
    ],
  ])('turns %s into its key string', (_name, header, expected) => {
    expect(clientKeyFrom(header)).toBe(expected);
  });

  it('gives addresses inside one /64 the same key and another /64 a different one', () => {
    expect(clientKeyFrom('2001:db8:1:2::1')).toBe(
      clientKeyFrom('2001:db8:1:2:ffff:ffff:ffff:ffff'),
    );
    expect(clientKeyFrom('2001:db8:1:2::1')).not.toBe(
      clientKeyFrom('2001:db8:1:3::1'),
    );
  });

  it.each([
    ['a missing header', undefined],
    ['an empty header', ''],
    ['a blank header', '  '],
    ['a word', 'not-an-ip'],
    ['the literal bucket name', 'unknown'],
    ['an IPv4 address with a leading zero', '010.0.0.1'],
    ['a short IPv4 address', '1.2.3'],
    ['a long IPv4 address', '1.2.3.4.5'],
    ['an out-of-range IPv4 address', '256.1.1.1'],
    ['a bracketed IPv6 address', '[::1]'],
    ['an IPv4 address with a port', '203.0.113.7:443'],
    ['a list (also what repeated headers become)', '1.2.3.4, 5.6.7.8'],
    ['an IPv6 address with a zone ID (F9)', 'fe80::1%eth0'],
    ['an IPv6 address with an empty zone ID (F9)', 'fe80::1%'],
    ['an IPv6 address with a port', '[2001:db8::1]:443'],
    ['a CIDR range', '203.0.113.0/24'],
  ])('answers unknown for %s', (_name, header) => {
    expect(clientKeyFrom(header)).toBe('unknown');
  });
});
