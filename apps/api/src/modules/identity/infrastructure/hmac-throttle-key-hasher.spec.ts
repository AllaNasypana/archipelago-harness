import { createHmac } from 'node:crypto';
import { HmacThrottleKeyHasher } from './hmac-throttle-key-hasher.js';

const SECRET = 'a'.repeat(32);

describe('HmacThrottleKeyHasher (AC-5, C4)', () => {
  it('returns the known HMAC-SHA256 of the value as hex', () => {
    const hash = new HmacThrottleKeyHasher(SECRET).hash('user@example.com');

    expect(hash).toBe(
      '4741708d177791de88f1ce22d53dd32a562bfed837b75c44dd2262c71f90fcc6',
    );
    expect(hash).toBe(
      createHmac('sha256', SECRET)
        .update('user@example.com', 'utf8')
        .digest('hex'),
    );
  });

  it('returns 64 lowercase hex characters', () => {
    expect(new HmacThrottleKeyHasher(SECRET).hash('203.0.113.7')).toMatch(
      /^[0-9a-f]{64}$/,
    );
  });

  it('hashes the UTF-8 bytes of a non-ASCII value', () => {
    expect(new HmacThrottleKeyHasher(SECRET).hash('ünï@exämple.com')).toBe(
      '413701b873e6b8a20cebf98525548a3ff097bb998d6fe4890a7929644fc9eb74',
    );
  });

  it('is deterministic and secret-dependent', () => {
    const first = new HmacThrottleKeyHasher(SECRET);
    const other = new HmacThrottleKeyHasher('b'.repeat(32));

    expect(first.hash('x')).toBe(first.hash('x'));
    expect(first.hash('x')).not.toBe(other.hash('x'));
    expect(first.hash('x')).not.toBe(first.hash('y'));
  });

  it('never contains the raw value or the secret', () => {
    const hash = new HmacThrottleKeyHasher(SECRET).hash('user@example.com');

    expect(hash).not.toContain('user');
    expect(hash).not.toContain(SECRET);
  });
});
