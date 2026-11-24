import 'server-only';
import { createHash, randomBytes } from 'node:crypto';

const WELL_FORMED = /^[A-Za-z0-9_-]{43}$/;

export function newSessionId(): string {
  return randomBytes(32).toString('base64url');
}

export function hashSessionId(id: string): string {
  return createHash('sha256').update(id).digest('hex');
}

export function isWellFormedSessionId(value: string): boolean {
  return WELL_FORMED.test(value);
}
