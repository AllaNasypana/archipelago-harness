import {
  InvalidOutboxEventError,
  type NewOutboxEvent,
  type OutboxLocale,
} from '../../common/outbox.js';

const TYPE = /^[a-z][a-z0-9_.]{0,99}$/;
const ID_KEY = /^[a-z][a-zA-Z0-9]{0,39}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Only identifiers reach the outbox: a payload that could hold an address or a token is rejected. */
export function assertValidOutboxEvent(event: NewOutboxEvent): void {
  if (typeof event.type !== 'string' || !TYPE.test(event.type)) {
    throw new InvalidOutboxEventError('outbox event type is not valid');
  }
  const ids: unknown = event.ids;
  if (typeof ids !== 'object' || ids === null || Array.isArray(ids)) {
    throw new InvalidOutboxEventError('outbox event ids must be an object');
  }
  for (const [key, value] of Object.entries(ids)) {
    if (!ID_KEY.test(key)) {
      throw new InvalidOutboxEventError('outbox event id key is not valid');
    }
    if (typeof value !== 'string' || !UUID.test(value)) {
      throw new InvalidOutboxEventError(
        'outbox event id value must be a lowercase UUID',
      );
    }
  }
}

export function normalizeLocale(locale?: string): OutboxLocale {
  return locale === 'uk' ? 'uk' : 'en';
}
