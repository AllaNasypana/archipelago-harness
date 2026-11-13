import { createHash } from 'node:crypto';
import { CryptoRefreshTokenGenerator } from './crypto-refresh-token-generator.js';

describe('CryptoRefreshTokenGenerator', () => {
  const generator = new CryptoRefreshTokenGenerator();

  it('returns 32 random bytes as 43 base64url characters without padding (AC-1)', () => {
    const { token } = generator.generate();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
  });

  it('returns the SHA-256 hex of the token as its hash (AC-1)', () => {
    const { token, hash } = generator.generate();

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(createHash('sha256').update(token).digest('hex'));
  });

  it('never repeats a token (AC-1)', () => {
    expect(generator.generate().token).not.toBe(generator.generate().token);
  });
});
