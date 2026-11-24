import { DiscoveryModule } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { OutboxHandler } from '../../common/outbox.js';
import {
  DuplicateOutboxHandlerError,
  indexOutboxHandlers,
  OutboxHandlerRegistry,
} from './outbox-handler-registry.js';

class StubHandler extends OutboxHandler {
  constructor(readonly type: string) {
    super();
  }

  async handle(): Promise<void> {}
}

describe('indexOutboxHandlers', () => {
  it('rejects two handlers of one type, naming the type (AC-3)', () => {
    const attempt = () =>
      indexOutboxHandlers([
        new StubHandler('test.dup'),
        new StubHandler('test.dup'),
      ]);

    expect(attempt).toThrow(DuplicateOutboxHandlerError);
    expect(attempt).toThrow('test.dup');
  });

  it('indexes handlers of distinct types (AC-3)', () => {
    const a = new StubHandler('test.a');
    const b = new StubHandler('test.b');

    const index = indexOutboxHandlers([a, b]);

    expect(index.get('test.a')).toBe(a);
    expect(index.get('test.b')).toBe(b);
  });
});

describe('OutboxHandlerRegistry', () => {
  const compile = (...handlers: OutboxHandler[]) =>
    Test.createTestingModule({
      imports: [DiscoveryModule],
      providers: [
        OutboxHandlerRegistry,
        ...handlers.map((handler, i) => ({
          provide: `handler-${i}`,
          useValue: handler,
        })),
      ],
    }).compile();

  it('fails application init when two providers handle one type (AC-3)', async () => {
    const moduleRef = await compile(
      new StubHandler('test.dup'),
      new StubHandler('test.dup'),
    );

    await expect(moduleRef.init()).rejects.toBeInstanceOf(
      DuplicateOutboxHandlerError,
    );
  });

  it('finds each discovered handler and returns undefined for an unknown type (AC-3)', async () => {
    const a = new StubHandler('test.a');
    const b = new StubHandler('test.b');
    const moduleRef = await compile(a, b);
    await moduleRef.init();

    const registry = moduleRef.get(OutboxHandlerRegistry);

    expect(registry.find('test.a')).toBe(a);
    expect(registry.find('test.b')).toBe(b);
    expect(registry.find('test.unknown')).toBeUndefined();
  });
});
