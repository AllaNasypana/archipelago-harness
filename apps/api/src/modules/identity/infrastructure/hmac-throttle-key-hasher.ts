import { createHmac } from 'node:crypto';
import { ThrottleKeyHasher } from '../application/throttle-key-hasher.js';

/** Keyed hash, so a database dump does not reveal emails or addresses (C4). */
export class HmacThrottleKeyHasher extends ThrottleKeyHasher {
  constructor(private readonly secret: string) {
    super();
  }

  hash(value: string): string {
    return createHmac('sha256', this.secret)
      .update(value, 'utf8')
      .digest('hex');
  }
}
