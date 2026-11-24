import { Injectable, OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { OutboxHandler } from '../../common/outbox.js';

export class DuplicateOutboxHandlerError extends Error {
  constructor(type: string) {
    super(`more than one outbox handler for type ${type}`);
    this.name = 'DuplicateOutboxHandlerError';
  }
}

export class OutboxNoHandlerError extends Error {
  readonly code = 'OUTBOX_NO_HANDLER';

  constructor() {
    super('no outbox handler registered for the event type');
    this.name = 'OutboxNoHandlerError';
  }
}

export function indexOutboxHandlers(
  handlers: OutboxHandler[],
): Map<string, OutboxHandler> {
  const byType = new Map<string, OutboxHandler>();
  for (const handler of handlers) {
    if (byType.has(handler.type)) {
      throw new DuplicateOutboxHandlerError(handler.type);
    }
    byType.set(handler.type, handler);
  }
  return byType;
}

/** Finds every provider extending `OutboxHandler`; owning modules only list it in `providers`. */
@Injectable()
export class OutboxHandlerRegistry implements OnModuleInit {
  private handlers = new Map<string, OutboxHandler>();

  constructor(private readonly discovery: DiscoveryService) {}

  onModuleInit(): void {
    this.handlers = indexOutboxHandlers(
      this.discovery
        .getProviders()
        .map((wrapper) => wrapper.instance as unknown)
        .filter(
          (instance): instance is OutboxHandler =>
            instance instanceof OutboxHandler,
        ),
    );
  }

  find(type: string): OutboxHandler | undefined {
    return this.handlers.get(type);
  }
}
