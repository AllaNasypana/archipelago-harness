import { createHash } from 'node:crypto';
import { CryptoEmailVerificationTokenGenerator } from './crypto-email-verification-token-generator.js';

describe('CryptoEmailVerificationTokenGenerator', () => {
  const generator = new CryptoEmailVerificationTokenGenerator();

  it('returns 32 random bytes as 43 base64url characters without padding (AC-3)', () => {
    const { token } = generator.generate();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
  });

  it('returns the SHA-256 hex of the token as its hash (AC-3)', () => {
    const { token, hash } = generator.generate();

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(createHash('sha256').update(token).digest('hex'));
  });

  it('hashes a token with the same function that generate() stores (AC-3)', () => {
    const { token, hash } = generator.generate();

    expect(generator.hash(token)).toBe(hash);
  });

  it('hashes the input exactly as given, without trimming or case folding (AC-3)', () => {
    expect(generator.hash(' Ab ')).toBe(
      createHash('sha256').update(' Ab ').digest('hex'),
    );
    expect(generator.hash('Ab')).not.toBe(generator.hash('ab'));
  });

  it('never repeats a token (AC-3)', () => {
    expect(generator.generate().token).not.toBe(generator.generate().token);
  });
});
