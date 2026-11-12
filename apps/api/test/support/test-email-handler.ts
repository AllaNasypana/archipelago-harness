import { Inject, Injectable } from '@nestjs/common';
import { EmailSender } from '../../src/common/email-sender.js';
import {
  OutboxHandler,
  type OutboxEvent,
  type OutboxLocale,
} from '../../src/common/outbox.js';

export const TEST_EMAIL_TYPE = 'test.email';

export const TEST_EMAIL: Record<
  OutboxLocale,
  { subject: string; text: string }
> = {
  en: { subject: 'Test email', text: 'Hello from the outbox test' },
  uk: { subject: 'Тестовий лист', text: 'Привіт від тесту outbox' },
};

/** userId -> recipient. The event carries IDs only (AC-2); the handler resolves the address. */
export const TEST_RECIPIENTS = new Map<string, string>();

@Injectable()
export class TestEmailHandler extends OutboxHandler {
  readonly type = TEST_EMAIL_TYPE;

  constructor(@Inject(EmailSender) private readonly sender: EmailSender) {
    super();
  }

  async handle(event: OutboxEvent): Promise<void> {
    const to = TEST_RECIPIENTS.get(event.ids.userId ?? '');
    if (!to) throw new Error('test recipient not registered');
    await this.sender.send({ to, ...TEST_EMAIL[event.locale] });
  }
}

/** Counts calls and runs a replaceable action, so a test can make the handler throw or block. */
export class RecordingHandler extends OutboxHandler {
  readonly calls: OutboxEvent[] = [];
  private action: (event: OutboxEvent) => Promise<void> = async () => {};

  constructor(readonly type: string) {
    super();
  }

  onHandle(action: (event: OutboxEvent) => Promise<void>): void {
    this.action = action;
  }

  callsFor(eventId: string): OutboxEvent[] {
    return this.calls.filter((call) => call.id === eventId);
  }

  handle(event: OutboxEvent): Promise<void> {
    this.calls.push(event);
    return this.action(event);
  }
}

export interface Gate {
  promise: Promise<void>;
  open(): void;
}

export function gate(): Gate {
  let open!: () => void;
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}
