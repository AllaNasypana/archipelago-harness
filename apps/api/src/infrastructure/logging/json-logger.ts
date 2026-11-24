import { ConsoleLogger } from '@nestjs/common';

type LogObject = ReturnType<ConsoleLogger['getJsonLogObject']>;

/** ADR-007: one JSON line per entry, ISO 8601 UTC `timestamp` (ADR-006), no `pid`. */
export class JsonLogger extends ConsoleLogger {
  constructor() {
    super({ json: true, flattenParams: true });
  }

  protected override getJsonLogObject(
    message: unknown,
    options: Parameters<ConsoleLogger['getJsonLogObject']>[1],
  ): LogObject {
    const { pid: _pid, ...entry } = super.getJsonLogObject(message, options);
    // The base type fixes `timestamp: number` and `pid`; ADR-007 wants an ISO string and no pid.
    return {
      ...entry,
      timestamp: new Date().toISOString(),
    } as unknown as LogObject;
  }
}
