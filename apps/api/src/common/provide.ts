import type { FactoryProvider, InjectionToken } from '@nestjs/common';

/**
 * Provides `type`, built from the `inject` tokens in constructor order. Application classes carry
 * no NestJS decorators, so a module names their dependencies here.
 */
export function provide<Args extends unknown[], T>(
  type: new (...args: Args) => T,
  inject: InjectionToken[],
): FactoryProvider<T> {
  return {
    provide: type,
    inject,
    useFactory: (...deps: unknown[]) => new type(...(deps as Args)),
  };
}
