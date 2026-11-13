import { createHash, randomBytes } from 'node:crypto';
import {
  RefreshTokenGenerator,
  type GeneratedRefreshToken,
} from '../application/refresh-token-generator.js';

/** 32 random bytes, base64url; only the SHA-256 hex digest is stored (ADR-010). */
export class CryptoRefreshTokenGenerator extends RefreshTokenGenerator {
  generate(): GeneratedRefreshToken {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: createHash('sha256').update(token).digest('hex') };
  }
}
