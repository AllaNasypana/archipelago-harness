import type { z } from 'zod';
import type { signInSchema } from './schemas/sign-in-schema';

export type SignInValues = z.infer<typeof signInSchema>;

export type SignInFailure =
  | { kind: 'invalid_credentials' }
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'validation_failed'; fieldErrors: Partial<Record<'email' | 'password', string[]>> }
  | { kind: 'unexpected' };

export type SignInOutcome = { ok: true } | ({ ok: false } & SignInFailure);

export type SignInNotice = {
  tone: 'destructive' | 'warning';
  title: string;
  visibleText?: string;
  announcedText?: string;
};
