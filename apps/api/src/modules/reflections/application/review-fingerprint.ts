import { createHash } from 'node:crypto';
import type { WeekReviewRead } from './week-review.js';

/** The form of a `reviewVersion`: SHA-256 in lower-case hex. */
export const REVIEW_VERSION_PATTERN = /^[0-9a-f]{64}$/;

/**
 * Equal for equal reviews: both callers get the read from `WeekReview`, so its keys and lists come
 * in a fixed order.
 */
export const reviewFingerprintOf = (read: WeekReviewRead): string =>
  createHash('sha256').update(JSON.stringify(read)).digest('hex');
