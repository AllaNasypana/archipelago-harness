import { createHash, randomBytes } from 'node:crypto';
import {
  EmailVerificationTokenGenerator,
  type GeneratedVerificationToken,
} from '../application/email-verification-token-generator.js';

/** 32 random bytes, base64url; only the SHA-256 hex digest is stored (EV-02). */
export class CryptoEmailVerificationTokenGenerator extends EmailVerificationTokenGenerator {
  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  generate(): GeneratedVerificationToken {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hash(token) };
  }
}
