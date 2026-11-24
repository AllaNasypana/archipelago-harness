import 'server-only';
import type { BffError } from '@/types/bff-error';

export type ApiFailure = { ok: false; status: number; error: BffError; retryAfter?: string };
export type Result<T> = { ok: true; data: T } | ApiFailure;
